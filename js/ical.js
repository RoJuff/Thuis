// Externe agenda's (iCloud, Google, Outlook) via hun iCal-link.

import * as D from './dates.js';

const pad = (n) => String(n).padStart(2, '0');

// ---------- Inlezen ----------

function unfold(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '').split('\n');
}

function unescape(v) {
  return v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}

// Tijdverschil (minuten) van een tijdzone op een bepaald moment.
function tzOffset(tz, utcMs) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
  });
  const p = Object.fromEntries(f.formatToParts(new Date(utcMs)).map((x) => [x.type, x.value]));
  const asUtc = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour % 24, +p.minute, +p.second);
  return (asUtc - utcMs) / 60000;
}

// Windows-namen die Outlook soms gebruikt.
const WIN_TZ = { 'W. Europe Standard Time': 'Europe/Amsterdam', 'Romance Standard Time': 'Europe/Paris', 'GMT Standard Time': 'Europe/London', 'UTC': 'UTC' };

// Zet een iCal-datum om naar { date: 'YYYY-MM-DD', time: 'HH:MM' | '' } in lokale tijd.
export function parseDate(value, params = {}) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h, mi, s, z] = m;
  if (h === undefined || params.VALUE === 'DATE') return { date: `${y}-${mo}-${d}`, time: '', allDay: true };
  let dt;
  const wall = Date.UTC(+y, +mo - 1, +d, +h, +mi, +(s || 0));
  if (z) dt = new Date(wall);
  else if (params.TZID) {
    const tz = WIN_TZ[params.TZID] || params.TZID.replace(/^\/.*?\//, '');
    try {
      let utc = wall - tzOffset(tz, wall) * 60000;
      utc = wall - tzOffset(tz, utc) * 60000; // tweede ronde voor zomer-/wintertijdgrens
      dt = new Date(utc);
    } catch {
      dt = new Date(+y, +mo - 1, +d, +h, +mi, +(s || 0));
    }
  } else dt = new Date(+y, +mo - 1, +d, +h, +mi, +(s || 0));
  return { date: D.iso(dt), time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}`, allDay: false, ms: dt.getTime() };
}

function parseLine(line) {
  const i = line.indexOf(':');
  if (i < 0) return null;
  const left = line.slice(0, i);
  const value = line.slice(i + 1);
  const [name, ...ps] = left.split(';');
  const params = {};
  for (const p of ps) {
    const [k, v = ''] = p.split('=');
    params[k.toUpperCase()] = v.replace(/^"|"$/g, '');
  }
  return { name: name.toUpperCase(), params, value };
}

export function parseICS(text) {
  const events = [];
  let cur = null;
  let depth = 0;
  for (const raw of unfold(text)) {
    const line = parseLine(raw);
    if (!line) continue;
    if (line.name === 'BEGIN') {
      if (line.value === 'VEVENT') { cur = { exdates: [] }; depth = 0; } else if (cur) depth++;
      continue;
    }
    if (line.name === 'END') {
      if (line.value === 'VEVENT' && cur) { events.push(cur); cur = null; } else if (cur) depth--;
      continue;
    }
    if (!cur || depth > 0) continue; // geen VALARM e.d.
    const { name, params, value } = line;
    if (name === 'SUMMARY') cur.title = unescape(value);
    else if (name === 'LOCATION') cur.location = unescape(value);
    else if (name === 'UID') cur.uid = value;
    else if (name === 'STATUS') cur.status = value.toUpperCase();
    else if (name === 'DTSTART') cur.start = parseDate(value, params);
    else if (name === 'DTEND') cur.end = parseDate(value, params);
    else if (name === 'DURATION') cur.duration = value;
    else if (name === 'RRULE') cur.rrule = Object.fromEntries(value.split(';').map((kv) => kv.split('=')));
    else if (name === 'EXDATE') for (const v of value.split(',')) { const p = parseDate(v, params); if (p) cur.exdates.push(p.date); }
    else if (name === 'RECURRENCE-ID') cur.recurrenceId = parseDate(value, params);
  }
  return events.filter((e) => e.start && e.status !== 'CANCELLED');
}

// ---------- Herhalingen uitrollen ----------

const DAYS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

function durationDays(ev) {
  if (ev.start.allDay && ev.end?.allDay) return Math.max(1, D.diffDays(ev.start.date, ev.end.date));
  return 1;
}

function nthWeekday(year, month, spec) {
  // spec zoals "2MO" of "-1FR"
  const m = spec.match(/^([+-]?\d+)?([A-Z]{2})$/);
  if (!m) return null;
  const n = m[1] ? parseInt(m[1], 10) : 1;
  const wd = DAYS.indexOf(m[2]);
  if (n > 0) {
    const first = new Date(year, month, 1);
    const day = 1 + ((wd - first.getDay() + 7) % 7) + (n - 1) * 7;
    return day <= new Date(year, month + 1, 0).getDate() ? new Date(year, month, day) : null;
  }
  const last = new Date(year, month + 1, 0);
  const day = last.getDate() - ((last.getDay() - wd + 7) % 7) + (n + 1) * 7;
  return day >= 1 ? new Date(year, month, day) : null;
}

function startDates(ev, to) {
  const r = ev.rrule;
  if (!r) return [ev.start.date];
  const freq = r.FREQ;
  const interval = parseInt(r.INTERVAL || '1', 10);
  const count = r.COUNT ? parseInt(r.COUNT, 10) : Infinity;
  const until = r.UNTIL ? parseDate(r.UNTIL)?.date : null;
  const limit = until && until < to ? until : to;
  const out = [];
  const start = D.parse(ev.start.date);
  let n = 0;
  const push = (d) => { const s = D.iso(d); if (s >= ev.start.date && s <= limit) { out.push(s); } n++; };

  if (freq === 'DAILY') {
    for (let d = new Date(start); D.iso(d) <= limit && n < count && n < 5000; d.setDate(d.getDate() + interval)) push(new Date(d));
  } else if (freq === 'WEEKLY') {
    const byday = r.BYDAY ? r.BYDAY.split(',').map((x) => DAYS.indexOf(x.slice(-2))) : [start.getDay()];
    const weekStart = new Date(start); weekStart.setDate(start.getDate() - ((start.getDay() + 6) % 7)); // maandag
    for (let w = new Date(weekStart); D.iso(w) <= limit && n < count && n < 5000; w.setDate(w.getDate() + 7 * interval)) {
      for (const wd of [...byday].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))) {
        const d = new Date(w); d.setDate(w.getDate() + ((wd + 6) % 7));
        if (D.iso(d) < ev.start.date) continue;
        if (n >= count || D.iso(d) > limit) break;
        push(d);
      }
    }
  } else if (freq === 'MONTHLY') {
    for (let i = 0; n < count && i < 1200; i += interval) {
      const y = start.getFullYear(); const m = start.getMonth() + i;
      const first = new Date(y, m, 1);
      if (D.iso(first) > limit) break;
      let days = [];
      if (r.BYDAY) days = r.BYDAY.split(',').map((s) => nthWeekday(first.getFullYear(), first.getMonth(), r.BYSETPOS ? `${r.BYSETPOS}${s}` : s)).filter(Boolean);
      else {
        const md = r.BYMONTHDAY ? parseInt(r.BYMONTHDAY, 10) : start.getDate();
        const dim = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
        const day = md < 0 ? dim + md + 1 : md;
        if (day <= dim) days = [new Date(first.getFullYear(), first.getMonth(), day)];
      }
      for (const d of days.sort((a, b) => a - b)) { if (n >= count) break; if (D.iso(d) >= ev.start.date) push(d); }
    }
  } else if (freq === 'YEARLY') {
    for (let i = 0; n < count && i < 200; i += interval) {
      const d = new Date(start.getFullYear() + i, start.getMonth(), start.getDate());
      if (D.iso(d) > limit) break;
      if (d.getMonth() === start.getMonth()) push(d);
    }
  } else {
    out.push(ev.start.date);
  }
  return out;
}

// Alle afspraken binnen [from, to] als { date, time, end, title, location, allDay }.
export function expand(events, from, to) {
  const overrides = new Map(); // uid → set van datums die door een losse uitzondering vervangen zijn
  for (const ev of events) {
    if (ev.recurrenceId && ev.uid) {
      if (!overrides.has(ev.uid)) overrides.set(ev.uid, new Set());
      overrides.get(ev.uid).add(ev.recurrenceId.date);
    }
  }
  const out = [];
  for (const ev of events) {
    const skip = new Set(ev.exdates);
    if (!ev.recurrenceId && ev.uid && overrides.has(ev.uid)) for (const d of overrides.get(ev.uid)) skip.add(d);
    const span = durationDays(ev);
    const earliest = D.addDays(from, -span);
    for (const s of startDates(ev, to)) {
      if (s < earliest || skip.has(s)) continue;
      for (let i = 0; i < Math.min(span, 31); i++) {
        const date = D.addDays(s, i);
        if (date < from || date > to) continue;
        out.push({
          date,
          time: ev.start.allDay ? '' : ev.start.time,
          end: ev.start.allDay ? '' : (ev.end && !ev.end.allDay ? ev.end.time : ''),
          uid: ev.uid || '',
          title: ev.title || '(geen titel)',
          location: ev.location || '',
          allDay: !!ev.start.allDay,
          multi: span > 1 ? `dag ${i + 1}/${span}` : '',
        });
      }
    }
  }
  return out;
}

// ---------- Ophalen met cache ----------

const CACHE = 'thuis.ics.';
const MAX_AGE = 30 * 60 * 1000;
const memory = new Map(); // id → { events, at, error }
const inflight = new Map();

export function cached(id) {
  if (memory.has(id)) return memory.get(id);
  try {
    const raw = localStorage.getItem(CACHE + id);
    if (raw) { const c = JSON.parse(raw); memory.set(id, c); return c; }
  } catch { /* leeg */ }
  return null;
}

// Haal de agenda op als de cache oud is. Roept onUpdate() aan als er iets veranderd is.
export function refresh(store, cal, onUpdate, force = false) {
  const c = cached(cal.id);
  if (!force && c && !c.error && Date.now() - c.at < MAX_AGE) return;
  if (!force && c?.error && Date.now() - c.at < 5 * 60 * 1000) return;
  if (inflight.has(cal.id) || !store.cloud || !store.user) return;
  const p = (async () => {
    let entry;
    try {
      const { data } = await store.sb.auth.getSession();
      const res = await fetch(`${store.config.SUPABASE_URL}/functions/v1/ics-proxy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: store.config.SUPABASE_ANON_KEY,
          Authorization: `Bearer ${data.session?.access_token}`,
        },
        body: JSON.stringify({ url: cal.data.url }),
      });
      const text = await res.text();
      if (!res.ok) {
        let msg = text;
        try { msg = JSON.parse(text).error || text; } catch { /* tekst */ }
        throw new Error(msg);
      }
      entry = { events: parseICS(text), at: Date.now(), error: '' };
    } catch (e) {
      entry = { ...(c || { events: [] }), at: Date.now(), error: e.message || String(e) };
    }
    memory.set(cal.id, entry);
    try { localStorage.setItem(CACHE + cal.id, JSON.stringify(entry)); } catch { /* vol */ }
    inflight.delete(cal.id);
    onUpdate?.();
  })();
  inflight.set(cal.id, p);
  return p;
}

export function forget(id) {
  memory.delete(id);
  localStorage.removeItem(CACHE + id);
}
