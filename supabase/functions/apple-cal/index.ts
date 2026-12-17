// Zet afspraken uit Thuis in een iCloud-agenda (CalDAV), zodat ze ook in Apple Agenda staan.
// Geheimen in Supabase: ICLOUD_APPLE_ID (e-mailadres van de Apple ID) en ICLOUD_APP_PASSWORD
// (app-specifiek wachtwoord, aan te maken op account.apple.com). Nooit in de app zelf.
// Alleen ingelogde gebruikers van het huishouden mogen deze functie gebruiken.
//
// Acties (POST JSON):
//   { action: 'list' }                                   → agenda's waarin geschreven mag worden
//   { action: 'put', calendarUrl, event }                → afspraak aanmaken of bijwerken
//   { action: 'delete', calendarUrl, id }                → afspraak verwijderen

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const START = 'https://caldav.icloud.com/';

// Alleen iCloud-adressen: zo kan de functie de Apple-gegevens nergens anders heen sturen.
function safeUrl(u: string, base = START): URL {
  const url = new URL(u, base);
  if (url.protocol !== 'https:' || !(url.hostname === 'icloud.com' || url.hostname.endsWith('.icloud.com'))) {
    throw new Error('alleen iCloud-agenda’s zijn toegestaan');
  }
  return url;
}

async function dav(method: string, url: URL, auth: string, body?: string, headers: Record<string, string> = {}) {
  let target = url;
  for (let i = 0; i < 4; i++) {
    const res = await fetch(target, {
      method, redirect: 'manual', body,
      headers: { Authorization: auth, 'Content-Type': 'application/xml; charset=utf-8', ...headers },
    });
    if ([301, 302, 307, 308].includes(res.status) && res.headers.get('location')) {
      target = safeUrl(res.headers.get('location')!, target.href);
      continue;
    }
    return { res, url: target, text: await res.text() };
  }
  throw new Error('te veel doorverwijzingen');
}

// Eenvoudige XML-hulpjes (geen DOMParser in deze omgeving); namespace-voorvoegsels mogen variëren.
const tag = (name: string) => new RegExp(`<(?:[\\w-]+:)?${name}\\b[^>]*>([\\s\\S]*?)</(?:[\\w-]+:)?${name}>`, 'i');
const first = (xml: string, name: string) => (xml.match(tag(name))?.[1] ?? '').trim();
const responses = (xml: string) => xml.split(/<(?:[\w-]+:)?response\b[^>]*>/i).slice(1);
const hrefOf = (block: string) => first(block, 'href').replace(/&amp;/g, '&');
const unxml = (s: string) => s.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'");

async function listCalendars(auth: string) {
  const prop = (p: string) => `<?xml version="1.0" encoding="utf-8"?><d:propfind xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav"><d:prop>${p}</d:prop></d:propfind>`;
  const a = await dav('PROPFIND', safeUrl(START), auth, prop('<d:current-user-principal/>'), { Depth: '0' });
  if (a.res.status === 401) throw Object.assign(new Error('iCloud weigert de inloggegevens. Controleer ICLOUD_APPLE_ID en het app-specifieke wachtwoord.'), { code: 'auth' });
  const principal = first(first(a.text, 'current-user-principal'), 'href');
  if (!principal) throw new Error(`iCloud gaf geen gebruiker terug (${a.res.status})`);
  const b = await dav('PROPFIND', safeUrl(principal, a.url.href), auth, prop('<c:calendar-home-set/>'), { Depth: '0' });
  const home = first(first(b.text, 'calendar-home-set'), 'href');
  if (!home) throw new Error('geen agenda-map gevonden bij iCloud');
  const homeUrl = safeUrl(home, b.url.href);
  const c = await dav('PROPFIND', homeUrl, auth, prop(
    '<d:displayname/><d:resourcetype/><c:supported-calendar-component-set/><d:current-user-privilege-set/><x:calendar-color xmlns:x="http://apple.com/ns/ical/"/>',
  ), { Depth: '1' });
  const out = [];
  for (const r of responses(c.text)) {
    const type = first(r, 'resourcetype');
    if (!/calendar/i.test(type) || /schedule-(inbox|outbox)/i.test(type)) continue;
    const comps = first(r, 'supported-calendar-component-set');
    if (comps && !/VEVENT/i.test(comps)) continue;
    const priv = first(r, 'current-user-privilege-set');
    const writable = !priv || /<(?:[\w-]+:)?(write|write-content|all|bind)\s*\/?>/i.test(priv);
    out.push({
      url: safeUrl(hrefOf(r), homeUrl.href).href,
      name: unxml(first(r, 'displayname')) || 'Agenda',
      color: unxml(first(r, 'calendar-color')).slice(0, 7),
      writable,
      shared: /shared/i.test(type),
    });
  }
  return out;
}

// ---------- iCalendar opbouwen ----------

const TZ = `BEGIN:VTIMEZONE\r\nTZID:Europe/Amsterdam\r\nBEGIN:DAYLIGHT\r\nTZOFFSETFROM:+0100\r\nTZOFFSETTO:+0200\r\nTZNAME:CEST\r\nDTSTART:19700329T020000\r\nRRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU\r\nEND:DAYLIGHT\r\nBEGIN:STANDARD\r\nTZOFFSETFROM:+0200\r\nTZOFFSETTO:+0100\r\nTZNAME:CET\r\nDTSTART:19701025T030000\r\nRRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU\r\nEND:STANDARD\r\nEND:VTIMEZONE`;

const esc = (s: string) => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const d8 = (iso: string) => iso.replace(/-/g, '');
const t6 = (hm: string) => `${hm.replace(':', '')}00`;
function nextDay(iso: string) {
  const d = new Date(`${iso}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
function plusHour(hm: string) {
  const [h, m] = hm.split(':').map(Number);
  return `${String(Math.min(23, h + 1)).padStart(2, '0')}:${String(h + 1 > 23 ? 59 : m).padStart(2, '0')}`;
}
// Lange regels vouwen (max. 75 tekens), zoals iCalendar voorschrijft.
const fold = (line: string) => line.match(/.{1,73}/gu)!.join('\r\n ');

export function buildIcs(ev: any) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ev.date || '')) throw new Error('ongeldige datum');
  const uid = `thuis-${ev.id}@thuis-app`;
  const now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VEVENT', `UID:${uid}`, `DTSTAMP:${now}`, `SUMMARY:${esc(ev.title || '(zonder titel)')}`];
  if (/^\d{2}:\d{2}$/.test(ev.time || '')) {
    const end = /^\d{2}:\d{2}$/.test(ev.end || '') && ev.end > ev.time ? ev.end : plusHour(ev.time);
    lines.push(`DTSTART;TZID=Europe/Amsterdam:${d8(ev.date)}T${t6(ev.time)}`, `DTEND;TZID=Europe/Amsterdam:${d8(ev.date)}T${t6(end)}`);
  } else {
    lines.push(`DTSTART;VALUE=DATE:${d8(ev.date)}`, `DTEND;VALUE=DATE:${d8(nextDay(ev.date))}`);
  }
  const freq = { weekly: 'WEEKLY', monthly: 'MONTHLY', yearly: 'YEARLY' }[ev.repeat as string];
  if (freq) lines.push(`RRULE:FREQ=${freq}`);
  const desc = [ev.who ? `Voor: ${ev.who}` : '', ev.note || '', 'Gemaakt in Thuis'].filter(Boolean).join('\n');
  lines.push(`DESCRIPTION:${esc(desc)}`, 'END:VEVENT');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Thuis//NL', 'CALSCALE:GREGORIAN', TZ, ...lines, 'END:VCALENDAR']
    .join('\r\n').split('\r\n').map(fold).join('\r\n') + '\r\n';
}

const eventUrl = (calendarUrl: string, id: string) => {
  const base = safeUrl(calendarUrl);
  if (!base.pathname.endsWith('/')) base.pathname += '/';
  return safeUrl(`thuis-${encodeURIComponent(id)}.ics`, base.href);
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'alleen POST' });

  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: req.headers.get('Authorization') ?? '', apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!user.ok) return reply(401, { error: 'niet ingelogd' });

  const id = Deno.env.get('ICLOUD_APPLE_ID');
  const pw = Deno.env.get('ICLOUD_APP_PASSWORD');
  if (!id || !pw) return reply(503, { error: 'De iCloud-gegevens ontbreken nog (ICLOUD_APPLE_ID en ICLOUD_APP_PASSWORD bij de geheimen in Supabase).', code: 'no_credentials' });
  const auth = `Basic ${btoa(`${id}:${pw.replace(/\s+/g, '')}`)}`;

  let body: any;
  try { body = await req.json(); } catch { return reply(400, { error: 'ongeldige aanvraag' }); }

  try {
    if (body.action === 'list') return reply(200, { calendars: await listCalendars(auth) });

    if (body.action === 'put') {
      const ev = body.event || {};
      if (!ev.id) return reply(400, { error: 'afspraak zonder id' });
      const r = await dav('PUT', eventUrl(body.calendarUrl, String(ev.id)), auth, buildIcs(ev), { 'Content-Type': 'text/calendar; charset=utf-8' });
      if (r.res.status === 401) return reply(502, { error: 'iCloud weigert de inloggegevens.', code: 'auth' });
      if (r.res.status === 403) return reply(502, { error: 'Geen schrijfrechten op deze iCloud-agenda (vraag de eigenaar om je bewerkrechten te geven).', code: 'forbidden' });
      if (!r.res.ok) return reply(502, { error: `iCloud gaf een fout (${r.res.status}) ${r.text.slice(0, 200)}` });
      return reply(200, { ok: true });
    }

    if (body.action === 'delete') {
      if (!body.id) return reply(400, { error: 'geen id' });
      const r = await dav('DELETE', eventUrl(body.calendarUrl, String(body.id)), auth);
      if (r.res.ok || r.res.status === 404) return reply(200, { ok: true });
      return reply(502, { error: `iCloud gaf een fout (${r.res.status})` });
    }

    return reply(400, { error: 'onbekende actie' });
  } catch (e) {
    const err = e as Error & { code?: string };
    return reply(err.code === 'auth' ? 502 : 500, { error: err.message || String(e), code: err.code });
  }
});
