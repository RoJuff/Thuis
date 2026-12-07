import { Store, uid } from './store.js';
import * as D from './dates.js';
import { CATEGORIES, CAT, categorize, parseList, looksLikeList, capitalize } from './categories.js';
import { BUILTIN_RECIPES, PANTRY, parseIngredient, formatAmount } from './recipes.js';
import * as ICS from './ical.js';
import { STEPS } from './steps.js';
import { VERSION, BUILD, BUILD_DATE } from './version.js';
import * as P from './plants.js';

const store = new Store(window.THUIS_CONFIG || {});
const $ = (sel, el = document) => el.querySelector(sel);
const app = $('#app');

// ---------- Hulpjes ----------

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const device = {
  get me() { return localStorage.getItem('thuis.me') || ''; },
  set me(v) { localStorage.setItem('thuis.me', v); },
  get wall() { return localStorage.getItem('thuis.wall') === '1'; },
  set wall(v) { localStorage.setItem('thuis.wall', v ? '1' : '0'); },
  get history() { try { return JSON.parse(localStorage.getItem('thuis.shophistory')) || {}; } catch { return {}; } },
  set history(v) { localStorage.setItem('thuis.shophistory', JSON.stringify(v)); },
};

function settings() {
  const s = store.get('settings')?.data || {};
  return { people: s.people?.length === 2 ? s.people : ['Isabel', 'Ik'] };
}
const people = () => settings().people;
const whoOptions = () => [...people(), 'Samen'];
function whoClass(who) {
  const i = people().indexOf(who);
  return i === 0 ? 'p0' : i === 1 ? 'p1' : who ? 'p2' : '';
}
const whoTag = (who) => (who ? `<span class="tag ${whoClass(who)}">${esc(who)}</span>` : '');

const icons = {
  cart: '<svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2"/><circle cx="10" cy="20" r="1.4"/><circle cx="17" cy="20" r="1.4"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
  check: '<svg viewBox="0 0 24 24"><rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="m8 12.5 3 3 5.5-6.5"/></svg>',
  more: '<svg viewBox="0 0 24 24"><circle cx="5" cy="12" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="19" cy="12" r="1.6"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M12 5v14M5 12h14"/></svg>',
  tick: '<svg viewBox="0 0 24 24"><path d="m6 12.5 4 4 8-9"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 9M20 4v5h-5M20 12a8 8 0 0 1-13.7 5.6L4 15M4 20v-5h5"/></svg>',
  exit: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  menu: '<svg viewBox="0 0 24 24"><path d="M4 11h16a8 8 0 0 1-16 0Z"/><path d="M9 3c-.8 1.3.8 2.7 0 4M13 3c-.8 1.3.8 2.7 0 4"/></svg>',
  paste: '<svg viewBox="0 0 24 24"><rect x="5" y="4.5" width="14" height="16" rx="2.5"/><path d="M9 4.5V3.5h6v1M9 10h6M9 14h6M9 18h3"/></svg>',
  x: '<svg viewBox="0 0 24 24"><path d="M7 7l10 10M17 7 7 17"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M4 7h3.5c4.5 0 4.5 10 9 10H20M17 14l3 3-3 3M4 17h3.5c1.5 0 2.4-1.1 3.2-2.6M13.3 9.6C14.1 8.1 15 7 16.5 7H20M17 4l3 3-3 3"/></svg>',
  leaf: '<svg viewBox="0 0 24 24"><path d="M5 19c0-8 5-14 15-14 0 10-6 15-13 15"/><path d="M5 20c3-5 6-8 10-10"/></svg>',
  camera: '<svg viewBox="0 0 24 24"><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5Z"/><circle cx="12" cy="13" r="3.5"/></svg>',
  drop: '<svg viewBox="0 0 24 24"><path d="M12 3.5c3 3.6 5.5 6.6 5.5 10a5.5 5.5 0 0 1-11 0c0-3.4 2.5-6.4 5.5-10Z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.1"/></svg>',
};
const catSelect = (name, value) => select(name, CATEGORIES.map((c) => [c.id, `${c.icon} ${c.name}`]), value);

// ---------- Toast met ongedaan maken ----------

let toastTimer;
function toast(msg, undo) {
  let t = $('#toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.append(t); }
  t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Ongedaan maken</button>' : ''}`;
  t.className = 'show';
  if (undo) $('button', t).onclick = () => { undo(); t.className = ''; };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.className = ''; }, 4500);
}

// ---------- Bewerk-venster ----------

function sheet({ title, body, onSave, onDelete, saveLabel = 'Bewaar' }) {
  const dlg = document.createElement('dialog');
  dlg.className = 'sheet';
  dlg.innerHTML = `
    <form method="dialog">
      <header>
        <button type="button" class="link" data-act="cancel">Annuleer</button>
        <h2>${esc(title)}</h2>
        <button type="submit" class="link strong">${esc(saveLabel)}</button>
      </header>
      <div class="fields">${body}</div>
      ${onDelete ? '<button type="button" class="danger" data-act="delete">Verwijder</button>' : ''}
    </form>`;
  document.body.append(dlg);
  const form = $('form', dlg);
  const close = () => { dlg.close(); dlg.remove(); };
  $('[data-act=cancel]', dlg).onclick = close;
  if (onDelete) $('[data-act=delete]', dlg).onclick = () => { onDelete(); close(); };
  form.onsubmit = (e) => {
    e.preventDefault();
    const values = Object.fromEntries(new FormData(form));
    form.querySelectorAll('input[type=checkbox]').forEach((c) => { values[c.name] = c.checked; });
    if (onSave(values, form) !== false) close();
  };
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  dlg.showModal();
  const first = form.querySelector('.fields input, .fields select');
  if (first && !('ontouchstart' in window)) first.focus();
  return dlg;
}

const select = (name, options, value) => `<select name="${name}">${options
  .map(([v, l]) => `<option value="${esc(v)}" ${v === value ? 'selected' : ''}>${esc(l)}</option>`)
  .join('')}</select>`;
const whoSelect = (value, allowNone = true) => select('who',
  [...(allowNone ? [['', 'Niemand in het bijzonder']] : []), ...whoOptions().map((p) => [p, p])], value);

// =====================================================================
// Boodschappen
// =====================================================================

function shopItems() {
  const items = store.all('shop');
  const todo = items.filter((i) => !i.data.done).sort((a, b) => (b.data.created || '').localeCompare(a.data.created || ''));
  const done = items.filter((i) => i.data.done).sort((a, b) => (b.data.doneAt || '').localeCompare(a.data.doneAt || ''));
  return { todo, done };
}

function addShop(name, { cat, note = '', quiet = false } = {}) {
  name = name.trim();
  if (!name) return false;
  const exists = store.all('shop').find((i) => !i.data.done && i.data.name.toLowerCase() === name.toLowerCase());
  if (exists) { if (!quiet) toast(`${name} staat al op de lijst`); return false; }
  store.put('shop', { name, cat: cat || categorize(name), note, done: false, created: new Date().toISOString(), by: device.me || '' });
  if (name.length <= 40) {
    const h = device.history;
    const key = name.toLowerCase();
    h[key] = { name, n: (h[key]?.n || 0) + 1 };
    device.history = h;
  }
  return true;
}

function submitShopText(text) {
  if (looksLikeList(text)) return bulkSheet(parseList(text));
  addShop(text);
}

// Voorvertoning van meerdere artikelen: aanvinken, categorie kiezen, toevoegen.
function bulkSheet(items, { title = 'Lijst toevoegen', onDone } = {}) {
  if (!items.length) { toast('Geen artikelen gevonden in de tekst'); return; }
  const open = new Set(store.all('shop').filter((i) => !i.data.done).map((i) => i.data.name.toLowerCase()));
  const rows = items.map((it, i) => ({ ...it, i, dup: open.has(it.name.toLowerCase()) }));
  const groups = CATEGORIES.map((c) => [c, rows.filter((r) => r.cat === c.id)]).filter(([, l]) => l.length);
  sheet({
    title,
    saveLabel: 'Voeg toe',
    body: `<p class="hint">${items.length} artikelen gevonden. Vink uit wat je niet nodig hebt; de categorie kun je aanpassen.</p>
      ${groups.map(([c, list]) => `<div class="bulk-group"><h4>${c.icon} ${esc(c.name)}</h4>
        ${list.map((r) => `<div class="bulk-row ${r.dup ? 'dup' : ''}">
          <label class="bulk-check"><input type="checkbox" name="sel-${r.i}" ${r.dup || r.suspicious || r.pantry ? '' : 'checked'}>
            <span>${esc(r.name)}${r.dup ? ' <em>(staat al op de lijst)</em>' : ''}${r.pantry ? ' <em>(voorraad, even checken)</em>' : ''}${r.note ? `<small>${esc(r.note)}</small>` : ''}</span></label>
          ${catSelect(`cat-${r.i}`, r.cat)}
        </div>`).join('')}</div>`).join('')}`,
    onSave: (v) => {
      let n = 0;
      for (const r of rows) if (v[`sel-${r.i}`] && addShop(r.name, { cat: v[`cat-${r.i}`], note: r.note || '', quiet: true })) n++;
      toast(n ? `${n} ${n === 1 ? 'artikel' : 'artikelen'} toegevoegd` : 'Niets toegevoegd');
      onDone?.(n);
    },
  });
}

function pasteSheet() {
  sheet({
    title: 'Lijst plakken',
    saveLabel: 'Verder',
    body: `<label>Plak hier je boodschappenlijst<textarea name="text" rows="10" placeholder="Bijvoorbeeld:\n2 uien\n500 g kipfilet\n1 liter melk\n…of een hele lijst uit een recept of chat"></textarea></label>
      <p class="hint">Elke regel, opsomming (met - of •) of kopje wordt herkend. Recepten en menu’s in de tekst worden overgeslagen.</p>`,
    onSave: (v) => { setTimeout(() => bulkSheet(parseList(v.text)), 50); },
  });
}

function toggleShop(id) {
  const it = store.get(id);
  if (!it) return;
  store.update(id, { done: !it.data.done, doneAt: new Date().toISOString() });
}

function editShop(id) {
  const it = store.get(id);
  const isList = looksLikeList(it.data.name);
  const dlg = sheet({
    title: 'Boodschap',
    body: `${isList ? `<button type="button" class="pill" data-split>Opsplitsen in losse artikelen</button>
           <p class="hint">Dit lijkt een hele lijst in één regel.</p>` : ''}
           <label>Wat<textarea name="name" rows="${isList ? 5 : 1}" required>${esc(it.data.name)}</textarea></label>
           <label>Categorie${catSelect('cat', it.data.cat || categorize(it.data.name))}</label>
           <label>Notitie<input name="note" value="${esc(it.data.note)}" placeholder="bijv. 2 pakken, merk, …"></label>`,
    onSave: (v) => store.update(id, { name: v.name.trim() || it.data.name, note: v.note.trim(), cat: v.cat }),
    onDelete: () => {
      store.remove(id);
      toast('Verwijderd', () => store.put('shop', it.data, id));
    },
  });
  const split = $('[data-split]', dlg);
  if (split) split.onclick = () => {
    dlg.close(); dlg.remove();
    bulkSheet(parseList(it.data.name), { title: 'Opsplitsen', onDone: (n) => { if (n) store.remove(id); } });
  };
}

function shopRow(it) {
  return `<li class="row ${it.data.done ? 'done' : ''}">
    <button class="tickbox" data-toggle="${it.id}" aria-label="Afvinken">${icons.tick}</button>
    <button class="row-main" data-edit="${it.id}">
      <span class="title">${esc(it.data.name)}</span>
      ${it.data.note ? `<span class="sub">${esc(it.data.note)}</span>` : ''}
    </button>
  </li>`;
}

function suggestions() {
  const open = new Set(store.all('shop').filter((i) => !i.data.done).map((i) => i.data.name.toLowerCase()));
  return Object.values(device.history)
    .filter((h) => !open.has(h.name.toLowerCase()) && h.name.length <= 40 && !looksLikeList(h.name))
    .sort((a, b) => b.n - a.n)
    .slice(0, 12);
}

function shopForm() {
  return `<form class="addbar" data-shopform>
    <input name="name" placeholder="Wat moet er gehaald worden?" autocomplete="off" list="shop-history" enterkeyhint="done">
    <button type="button" class="round ghost" data-paste aria-label="Lijst plakken" title="Lijst plakken">${icons.paste}</button>
    <button type="submit" class="round" aria-label="Toevoegen">${icons.plus}</button>
    <datalist id="shop-history"></datalist>
  </form>`;
}

function bindShop(el) {
  el.addEventListener('submit', (e) => {
    const f = e.target.closest('[data-shopform]');
    if (!f) return;
    e.preventDefault();
    submitShopText(f.name.value);
    f.name.value = '';
  });
  // Een geplakte lijst in het invoerveld meteen herkennen.
  el.addEventListener('paste', (e) => {
    const input = e.target.closest('[data-shopform] input');
    const text = e.clipboardData?.getData('text') || '';
    if (!input || !looksLikeList(text)) return;
    e.preventDefault();
    input.value = '';
    bulkSheet(parseList(text));
  });
  el.addEventListener('click', (e) => {
    const t = e.target.closest('[data-toggle]');
    if (t) return toggleShop(t.dataset.toggle);
    const ed = e.target.closest('[data-edit]');
    if (ed) return editShop(ed.dataset.edit);
    const fg = e.target.closest('[data-forget]');
    if (fg) {
      const h = device.history;
      const entry = h[fg.dataset.forget];
      delete h[fg.dataset.forget];
      device.history = h;
      render();
      return toast(`“${entry?.name}” vergeten`, () => { const h2 = device.history; h2[fg.dataset.forget] = entry; device.history = h2; render(); });
    }
    const s = e.target.closest('[data-suggest]');
    if (s) return addShop(s.dataset.suggest);
    if (e.target.closest('[data-paste]')) return pasteSheet();
    if (e.target.closest('[data-clear]')) {
      const done = shopItems().done;
      done.forEach((i) => store.remove(i.id));
      toast(`${done.length} weggehaald`, () => done.forEach((i) => store.put(i.kind, i.data, i.id)));
    }
  });
}

// Sorteer op artikel, niet op de hoeveelheid ervoor ("500 g kipfilet" → "kipfilet").
const sortKey = (name) => name.toLowerCase().replace(/^[\d.,½¼¾]+\s*(g|gr|kg|ml|l|liter|st|stuks?|bakjes?|blikken|blik|pakken|pak|plakken|plak|tenen|teen|zakjes?|zakken|el|tl|bos)?\.?\s+/, '');

function groupedShopHtml(todo) {
  if (!todo.length) return '<p class="empty">De lijst is leeg. 🎉</p>';
  const by = new Map();
  for (const it of todo) {
    const c = CAT[it.data.cat] ? it.data.cat : categorize(it.data.name);
    if (!by.has(c)) by.set(c, []);
    by.get(c).push(it);
  }
  return CATEGORIES.filter((c) => by.has(c.id)).map((c) => `
    <section class="cat-group"><h3>${c.icon} ${esc(c.name)} · ${by.get(c.id).length}</h3>
      <ul class="list">${by.get(c.id).sort((a, b) => sortKey(a.data.name).localeCompare(sortKey(b.data.name), 'nl')).map(shopRow).join('')}</ul></section>`).join('');
}

const chipsHtml = (sug) => (sug.length ? `<div class="chips"><span class="chips-label">Vaak gehaald · tik op × om te vergeten</span>${sug.slice(0, 10)
  .map((s) => `<span class="chip"><button class="chip-add" data-suggest="${esc(s.name)}">+ ${esc(s.name)}</button><button class="chip-x" data-forget="${esc(s.name.toLowerCase())}" aria-label="Vergeet ${esc(s.name)}">${icons.x}</button></span>`).join('')}</div>` : '');

const ShopView = {
  title: 'Boodschappen', icon: icons.cart,
  mount(el) {
    el.innerHTML = `${shopForm()}<div data-region></div>`;
    bindShop(el);
  },
  update(el) {
    const { todo, done } = shopItems();
    const sug = suggestions();
    $('#shop-history', el).innerHTML = sug.map((s) => `<option value="${esc(s.name)}">`).join('');
    $('[data-region]', el).innerHTML = `
      ${groupedShopHtml(todo)}
      ${chipsHtml(sug)}
      ${done.length ? `<div class="section-head"><h3>In het mandje · ${done.length}</h3>
        <button class="link" data-clear>Wis</button></div>
        <ul class="list">${done.map(shopRow).join('')}</ul>` : ''}`;
  },
};

// =====================================================================
// Agenda
// =====================================================================

const repeatLabels = { none: 'Niet herhalen', weekly: 'Elke week', monthly: 'Elke maand', yearly: 'Elk jaar' };

// Afspraken uit gekoppelde agenda's (iCloud/Google/Outlook), alleen-lezen.
const extMemo = new Map();
function externalEvents(from, to) {
  const out = [];
  for (const cal of store.all('calendar')) {
    ICS.refresh(store, cal, render);
    const c = ICS.cached(cal.id);
    if (!c?.events?.length) continue;
    const key = `${cal.id}|${c.at}|${from}|${to}`;
    if (!extMemo.has(key)) {
      for (const k of extMemo.keys()) if (k.startsWith(`${cal.id}|`)) extMemo.delete(k);
      extMemo.set(key, ICS.expand(c.events, from, to));
    }
    extMemo.get(key).forEach((o, i) => out.push({
      id: `ext:${cal.id}:${i}`, ext: true, cal,
      data: { title: o.title, date: o.date, time: o.time, end: o.end, who: cal.data.who, note: [o.multi, o.location].filter(Boolean).join(' · ') },
    }));
  }
  return out;
}
const extById = new Map();

function agendaDays(from, to) {
  const map = new Map();
  for (const ev of store.all('event')) {
    for (const d of D.occurrences(ev.data, from, to)) {
      if (!map.has(d)) map.set(d, []);
      map.get(d).push(ev);
    }
  }
  extById.clear();
  for (const ev of externalEvents(from, to)) {
    extById.set(ev.id, ev);
    if (!map.has(ev.data.date)) map.set(ev.data.date, []);
    map.get(ev.data.date).push(ev);
  }
  for (const list of map.values()) list.sort((a, b) => (a.data.time || '').localeCompare(b.data.time || ''));
  return [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
}

function showExternal(ev) {
  const d = ev.data;
  sheet({
    title: 'Afspraak',
    saveLabel: 'Sluit',
    body: `<h3 class="sheet-title">${esc(d.title)}</h3>
      <p>${esc(D.dayLabel(d.date))}, ${d.time ? `${esc(d.time)}${d.end ? `–${esc(d.end)}` : ''}` : 'hele dag'}</p>
      ${d.note ? `<p class="hint">${esc(d.note)}</p>` : ''}
      <p class="hint">Uit de gekoppelde agenda “${esc(ev.cal.data.name)}”${ev.cal.data.who ? ` (${esc(ev.cal.data.who)})` : ''}.
      Wijzigen doe je in die agenda zelf; de app ververst elk half uur.</p>`,
    onSave: () => {},
  });
}

function editEvent(id, presetDate) {
  if (id && id.startsWith('ext:')) { const ev = extById.get(id); if (ev) showExternal(ev); return; }
  const ev = id ? store.get(id) : null;
  const d = ev?.data || { date: presetDate || D.today(), repeat: 'none', who: '' };
  sheet({
    title: ev ? 'Afspraak' : 'Nieuwe afspraak',
    body: `<label>Wat<input name="title" value="${esc(d.title)}" required placeholder="bijv. Etentje bij oma"></label>
      <label>Datum<input type="date" name="date" value="${esc(d.date)}" required></label>
      <div class="two">
        <label>Begin<input type="time" name="time" value="${esc(d.time)}"></label>
        <label>Eind<input type="time" name="end" value="${esc(d.end)}"></label>
      </div>
      <p class="hint">Laat de tijd leeg voor een hele dag.</p>
      <label>Voor wie${whoSelect(d.who)}</label>
      <label>Herhalen${select('repeat', Object.entries(repeatLabels), d.repeat || 'none')}</label>
      <label>Notitie<textarea name="note" rows="2">${esc(d.note)}</textarea></label>`,
    onSave: (v) => {
      const data = { title: v.title.trim(), date: v.date, time: v.time, end: v.end, who: v.who, repeat: v.repeat, note: v.note.trim() };
      if (ev) store.put('event', data, id); else store.put('event', data);
    },
    onDelete: ev ? () => {
      store.remove(id);
      toast('Afspraak verwijderd', () => store.put('event', ev.data, id));
    } : null,
  });
}

function eventRow(ev) {
  const d = ev.data;
  const time = d.time ? `${d.time}${d.end ? `–${d.end}` : ''}` : 'Hele dag';
  return `<li class="row event ${whoClass(d.who)} ${ev.ext ? 'ext' : ''}">
    <button class="row-main" data-event="${ev.id}">
      <span class="time">${esc(time)}${ev.ext ? ` · ${esc(ev.cal.data.name)}` : ''}</span>
      <span class="title">${esc(d.title)}${d.repeat && d.repeat !== 'none' ? `<i class="mini">${icons.repeat}</i>` : ''}</span>
      ${d.note ? `<span class="sub">${esc(d.note)}</span>` : ''}
    </button>
    ${whoTag(d.who)}
  </li>`;
}

function agendaHtml(days, { long = true, emptyDays = false, from, to } = {}) {
  if (emptyDays) {
    const map = new Map(days);
    days = [];
    for (let d = from; d <= to; d = D.addDays(d, 1)) days.push([d, map.get(d) || []]);
  }
  if (!days.length) return '<p class="empty">Geen afspraken gepland.</p>';
  return days.map(([date, evs]) => `
    <section class="day ${date === D.today() ? 'is-today' : ''}">
      <h3>${esc(D.dayLabel(date, long))}${D.diffDays(D.today(), date) <= 1 ? ` <small>${esc(D.longDate(date))}</small>` : ''}</h3>
      ${evs.length ? `<ul class="list">${evs.map(eventRow).join('')}</ul>` : '<p class="nothing">—</p>'}
    </section>`).join('');
}

const AgendaView = {
  title: 'Agenda', icon: icons.cal,
  mount(el) {
    el.innerHTML = `<div class="toolbar">
        <button class="pill" data-new-event>${icons.plus} Afspraak</button>
        <label class="switch"><input type="checkbox" data-past> Toon afgelopen 2 weken</label>
      </div><div data-region></div>`;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-new-event]')) return editEvent(null);
      const r = e.target.closest('[data-event]');
      if (r) editEvent(r.dataset.event);
    });
    $('[data-past]', el).onchange = () => this.update(el);
  },
  update(el) {
    const past = $('[data-past]', el).checked;
    const from = past ? D.addDays(D.today(), -14) : D.today();
    const to = D.addDays(D.today(), 90);
    $('[data-region]', el).innerHTML = agendaHtml(agendaDays(from, to));
  },
};

// =====================================================================
// Weekmenu
// =====================================================================

const MEALS = { ontbijt: 'Ontbijt', lunch: 'Lunch', diner: 'Diner' };
const MEAL_ORDER = ['ontbijt', 'lunch', 'diner'];

function allRecipes() {
  const own = store.all('recipe').map((r) => ({
    id: r.id, custom: true, name: r.data.name, meal: r.data.meal || 'diner', veg: !!r.data.veg, time: +r.data.time || 30,
    desc: r.data.desc || '', persons: +r.data.persons || 2, ing: (r.data.ing || '').split('\n').map((l) => l.trim()).filter(Boolean),
  }));
  return [...BUILTIN_RECIPES, ...own];
}
const recipeById = (id) => allRecipes().find((r) => r.id === id);

const PLURAL = {
  ui: 'uien', 'rode ui': 'rode uien', wortel: 'wortels', paprika: "paprika's", citroen: 'citroenen', limoen: 'limoenen',
  avocado: "avocado's", courgette: 'courgettes', aubergine: 'aubergines', komkommer: 'komkommers', prei: 'preien', mango: "mango's",
  rookworst: 'rookworsten', zalmfilet: 'zalmfilets', hamburger: 'hamburgers', kippenpoot: 'kippenpoten', schnitzel: 'schnitzels',
  pizzabodem: 'pizzabodems', afbakstokbrood: 'afbakstokbroden', stokbrood: 'stokbroden', pitabroodje: 'pitabroodjes',
  hamburgerbroodje: 'hamburgerbroodjes', kabeljauw: 'kabeljauwfilets', naan: 'naans', bagels: 'bagels', laurierblad: 'laurierbladeren',
};

// Ingrediënten van een recept voor N personen: [{ name, qty, unit }]
function scaledIngredients(r, persons) {
  return r.ing.map((line) => {
    const p = parseIngredient(line);
    const per = r.custom ? (p.qty == null ? null : p.qty / r.persons) : p.qty;
    return { name: p.name, unit: p.unit, qty: per == null ? null : per * persons };
  });
}

function ingredientLabel({ name, qty, unit }) {
  if (qty == null) return capitalize(name);
  const amt = formatAmount(qty, unit);
  if (unit === 'el' || unit === 'tl') return `${capitalize(name)} (${amt})`;
  if (unit === 'st') return `${amt} ${+amt > 1 ? (PLURAL[name.toLowerCase()] || name) : name}`;
  return `${amt} ${name}`;
}

// Boodschappen voor een set (recept, personen): samengevoegd per ingrediënt.
function shoppingFor(entries) {
  const sum = new Map();
  for (const { recipe, persons } of entries) {
    for (const ing of scaledIngredients(recipe, persons)) {
      const key = `${ing.name.toLowerCase()}|${ing.unit}`;
      const cur = sum.get(key) || { ...ing, qty: ing.qty == null ? null : 0, recipes: new Set() };
      if (ing.qty != null) cur.qty = (cur.qty || 0) + ing.qty;
      cur.recipes.add(recipe.name);
      sum.set(key, cur);
    }
  }
  return [...sum.values()].map((i) => ({
    name: ingredientLabel(i),
    cat: categorize(i.name),
    pantry: PANTRY.has(i.name.toLowerCase()),
    note: `voor ${[...i.recipes].slice(0, 3).join(', ')}${i.recipes.size > 3 ? ` +${i.recipes.size - 3}` : ''}`,
  }));
}

function menus() {
  return store.all('menu').sort((a, b) => (b.data.start || '').localeCompare(a.data.start || '') || (b.data.created || '').localeCompare(a.data.created || ''));
}
const menuEnd = (m) => D.addDays(m.data.start, (m.data.days || 1) - 1);

// Recepten die de afgelopen 3 weken gekozen zijn.
function recentlyEaten(before) {
  const from = D.addDays(before, -21);
  const ids = new Set();
  for (const m of store.all('menu')) {
    for (const sl of m.data.slots || []) if (sl.choice && sl.choice !== 'skip' && sl.date >= from && sl.date < before) ids.add(sl.choice);
  }
  return ids;
}

const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

function pickOptions(slot, params, used, recent, avoid = new Set()) {
  let pool = allRecipes().filter((r) => r.meal === slot.meal);
  const weekday = D.parse(slot.date).getDay();
  if (params.veg === 'all' || (params.veg === 'some' && slot.vegDay)) pool = pool.filter((r) => r.veg).length >= 2 ? pool.filter((r) => r.veg) : pool;
  if (params.quick && slot.meal === 'diner' && weekday >= 1 && weekday <= 5) {
    const quick = pool.filter((r) => r.time <= 30);
    if (quick.length >= 4) pool = quick;
  }
  const score = (r) => (avoid.has(r.id) ? 100 : 0) + (used.has(r.id) ? 10 : 0) + (recent.has(r.id) ? 5 : 0) + (r.custom ? -1 : 0) + Math.random() * 3;
  const sorted = shuffle([...pool]).sort((a, b) => score(a) - score(b));
  return sorted.slice(0, 2).map((r) => r.id);
}

function generateMenu(params) {
  const recent = recentlyEaten(params.start);
  const used = new Set();
  const slots = [];
  for (let i = 0; i < params.days; i++) {
    const date = D.addDays(params.start, i);
    for (const meal of MEAL_ORDER.filter((m) => params.meals.includes(m))) {
      const slot = { date, meal, vegDay: params.veg === 'some' && meal === 'diner' && i % 3 === 1, choice: null };
      slot.options = pickOptions(slot, params, meal === 'diner' ? used : new Set(), recent);
      if (meal === 'diner') slot.options.forEach((id) => used.add(id));
      slots.push(slot);
    }
  }
  return { ...params, slots, status: 'draft', created: new Date().toISOString(), by: device.me || '' };
}

function newMenuSheet() {
  const last = menus()[0]?.data;
  const nextMonday = D.addDays(D.today(), (8 - new Date().getDay()) % 7 || 7);
  sheet({
    title: 'Nieuw weekmenu',
    saveLabel: 'Maak menu',
    body: `<div class="two">
        <label>Vanaf<input type="date" name="start" value="${esc(new Date().getDay() >= 4 || new Date().getDay() === 0 ? nextMonday : D.today())}" required></label>
        <label>Aantal dagen<input type="number" name="days" min="1" max="14" value="${esc(last?.days || 7)}" required></label>
      </div>
      <fieldset class="checks"><legend>Welke maaltijden?</legend>
        ${MEAL_ORDER.map((m) => `<label class="switch"><input type="checkbox" name="meal-${m}" ${(last?.meals || ['diner']).includes(m) ? 'checked' : ''}> ${MEALS[m]}</label>`).join('')}
      </fieldset>
      <label>Voor hoeveel personen?<input type="number" name="persons" min="1" max="12" value="${esc(last?.persons || 2)}" required></label>
      <label>Vegetarisch${select('veg', [['any', 'Maakt niet uit'], ['some', 'Een paar dagen per week'], ['all', 'Alles vegetarisch']], last?.veg || 'any')}</label>
      <label class="switch"><input type="checkbox" name="quick" ${last?.quick ? 'checked' : ''}> Doordeweeks snel (max. 30 min)</label>
      <p class="hint">Per maaltijd krijgen jullie 2 opties om uit te kiezen. Gerechten van de afgelopen 3 weken komen minder snel terug.</p>`,
    onSave: (v) => {
      const meals = MEAL_ORDER.filter((m) => v[`meal-${m}`]);
      if (!meals.length) { toast('Kies minstens één maaltijd'); return false; }
      const params = { start: v.start, days: Math.min(14, Math.max(1, +v.days || 7)), persons: Math.max(1, +v.persons || 2), meals, veg: v.veg, quick: !!v.quick };
      for (const m of menus()) if (m.data.status === 'draft') store.remove(m.id);
      store.put('menu', generateMenu(params));
      go('menu');
    },
  });
}

function updateSlot(menuId, idx, patch) {
  const m = store.get(menuId);
  if (!m) return;
  const slots = m.data.slots.map((s, i) => (i === idx ? { ...s, ...patch } : s));
  store.update(menuId, { slots });
}

function rerollSlot(menuId, idx) {
  const m = store.get(menuId);
  const slot = m.data.slots[idx];
  const used = new Set(m.data.slots.filter((s, i) => i !== idx && s.meal === slot.meal).flatMap((s) => s.options));
  const options = pickOptions(slot, m.data, used, recentlyEaten(m.data.start), new Set(slot.options));
  updateSlot(menuId, idx, { options, choice: null });
}

function finishMenu(menuId) {
  const m = store.get(menuId);
  const entries = m.data.slots.filter((s) => s.choice && s.choice !== 'skip').map((s) => ({ recipe: recipeById(s.choice), persons: m.data.persons })).filter((e) => e.recipe);
  store.update(menuId, { status: 'final' });
  if (!entries.length) return;
  bulkSheet(shoppingFor(entries), { title: 'Boodschappen voor het menu' });
}

function recipeSteps(r) {
  if (!r.custom) return STEPS[r.id] || [];
  // Eigen recept: elke regel van de bereiding is een stap (alleen als er meerdere regels zijn).
  const lines = (r.desc || '').split('\n').map((l) => l.replace(/^\s*(\d+[.)]|[-•*])\s*/, '').trim()).filter(Boolean);
  return lines.length > 1 ? lines : [];
}

function recipeSheet(id, persons = 2) {
  const r = recipeById(id);
  if (!r) return;
  const ings = scaledIngredients(r, persons);
  const steps = recipeSteps(r);
  keepAwake(); // scherm aan laten tijdens het koken
  const dlg = sheet({
    title: MEALS[r.meal] || 'Recept',
    saveLabel: 'Op de lijst',
    body: `<h3 class="sheet-title">${esc(r.name)}</h3>
      <p class="hint">${r.time} min${r.veg ? ' · vegetarisch' : ''} · voor ${persons} ${persons === 1 ? 'persoon' : 'personen'}${r.custom ? ' · eigen recept' : ''}</p>
      ${r.desc && !(r.custom && steps.length) ? `<p>${esc(r.desc)}</p>` : ''}
      <h4 class="recipe-h">Ingrediënten <small>voor ${persons} ${persons === 1 ? 'persoon' : 'personen'}</small></h4>
      <ul class="ing">${ings.map((i) => `<li>${esc(ingredientLabel(i))}</li>`).join('')}</ul>
      ${steps.length ? `<h4 class="recipe-h">Bereiding</h4>
      <ol class="steps">${steps.map((st) => `<li>${esc(st)}</li>`).join('')}</ol>` : ''}
      <p class="hint">Tip: het scherm blijft aan zolang dit recept openstaat. Met “Op de lijst” zet je de ingrediënten op de boodschappenlijst.</p>`,
    onSave: () => { setTimeout(() => bulkSheet(shoppingFor([{ recipe: r, persons }]), { title: r.name }), 50); },
  });
  dlg.addEventListener('close', () => { if (current !== 'muur') { wakeLock?.release?.().catch(() => {}); wakeLock = null; } });
}

function editRecipe(id) {
  const rec = id ? store.get(id) : null;
  const d = rec?.data || { meal: 'diner', persons: 2, time: 30 };
  sheet({
    title: rec ? 'Eigen recept' : 'Nieuw recept',
    body: `<label>Naam<input name="name" value="${esc(d.name)}" required placeholder="bijv. Oma’s macaroni"></label>
      <div class="two">
        <label>Maaltijd${select('meal', Object.entries(MEALS), d.meal)}</label>
        <label>Personen<input type="number" name="persons" min="1" max="12" value="${esc(d.persons)}"></label>
      </div>
      <div class="two">
        <label>Tijd (min)<input type="number" name="time" min="5" max="300" step="5" value="${esc(d.time)}"></label>
        <label class="switch inline"><input type="checkbox" name="veg" ${d.veg ? 'checked' : ''}> Vegetarisch</label>
      </div>
      <label>Ingrediënten (één per regel)<textarea name="ing" rows="7" placeholder="400 g kipfilet\n1 ui\n2 teen knoflook\n1 blik tomatenblokjes">${esc(d.ing)}</textarea></label>
      <p class="hint">Hoeveelheden voor het aantal personen hierboven; de app rekent ze om.</p>
      <label>Bereiding / notitie<textarea name="desc" rows="3">${esc(d.desc)}</textarea></label>`,
    onSave: (v) => {
      const data = { name: v.name.trim(), meal: v.meal, persons: +v.persons || 2, time: +v.time || 30, veg: !!v.veg, ing: v.ing.trim(), desc: v.desc.trim() };
      if (rec) store.put('recipe', data, id); else store.put('recipe', data);
    },
    onDelete: rec ? () => { store.remove(id); toast('Recept verwijderd', () => store.put('recipe', rec.data, id)); } : null,
  });
}

function optionCard(m, idx, rid) {
  const r = recipeById(rid);
  if (!r) return '';
  const chosen = m.data.slots[idx].choice === rid;
  return `<div class="opt ${chosen ? 'chosen' : ''}">
    <button class="opt-main" data-choose="${idx}" data-rid="${esc(rid)}">
      <span class="opt-name">${esc(r.name)}</span>
      <span class="opt-meta">${r.time} min${r.veg ? ' · 🌱' : ''}${r.custom ? ' · eigen' : ''}</span>
      ${chosen ? `<span class="opt-check">${icons.tick}</span>` : ''}
    </button>
    <button class="opt-info" data-recipe="${esc(rid)}" data-persons="${m.data.persons}" aria-label="Bekijk recept">${icons.info}</button>
  </div>`;
}

function draftHtml(m) {
  const slots = m.data.slots;
  const done = slots.filter((s) => s.choice).length;
  const days = [...new Set(slots.map((s) => s.date))];
  return `<section class="draft">
    <div class="section-head"><h3>Kies jullie menu · ${done}/${slots.length}</h3><button class="link" data-del-menu="${m.id}">Verwijder</button></div>
    <p class="hint">Tik op een gerecht om het te kiezen, of op ⓘ voor het recept. ${m.data.persons} personen · ${m.data.days} dagen.</p>
    ${days.map((date) => `<div class="menu-day"><h4>${esc(D.longDate(date))}${D.diffDays(D.today(), date) <= 1 && D.diffDays(D.today(), date) >= 0 ? ` <small>${esc(D.dayLabel(date).toLowerCase())}</small>` : ''}</h4>
      ${slots.map((s, i) => [s, i]).filter(([s]) => s.date === date).map(([s, i]) => `
        <div class="slot ${s.choice === 'skip' ? 'skipped' : ''}">
          <div class="slot-head"><span>${MEALS[s.meal]}</span>
            <span class="slot-actions"><button class="link small" data-reroll="${i}">${icons.shuffle} Andere</button>
            <button class="link small" data-skip="${i}">${s.choice === 'skip' ? 'Toch wel' : 'Overslaan'}</button></span></div>
          ${s.choice === 'skip' ? '<p class="nothing">Overgeslagen (uit eten, restjes…)</p>' : `<div class="opts">${s.options.map((rid) => optionCard(m, i, rid)).join('')}</div>`}
        </div>`).join('')}</div>`).join('')}
    <button class="pill big wide" data-finish="${m.id}" ${done < slots.length ? 'disabled' : ''}>${done < slots.length ? `Nog ${slots.length - done} te kiezen` : 'Klaar: maak boodschappenlijst'}</button>
  </section>`;
}

function chosenList(m, { compact = false } = {}) {
  const days = [...new Set(m.data.slots.map((s) => s.date))];
  return days.map((date) => {
    const items = m.data.slots.filter((s) => s.date === date && s.choice && s.choice !== 'skip');
    const skipped = m.data.slots.some((s) => s.date === date && s.choice === 'skip');
    return `<li class="row menu-row ${date === D.today() ? 'is-today' : ''}"><span class="menu-date">${esc(D.dayLabel(date, false))}</span>
      <span class="menu-meals">${items.map((s) => `<button class="link-plain meal-link" data-recipe="${esc(s.choice)}" data-persons="${m.data.persons}">${compact ? '' : `<small>${MEALS[s.meal]}</small> `}<span>${esc(recipeById(s.choice)?.name || '?')}</span><span class="recipe-go">Recept ›</span></button>`).join('')}
      ${!items.length && skipped ? '<span class="nothing">—</span>' : ''}</span></li>`;
  }).join('');
}

const MenuView = {
  title: 'Weekmenu', tab: 'Menu', icon: icons.menu,
  mount(el) {
    el.innerHTML = `<div class="toolbar"><button class="pill" data-new-menu>${icons.plus} Nieuw weekmenu</button></div><div data-region></div>`;
    el.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-new-menu]')) return newMenuSheet();
      const ch = t.closest('[data-choose]');
      if (ch) {
        const m = menus().find((x) => x.data.status === 'draft');
        const idx = +ch.dataset.choose;
        return updateSlot(m.id, idx, { choice: m.data.slots[idx].choice === ch.dataset.rid ? null : ch.dataset.rid });
      }
      const rr = t.closest('[data-reroll]');
      if (rr) return rerollSlot(menus().find((x) => x.data.status === 'draft').id, +rr.dataset.reroll);
      const sk = t.closest('[data-skip]');
      if (sk) {
        const m = menus().find((x) => x.data.status === 'draft');
        const idx = +sk.dataset.skip;
        return updateSlot(m.id, idx, { choice: m.data.slots[idx].choice === 'skip' ? null : 'skip' });
      }
      const fin = t.closest('[data-finish]');
      if (fin) return finishMenu(fin.dataset.finish);
      const del = t.closest('[data-del-menu]');
      if (del) {
        const m = store.get(del.dataset.delMenu);
        store.remove(m.id);
        return toast('Menu verwijderd', () => store.put('menu', m.data, m.id));
      }
      const rc = t.closest('[data-recipe]');
      if (rc) return recipeSheet(rc.dataset.recipe, +rc.dataset.persons || 2);
      const lst = t.closest('[data-menu-list]');
      if (lst) return finishMenu(lst.dataset.menuList);
      if (t.closest('[data-new-recipe]')) return editRecipe(null);
      const er = t.closest('[data-edit-recipe]');
      if (er) return editRecipe(er.dataset.editRecipe);
    });
  },
  update(el) {
    const all = menus();
    const draft = all.find((m) => m.data.status === 'draft');
    const finals = all.filter((m) => m.data.status === 'final');
    const current = finals.filter((m) => menuEnd(m) >= D.today()).sort((a, b) => a.data.start.localeCompare(b.data.start));
    const past = finals.filter((m) => menuEnd(m) < D.today());
    const own = store.all('recipe').sort((a, b) => a.data.name.localeCompare(b.data.name, 'nl'));
    $('[data-region]', el).innerHTML = `
      ${draft ? draftHtml(draft) : ''}
      ${current.map((m) => `<section class="group"><div class="section-head"><h3>Menu ${esc(D.dayLabel(m.data.start, false).toLowerCase())}${m.data.days > 1 ? ` – ${esc(D.dayLabel(menuEnd(m), false).toLowerCase())}` : ''}</h3>
        <button class="link" data-menu-list="${m.id}">Boodschappen</button></div>
        <ul class="list">${chosenList(m)}</ul></section>`).join('')}
      ${!draft && !current.length ? '<p class="empty">Nog geen weekmenu. Tik op “Nieuw weekmenu” om te beginnen.</p>' : ''}
      ${past.length ? `<section class="group"><h3>Eerder gegeten</h3>
        ${past.map((m) => `<details class="past"><summary>Week van ${esc(D.longDate(m.data.start))} <small>${m.data.slots.filter((s) => s.choice && s.choice !== 'skip').length} gerechten</small></summary>
          <ul class="list">${chosenList(m)}</ul></details>`).join('')}</section>` : ''}
      <section class="group"><div class="section-head"><h3>Eigen recepten · ${own.length}</h3><button class="link" data-new-recipe>+ Recept</button></div>
        ${own.length ? `<ul class="list">${own.map((r) => `<li class="row"><button class="row-main" data-edit-recipe="${r.id}">
          <span class="title">${esc(r.data.name)}</span><span class="sub">${MEALS[r.data.meal] || ''} · ${esc(r.data.time)} min${r.data.veg ? ' · 🌱' : ''}</span></button></li>`).join('')}</ul>`
          : '<p class="hint">Voeg jullie favoriete gerechten toe; ze komen dan ook voor in de weekmenu’s.</p>'}
      </section>`;
  },
};

// Wat eten we vandaag (voor muurscherm)?
function todaysMeals() {
  const t = D.today();
  const out = [];
  for (const m of store.all('menu')) {
    for (const s of m.data.slots || []) {
      if (s.date === t && s.choice && s.choice !== 'skip' && (m.data.status === 'final' || s.choice)) {
        const r = recipeById(s.choice);
        if (r) out.push({ meal: s.meal, name: r.name, id: r.id, persons: m.data.persons });
      }
    }
  }
  return out.sort((a, b) => MEAL_ORDER.indexOf(a.meal) - MEAL_ORDER.indexOf(b.meal));
}

// =====================================================================
// Taken
// =====================================================================

const everyLabels = { once: 'Eenmalig', day: 'Elke dag', week: 'Elke week', '2weeks': 'Elke 2 weken', month: 'Elke maand' };

function choreGroups() {
  const t = D.today();
  const groups = { late: [], today: [], week: [], later: [] };
  for (const c of store.all('chore')) {
    const n = D.diffDays(t, c.data.due || t);
    if (n < 0) groups.late.push(c);
    else if (n === 0) groups.today.push(c);
    else if (n <= 7) groups.week.push(c);
    else groups.later.push(c);
  }
  for (const g of Object.values(groups)) g.sort((a, b) => (a.data.due || '').localeCompare(b.data.due || '') || a.data.title.localeCompare(b.data.title));
  return groups;
}

function completeChore(id) {
  const c = store.get(id);
  if (!c) return;
  const prev = { ...c.data };
  if (!c.data.every || c.data.every === 'once') {
    store.remove(id);
    toast(`✓ ${c.data.title}`, () => store.put('chore', prev, id));
  } else {
    const due = D.nextDue(c.data.every);
    store.update(id, { due, lastDone: D.today(), lastBy: device.me || '' });
    toast(`✓ ${c.data.title} — volgende keer ${D.dayLabel(due).toLowerCase()}`, () => store.put('chore', prev, id));
  }
}

function editChore(id) {
  const c = id ? store.get(id) : null;
  const d = c?.data || { every: 'week', due: D.today(), who: '' };
  sheet({
    title: c ? 'Taak' : 'Nieuwe taak',
    body: `<label>Wat<input name="title" value="${esc(d.title)}" required placeholder="bijv. Badkamer schoonmaken"></label>
      <label>Wie${whoSelect(d.who)}</label>
      <label>Hoe vaak${select('every', Object.entries(everyLabels), d.every || 'once')}</label>
      <label>Eerstvolgende keer<input type="date" name="due" value="${esc(d.due)}" required></label>
      ${d.lastDone ? `<p class="hint">Laatst gedaan: ${esc(D.dayLabel(d.lastDone).toLowerCase())}${d.lastBy ? ` door ${esc(d.lastBy)}` : ''}</p>` : ''}`,
    onSave: (v) => {
      const data = { ...d, title: v.title.trim(), who: v.who, every: v.every, due: v.due };
      if (c) store.put('chore', data, id); else store.put('chore', data);
    },
    onDelete: c ? () => {
      store.remove(id);
      toast('Taak verwijderd', () => store.put('chore', c.data, id));
    } : null,
  });
}

function choreRow(c) {
  const d = c.data;
  const n = D.diffDays(D.today(), d.due || D.today());
  const when = n < 0 ? `${-n} ${-n === 1 ? 'dag' : 'dagen'} te laat` : D.dayLabel(d.due, false);
  return `<li class="row chore ${n < 0 ? 'late' : ''}">
    <button class="tickbox" data-done="${c.id}" aria-label="Gedaan">${icons.tick}</button>
    <button class="row-main" data-chore="${c.id}">
      <span class="title">${esc(d.title)}</span>
      <span class="sub">${esc(when)}${d.every && d.every !== 'once' ? ` · ${esc(everyLabels[d.every].toLowerCase())}` : ''}</span>
    </button>
    ${whoTag(d.who)}
  </li>`;
}

function bindChores(el) {
  el.addEventListener('click', (e) => {
    const done = e.target.closest('[data-done]');
    if (done) {
      done.closest('.row').classList.add('done');
      return setTimeout(() => completeChore(done.dataset.done), 250);
    }
    const r = e.target.closest('[data-chore]');
    if (r) return editChore(r.dataset.chore);
    if (e.target.closest('[data-new-chore]')) editChore(null);
  });
}

const ChoreView = {
  title: 'Taken', icon: icons.check,
  mount(el) {
    el.innerHTML = `<div class="toolbar">
        <button class="pill" data-new-chore>${icons.plus} Taak</button>
        <div class="filter" data-filter></div>
      </div><div data-region></div>`;
    bindChores(el);
    el.addEventListener('click', (e) => {
      const f = e.target.closest('[data-who]');
      if (f) { this.filter = f.dataset.who; this.update(el); }
    });
  },
  filter: '',
  update(el) {
    const opts = [['', 'Iedereen'], ...whoOptions().map((p) => [p, p])];
    $('[data-filter]', el).innerHTML = opts.map(([v, l]) =>
      `<button class="seg ${this.filter === v ? 'on' : ''}" data-who="${esc(v)}">${esc(l)}</button>`).join('');
    const g = choreGroups();
    const f = (list) => (this.filter ? list.filter((c) => c.data.who === this.filter || (!c.data.who || c.data.who === 'Samen')) : list);
    const block = (title, list, cls = '') => (list.length
      ? `<section class="group ${cls}"><h3>${title} · ${list.length}</h3><ul class="list">${list.map(choreRow).join('')}</ul></section>` : '');
    const html = block('Te laat', f(g.late), 'late') + block('Vandaag', f(g.today)) + block('Komende week', f(g.week)) + block('Later', f(g.later));
    $('[data-region]', el).innerHTML = html || '<p class="empty">Geen taken. Voeg er een toe met “+ Taak”.</p>';
  },
};

// =====================================================================
// Planten
// =====================================================================

const plantList = () => store.all('plant').sort((a, b) =>
  (a.data.room || '').localeCompare(b.data.room || '', 'nl') || (a.data.name || '').localeCompare(b.data.name || '', 'nl'));
const thirstyPlants = () => store.all('plant').filter((p) => { const n = P.waterDue(p); return n !== null && n <= 0; });
const rooms = () => [...new Set(store.all('plant').map((p) => p.data.room).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'nl'));
const lightLabel = (v) => P.LIGHT.find(([k]) => k === v)?.[1] || '';
const statusTag = (st) => { const s = P.STATUS[st]; return s ? `<span class="pstatus ${s.cls}">${esc(s.label)}</span>` : ''; };

function waterPlant(id) {
  const p = store.get(id);
  if (!p) return;
  const prev = { ...p.data };
  store.update(id, { lastWatered: D.today(), lastWateredBy: device.me || '' });
  const next = P.nextWater(store.get(id));
  toast(`💧 ${p.data.name}${next ? ` — volgende keer ${D.dayLabel(next).toLowerCase()}` : ''}`, () => store.put('plant', prev, id));
}

function plantRow(p) {
  const d = p.data;
  const due = P.waterDue(p);
  const thirsty = due !== null && due <= 0;
  const recheck = d.recheck && d.recheck <= D.today();
  const sub = [d.room, P.waterLabel(p), recheck ? 'tijd voor een nieuwe scan' : ''].filter(Boolean).join(' · ');
  return `<li class="row plant ${due !== null && due < 0 ? 'late' : ''}">
    ${thirsty ? `<button class="tickbox water" data-water="${p.id}" aria-label="Water gegeven">${icons.drop}</button>` : ''}
    <button class="row-main plant-main" data-plant="${p.id}">
      ${d.photo ? `<img class="pthumb" src="${esc(d.photo)}" alt="">` : `<span class="pthumb none">${icons.leaf}</span>`}
      <span class="ptext"><span class="title">${esc(d.name)}</span><span class="sub">${esc(sub)}</span></span>
    </button>
    ${statusTag(d.status)}
  </li>`;
}

// ---------- Rapport ----------

function reportHtml(r) {
  if (!r) return '';
  if (r.is_plant === false) {
    return '<p class="pbanner bad">Op deze foto’s is geen plant goed te herkennen. Maak een nieuwe foto van de hele plant, bij daglicht.</p>';
  }
  const s = P.STATUS[r.gezondheid?.status] || P.STATUS.aandacht;
  const soort = r.soort || {};
  const v = r.verzorging || {};
  const sev = { laag: 'Licht', middel: 'Middel', hoog: 'Ernstig' };
  const plek = { goed: 'ok', 'kan beter': 'warn', 'niet goed': 'bad', onbekend: '' };
  const tox = { 'niet giftig': 'ok', 'licht giftig': 'warn', giftig: 'bad', onbekend: '' };
  const row = (label, text) => (text ? `<dt>${esc(label)}</dt><dd>${esc(text)}</dd>` : '');
  return `
    <p class="pbanner ${s.cls}">${s.icon} <b>${esc(s.label)}</b> — ${esc(r.gezondheid?.samenvatting)}</p>
    <p class="psoort"><b>${esc(soort.naam)}</b> <i>${esc(soort.latijn)}</i>
      <span class="hint">· zekerheid ${esc(soort.zekerheid)}${soort.alternatieven?.length ? ` · kan ook zijn: ${esc(soort.alternatieven.join(', '))}` : ''}</span></p>
    ${(r.problemen || []).length ? `<h4>Wat er te zien is</h4>${r.problemen.map((x) => `
      <div class="pproblem">
        <div class="phead"><b>${esc(x.titel)}</b> <span class="pstatus ${x.ernst === 'hoog' ? 'bad' : x.ernst === 'middel' ? 'warn' : 'ok'}">${esc(sev[x.ernst] || x.ernst)}</span></div>
        ${x.besmettelijk ? '<p class="pwarn">Kan overslaan op andere planten: zet deze plant even apart.</p>' : ''}
        <p>${esc(x.wat_te_zien)}</p>
        <p><span class="hint">Oorzaak:</span> ${esc(x.oorzaak)}</p>
        ${x.aanpak?.length ? `<ol>${x.aanpak.map((a) => `<li>${esc(a)}</li>`).join('')}</ol>` : ''}
      </div>`).join('')}` : ''}
    ${r.plek ? `<h4>De plek <span class="pstatus ${plek[r.plek.oordeel] || ''}">${esc(r.plek.oordeel)}</span></h4>
      <p>${esc(r.plek.uitleg)}</p>${r.plek.advies ? `<p><span class="hint">Advies:</span> ${esc(r.plek.advies)}</p>` : ''}` : ''}
    <h4>Verzorging</h4>
    <dl class="pcare">
      ${v.water_dagen_zomer || v.water_dagen_winter ? `<dt>Water</dt><dd>Ongeveer om de ${esc(v.water_dagen_zomer)} dagen in de zomer, om de ${esc(v.water_dagen_winter)} dagen in de winter. ${esc(v.water)}</dd>` : row('Water', v.water)}
      ${row('Licht', v.licht)}${row('Luchtvochtigheid', v.luchtvochtigheid)}${row('Temperatuur', v.temperatuur)}
      ${row('Voeding', v.voeding)}${row('Verpotten', v.verpotten)}
    </dl>
    ${v.extra?.length ? `<ul class="ptips">${v.extra.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>` : ''}
    ${r.giftig ? `<h4>Kinderen en huisdieren <span class="pstatus ${tox[r.giftig.niveau] || ''}">${esc(r.giftig.niveau)}</span></h4><p>${esc(r.giftig.uitleg)}</p>` : ''}
    <p class="hint small">Dit advies is gemaakt door AI op basis van de foto’s. Twijfel je bij een zieke plant, vraag het dan ook even bij een tuincentrum.</p>`;
}

// ---------- Scannen ----------

function scanSheet(plantId = null) {
  const plants = plantList();
  let target = plantId ? store.get(plantId) : null;
  const photos = [];
  const d = target?.data || {};
  const opt = (arr, v) => arr.map((x) => (Array.isArray(x) ? x : [x, x || 'Weet ik niet']));
  const dlg = sheet({
    title: target ? `${d.name} scannen` : 'Plant scannen',
    saveLabel: 'Scan',
    body: `
      <div class="photo-pick">
        <label class="pill"><input type="file" accept="image/*" multiple hidden data-photos>${icons.camera} Foto maken of kiezen</label>
        <div class="previews" data-previews></div>
        <p class="hint">Maak een foto van de hele plant, en eventueel een close-up van gele bladeren, vlekken of beestjes (max. 3).</p>
      </div>
      ${!plantId && plants.length ? `<label>Welke plant?${select('plant', [['', 'Een nieuwe plant'], ...plants.map((p) => [p.id, `${p.data.name}${p.data.room ? ` (${p.data.room})` : ''}`])], '')}</label>` : ''}
      <label>Naam <span class="hint">(optioneel)</span><input name="naam" value="${esc(d.name)}" placeholder="bijv. Monstera of ‘de grote bij de bank’"></label>
      <label>Waar staat hij?<input name="kamer" value="${esc(d.room)}" list="plant-rooms" placeholder="bijv. Woonkamer, Slaapkamer"></label>
      <datalist id="plant-rooms">${rooms().map((r) => `<option value="${esc(r)}">`).join('')}</datalist>
      <label>Hoeveel licht?${select('licht', P.LIGHT, d.light || '')}</label>
      <label>Raam op het${select('raam', opt(P.WINDOW), d.window || '')}</label>
      <label>Afstand tot het raam${select('afstand', opt(P.DISTANCE), d.distance || '')}</label>
      <label>Hoe vaak krijgt hij nu water? <span class="hint">(optioneel)</span><input name="water" placeholder="bijv. 1× per week een glas"></label>
      <label>Wat valt je op? <span class="hint">(optioneel)</span><textarea name="opmerking" rows="3" placeholder="bijv. gele bladeren onderaan, witte pluisjes, slappe stengels…"></textarea></label>
      <p class="hint error" data-scanerror hidden></p>`,
    onSave: (v, form) => {
      const err = form.querySelector('[data-scanerror]');
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      if (!photos.length) { fail('Voeg eerst een foto toe.'); return false; }
      if (!store.cloud) { fail('De plantenscan werkt alleen als de app aan Supabase gekoppeld is.'); return false; }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'Bezig…';
      err.hidden = true;
      form.classList.add('busy');
      const status = document.createElement('p');
      status.className = 'scanning';
      status.innerHTML = '<span class="spinner"></span> De plantendokter kijkt… dit duurt 10 tot 30 seconden.';
      form.querySelector('.fields').prepend(status);
      (async () => {
        try {
          const chosen = v.plant ? store.get(v.plant) : target;
          const images = await Promise.all(photos.map((f) => P.shrinkImage(f)));
          const report = await P.scan(store, {
            images, naam: v.naam, kamer: v.kamer, licht: v.licht, raam: v.raam, afstand: v.afstand,
            water: v.water, opmerking: v.opmerking, vorige: P.previousSummary(chosen),
          });
          const thumb = await P.thumbnail(images[0]);
          dlg.close(); dlg.remove();
          resultSheet({ report, thumb, values: v, plantId: chosen?.id || null });
        } catch (ex) {
          status.remove();
          form.classList.remove('busy');
          btn.disabled = false; btn.textContent = 'Scan';
          fail(ex.message || String(ex));
        }
      })();
      return false;
    },
  });
  const input = $('[data-photos]', dlg);
  const previews = $('[data-previews]', dlg);
  const draw = () => {
    previews.innerHTML = photos.map((f, i) => `<span class="preview"><img src="${URL.createObjectURL(f)}" alt=""><button type="button" data-rm="${i}" aria-label="Verwijder foto">${icons.x}</button></span>`).join('');
  };
  input.onchange = () => {
    for (const f of input.files) if (photos.length < 3) photos.push(f);
    if (input.files.length + photos.length > 3 && photos.length === 3) toast('Maximaal 3 foto’s');
    input.value = '';
    draw();
  };
  previews.onclick = (e) => {
    const rm = e.target.closest('[data-rm]');
    if (rm) { photos.splice(+rm.dataset.rm, 1); draw(); }
  };
  const pick = $('select[name=plant]', dlg);
  if (pick) pick.onchange = () => {
    target = pick.value ? store.get(pick.value) : null;
    const t = target?.data || {};
    const f = $('form', dlg);
    f.naam.value = t.name || ''; f.kamer.value = t.room || ''; f.licht.value = t.light || '';
    f.raam.value = t.window || ''; f.afstand.value = t.distance || '';
  };
}

function resultSheet({ report, thumb, values: v, plantId }) {
  const cur = plantId ? store.get(plantId) : null;
  const ok = report.is_plant !== false;
  const dlg = sheet({
    title: ok ? (report.soort?.naam || 'Resultaat') : 'Geen plant gevonden',
    saveLabel: ok ? (cur ? 'Bewaar scan' : 'Bewaar plant') : 'Opnieuw',
    body: `<img class="pphoto" src="${esc(thumb)}" alt="">${reportHtml(report)}
      ${ok ? `<div class="psave">
        <label>Naam<input name="name" value="${esc(v.naam || cur?.data.name || report.soort?.naam || '')}" required></label>
        <label>Laatst water gegeven<input type="date" name="lastWatered" value="${esc(cur?.data.lastWatered || D.today())}" max="${D.today()}"></label>
        ${cur ? '' : '<p class="hint">De app herinnert jullie aan water geven op basis van dit advies. Dat kun je later aanpassen.</p>'}
      </div>` : ''}`,
    onSave: (f) => {
      if (!ok) { setTimeout(() => scanSheet(plantId), 50); return; }
      const scanEntry = { at: new Date().toISOString(), by: device.me || '', thumb, note: v.opmerking || '', report };
      const prev = cur?.data || {};
      const data = {
        ...prev,
        name: f.name.trim() || report.soort?.naam || 'Plant',
        species: report.soort?.naam || '', latin: report.soort?.latijn || '',
        room: v.kamer.trim(), light: v.licht, window: v.raam, distance: v.afstand,
        photo: thumb, status: report.gezondheid?.status || '',
        waterSummer: report.verzorging?.water_dagen_zomer || prev.waterSummer || 0,
        waterWinter: report.verzorging?.water_dagen_winter || prev.waterWinter || 0,
        lastWatered: f.lastWatered || prev.lastWatered || '',
        recheck: report.opnieuw_kijken_dagen ? D.addDays(D.today(), Math.max(3, Math.min(180, report.opnieuw_kijken_dagen))) : '',
        // Bewaar de laatste 4 scans (met kleine foto) voor de geschiedenis.
        scans: [scanEntry, ...(prev.scans || [])].slice(0, 4),
        created: prev.created || new Date().toISOString(),
      };
      if (cur) store.put('plant', data, cur.id); else store.put('plant', data);
      toast(cur ? 'Scan bewaard' : `${data.name} toegevoegd aan jullie planten`);
      if (current !== 'planten') go('planten');
    },
  });
  // Begin bovenaan het rapport, niet bij het naamveld.
  dlg.querySelector('.fields input')?.blur();
  dlg.scrollTop = 0;
}

// ---------- Plant bekijken en bewerken ----------

function plantSheet(id) {
  const p = store.get(id);
  if (!p) return;
  const d = p.data;
  const [last, ...older] = d.scans || [];
  const every = P.waterEvery(p);
  const next = P.nextWater(p);
  const dlg = sheet({
    title: d.name,
    saveLabel: 'Klaar',
    body: `
      ${d.photo ? `<img class="pphoto" src="${esc(d.photo)}" alt="">` : ''}
      <div class="pmeta">
        ${d.room ? `<p>📍 ${esc(d.room)}${d.light ? ` · ${esc(lightLabel(d.light).toLowerCase())}` : ''}${d.window ? ` · raam op het ${esc(d.window)}` : ''}</p>` : ''}
        ${every ? `<p>💧 Om de ${every} dagen water${d.waterCustom ? ' (eigen schema)' : ` (${D.today().slice(5, 7) >= '04' && D.today().slice(5, 7) <= '09' ? 'zomer' : 'winter'}schema)`}.
          ${d.lastWatered ? `Laatst: ${esc(D.dayLabel(d.lastWatered).toLowerCase())}${d.lastWateredBy ? ` door ${esc(d.lastWateredBy)}` : ''}.` : ''}
          ${next ? `<b>Volgende keer: ${esc(D.dayLabel(next).toLowerCase())}.</b>` : ''}</p>` : ''}
        ${d.recheck ? `<p>🔍 Nieuwe scan ${d.recheck <= D.today() ? '<b>aangeraden</b>' : `rond ${esc(D.dayLabel(d.recheck, false).toLowerCase())}`}</p>` : ''}
      </div>
      <div class="buttons">
        <button type="button" class="pill" data-p-water>${icons.drop} Water gegeven</button>
        <button type="button" class="pill" data-p-scan>${icons.camera} Opnieuw scannen</button>
        <button type="button" class="pill ghost-neutral" data-p-edit>Bewerk</button>
      </div>
      ${last ? `<h4 class="psection">Laatste scan · ${esc(D.dayLabel(last.at.slice(0, 10)).toLowerCase())}${last.by ? ` door ${esc(last.by)}` : ''}</h4>
        ${last.note ? `<p class="hint">Jullie vraag: ${esc(last.note)}</p>` : ''}${reportHtml(last.report)}` : '<p class="hint">Nog niet gescand.</p>'}
      ${older.length ? `<h4 class="psection">Eerdere scans</h4>${older.map((s) => `<details class="pold">
        <summary><img src="${esc(s.thumb)}" alt=""> ${esc(D.dayLabel(s.at.slice(0, 10)).toLowerCase())} ${statusTag(s.report?.gezondheid?.status)}</summary>
        ${reportHtml(s.report)}</details>`).join('')}` : ''}`,
    onSave: () => {},
    onDelete: () => {
      store.remove(id);
      toast(`${d.name} verwijderd`, () => store.put('plant', d, id));
    },
  });
  const close = () => { dlg.close(); dlg.remove(); };
  $('[data-p-water]', dlg).onclick = () => { close(); waterPlant(id); };
  $('[data-p-scan]', dlg).onclick = () => { close(); scanSheet(id); };
  $('[data-p-edit]', dlg).onclick = () => { close(); editPlant(id); };
}

function editPlant(id) {
  const p = store.get(id);
  const d = p.data;
  const opt = (arr) => arr.map((x) => [x, x || 'Weet ik niet']);
  sheet({
    title: 'Plant bewerken',
    body: `<label>Naam<input name="name" value="${esc(d.name)}" required></label>
      <label>Waar staat hij?<input name="room" value="${esc(d.room)}" list="plant-rooms"></label>
      <datalist id="plant-rooms">${rooms().map((r) => `<option value="${esc(r)}">`).join('')}</datalist>
      <label>Hoeveel licht?${select('light', P.LIGHT, d.light || '')}</label>
      <label>Raam op het${select('window', opt(P.WINDOW), d.window || '')}</label>
      <label>Afstand tot het raam${select('distance', opt(P.DISTANCE), d.distance || '')}</label>
      <label>Om de hoeveel dagen water?<input type="number" name="waterCustom" min="1" max="90" inputmode="numeric" value="${esc(d.waterCustom || '')}" placeholder="Advies: ${esc(d.waterSummer || '?')} (zomer) / ${esc(d.waterWinter || '?')} (winter)"></label>
      <p class="hint">Laat leeg om het advies van de scan te volgen (in de winter vaak minder water).</p>
      <label>Laatst water gegeven<input type="date" name="lastWatered" value="${esc(d.lastWatered)}" max="${D.today()}"></label>`,
    onSave: (v) => store.update(id, {
      name: v.name.trim() || d.name, room: v.room.trim(), light: v.light, window: v.window, distance: v.distance,
      waterCustom: v.waterCustom ? Math.max(1, +v.waterCustom) : '', lastWatered: v.lastWatered,
    }),
  });
}

const PlantView = {
  title: 'Planten', icon: icons.leaf,
  mount(el) {
    el.innerHTML = `<div class="toolbar"><button class="pill" data-scan>${icons.camera} Plant scannen</button></div><div data-region></div>`;
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-scan]')) return scanSheet(null);
      const w = e.target.closest('[data-water]');
      if (w) { w.closest('.row').classList.add('done'); return setTimeout(() => waterPlant(w.dataset.water), 250); }
      const r = e.target.closest('[data-plant]');
      if (r) plantSheet(r.dataset.plant);
    });
  },
  update(el) {
    const all = plantList();
    if (!all.length) {
      $('[data-region]', el).innerHTML = `<div class="empty pempty">${icons.leaf}
        <p><b>Nog geen planten</b></p>
        <p>Maak een foto van een kamerplant. De app herkent de soort, kijkt of hij gezond is (gele bladeren, schimmel, beestjes), of de plek goed is, en houdt bij wanneer hij water nodig heeft.</p></div>`;
      return;
    }
    const thirsty = thirstyPlants();
    const byRoom = new Map();
    for (const p of all.filter((x) => !thirsty.includes(x))) {
      const k = p.data.room || 'Overig';
      if (!byRoom.has(k)) byRoom.set(k, []);
      byRoom.get(k).push(p);
    }
    const block = (title, list, cls = '') => `<section class="group ${cls}"><h3>${esc(title)} · ${list.length}</h3><ul class="list">${list.map(plantRow).join('')}</ul></section>`;
    $('[data-region]', el).innerHTML = (thirsty.length ? block('Water nodig', thirsty, 'water') : '')
      + [...byRoom].map(([room, list]) => block(room, list)).join('');
  },
};

// =====================================================================
// Meer / instellingen
// =====================================================================

function changePassword() {
  sheet({
    title: 'Wachtwoord wijzigen',
    saveLabel: 'Wijzig',
    body: `<label>Nieuw wachtwoord<input type="password" name="pw" minlength="8" required autocomplete="new-password"></label>
      <label>Herhaal nieuw wachtwoord<input type="password" name="pw2" minlength="8" required autocomplete="new-password"></label>
      <p class="hint">Minimaal 8 tekens.</p>
      <p class="hint error" data-pwerror hidden></p>`,
    onSave: (v, form) => {
      const err = form.querySelector('[data-pwerror]');
      const fail = (m) => { err.textContent = m; err.hidden = false; };
      if (v.pw !== v.pw2) { fail('De wachtwoorden zijn niet gelijk.'); return false; }
      const btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      store.changePassword(v.pw)
        .then(() => { form.closest('dialog').close(); form.closest('dialog').remove(); toast('Wachtwoord gewijzigd'); })
        .catch((ex) => { btn.disabled = false; fail(/different|same/i.test(ex.message) ? 'Kies een ander wachtwoord dan het huidige.' : `Wijzigen mislukt: ${ex.message}`); });
      return false;
    },
  });
}

// ---------- Agenda's koppelen ----------

function calendarSheet(id) {
  const cal = id ? store.get(id) : null;
  const d = cal?.data || { who: device.me || '' };
  sheet({
    title: cal ? 'Agenda' : 'Agenda koppelen',
    saveLabel: cal ? 'Bewaar' : 'Koppel',
    body: `<label>Naam<input name="name" value="${esc(d.name)}" required placeholder="bijv. Werk, Privé, Sport"></label>
      <label>iCal-link<textarea name="url" rows="3" required placeholder="webcal://… of https://…ics">${esc(d.url)}</textarea></label>
      <label>Van wie is deze agenda?${whoSelect(d.who)}</label>
      ${calendarHelp()}
      <p class="hint">De afspraken worden alleen getoond (niet bewerkt) en elk half uur ververst. Jullie zien elkaars gekoppelde agenda’s.</p>`,
    onSave: (v) => {
      const url = v.url.trim();
      if (!/^(webcals?|https?):\/\/\S+$/i.test(url)) { toast('Dat lijkt geen geldige link'); return false; }
      const data = { ...d, name: v.name.trim(), url, who: v.who, owner: d.owner || store.user?.email || '' };
      const rec = cal ? store.put('calendar', data, id) : store.put('calendar', data);
      if (cal && cal.data.url !== url) ICS.forget(id);
      toast('Agenda ophalen…');
      ICS.refresh(store, rec, () => {
        const c = ICS.cached(rec.id);
        toast(c?.error ? `Ophalen mislukt: ${c.error}` : `“${data.name}” gekoppeld: ${c.events.length} afspraken gevonden`);
        render();
      }, true);
    },
    onDelete: cal ? () => { store.remove(id); ICS.forget(id); toast('Agenda ontkoppeld', () => store.put('calendar', cal.data, id)); } : null,
  });
}

function calendarHelp() {
  return `<details class="help"><summary>Waar vind ik de link?</summary>
    <p><b>iPhone / iCloud:</b> open de app Agenda → tik onderaan op <i>Agenda’s</i> → tik op ⓘ naast de agenda →
      zet <i>Openbare agenda</i> aan → <i>Deel link…</i> → <i>Kopieer</i>.</p>
    <p><b>Google Agenda:</b> op een computer: calendar.google.com → ⚙️ Instellingen → kies links je agenda →
      <i>Agenda integreren</i> → kopieer het <i>Geheime adres in iCal-indeling</i>.</p>
    <p><b>Outlook / Microsoft 365:</b> outlook.com → ⚙️ Instellingen → Agenda → <i>Gedeelde agenda’s</i> →
      <i>Een agenda publiceren</i> → kies agenda en “Kan alle details weergeven” → <i>Publiceren</i> → kopieer de ICS-link.</p>
    <p class="hint">Iedereen met zo’n link kan de agenda lezen; deel hem dus niet verder.</p>
  </details>`;
}

function calendarRow(cal) {
  const c = ICS.cached(cal.id);
  const status = !c ? 'Nog niet opgehaald' : c.error ? `⚠️ ${c.error}` : `${c.events.length} afspraken · bijgewerkt ${new Date(c.at).toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })}`;
  return `<li class="row"><button class="row-main" data-cal="${cal.id}">
    <span class="title">${esc(cal.data.name)}</span><span class="sub ${c?.error ? 'error' : ''}">${esc(status)}</span></button>${whoTag(cal.data.who)}</li>`;
}

function accountCard() {
  if (!store.cloud) {
    return `<section class="card"><h3>Mijn account</h3>
      <p class="hint">De app draait nu alleen op dit apparaat. Accounts en gekoppelde agenda’s werken als de app aan Supabase gekoppeld is.</p></section>`;
  }
  const me = store.user?.email || '';
  const cals = store.all('calendar').sort((a, b) => a.data.name.localeCompare(b.data.name, 'nl'));
  const mine = cals.filter((c) => !c.data.owner || c.data.owner === me);
  const others = cals.filter((c) => c.data.owner && c.data.owner !== me);
  return `<section class="card account">
    <h3>Mijn account</h3>
    <p class="hint">Ingelogd als <b>${esc(me)}</b></p>
    <label>Ik ben${select('me', [['', '— (gedeeld apparaat)'], ...people().map((x) => [x, x])], device.me)}</label>
    <h4>Mijn agenda’s</h4>
    ${mine.length ? `<ul class="list">${mine.map(calendarRow).join('')}</ul>` : '<p class="hint">Koppel je iPhone-, Google- of Outlook-agenda; je afspraken verschijnen dan in Thuis en op het muurscherm.</p>'}
    <div class="buttons"><button class="pill" data-add-cal>${icons.plus} Agenda koppelen</button>
      ${cals.length ? '<button class="pill ghost-neutral" data-refresh-cals>Nu verversen</button>' : ''}</div>
    ${others.length ? `<h4>Agenda’s van anderen</h4><ul class="list">${others.map(calendarRow).join('')}</ul>` : ''}
    <div class="buttons sep"><button class="pill" data-password>Wachtwoord wijzigen</button>
      <button class="pill ghost" data-logout>Uitloggen</button></div>
  </section>`;
}

const MoreView = {
  title: 'Meer', icon: icons.more,
  mount(el) {
    el.innerHTML = '<div data-region></div>';
    el.addEventListener('change', (e) => {
      const t = e.target;
      if (t.name === 'me') device.me = t.value;
      if (t.name === 'wall') device.wall = t.checked;
    });
    el.addEventListener('submit', (e) => {
      e.preventDefault();
      const f = e.target;
      const p = [f.p0.value.trim() || 'Isabel', f.p1.value.trim() || 'Ik'];
      const old = people();
      store.put('settings', { ...(store.get('settings')?.data || {}), people: p }, 'settings');
      // Namen in bestaande items meewijzigen.
      for (const r of [...store.all('event'), ...store.all('chore')]) {
        const i = old.indexOf(r.data.who);
        if (i >= 0 && old[i] !== p[i]) store.update(r.id, { who: p[i] });
      }
      if (old.includes(device.me)) device.me = p[old.indexOf(device.me)];
      toast('Namen bewaard');
    });
    el.addEventListener('click', async (e) => {
      if (e.target.closest('[data-wall]')) go('muur');
      if (e.target.closest('[data-logout]')) { await store.signOut(); boot(); }
      if (e.target.closest('[data-password]')) changePassword();
      if (e.target.closest('[data-update]')) {
        toast('Nieuwste versie ophalen…');
        try {
          const reg = await navigator.serviceWorker?.getRegistration();
          await reg?.update();
          for (const k of await caches.keys()) await caches.delete(k);
        } catch { /* geen service worker */ }
        location.reload();
      }
      if (e.target.closest('[data-add-cal]')) calendarSheet(null);
      const c = e.target.closest('[data-cal]');
      if (c) calendarSheet(c.dataset.cal);
      if (e.target.closest('[data-refresh-cals]')) {
        toast('Agenda’s verversen…');
        await Promise.all(store.all('calendar').map((cal) => ICS.refresh(store, cal, null, true)));
        render();
        toast('Agenda’s ververst');
      }
    });
  },
  update(el) {
    const p = people();
    const statusText = { lokaal: 'Alleen op dit apparaat (nog niet gekoppeld aan Supabase)', online: 'Gesynchroniseerd', offline: 'Offline — wijzigingen worden later verstuurd', verbinden: 'Verbinden…' }[store.status];
    $('[data-region]', el).innerHTML = `
      ${accountCard()}
      <section class="card">
        <h3>Wie wonen hier?</h3>
        <form class="stack">
          <label>Persoon 1<input name="p0" value="${esc(p[0])}"></label>
          <label>Persoon 2<input name="p1" value="${esc(p[1])}"></label>
          <button class="pill" type="submit">Bewaar namen</button>
        </form>
      </section>
      <section class="card">
        <h3>Dit apparaat</h3>
        ${store.cloud ? '' : `<label>Wie gebruikt dit apparaat?${select('me', [['', '— (gedeeld apparaat)'], ...p.map((x) => [x, x])], device.me)}</label>`}
        <label class="switch"><input type="checkbox" name="wall" ${device.wall ? 'checked' : ''}> Altijd openen als muurscherm</label>
        <button class="pill" data-wall>Open muurscherm</button>
      </section>
      <section class="card">
        <h3>Synchronisatie</h3>
        <p><span class="dot ${store.status}"></span> ${esc(statusText)}</p>
      </section>
      <section class="card">
        <h3>Over Thuis</h3>
        <p>Versie <b>${esc(VERSION)}</b>${BUILD !== 'dev' ? ` <span class="hint">· build ${esc(BUILD)}</span>` : ' <span class="hint">· ontwikkelversie</span>'}</p>
        ${BUILD_DATE ? `<p class="hint">Gepubliceerd op ${esc(new Date(BUILD_DATE).toLocaleString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</p>` : ''}
        <button class="pill ghost-neutral" data-update>Nieuwste versie laden</button>
      </section>
      <section class="card">
        <h3>Op je beginscherm zetten</h3>
        <p class="hint">Open deze pagina in Safari, tik op de deelknop <b>⬆︎</b> en kies <b>“Zet op beginscherm”</b>.
        Op de iPad aan de muur: zet “Altijd openen als muurscherm” aan, en zet bij Instellingen → Beeldscherm en helderheid
        → Automatisch vergrendelen op “Nooit”.</p>
      </section>`;
  },
};

// =====================================================================
// Muurscherm (iPad)
// =====================================================================

let wakeLock;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch { /* niet ondersteund */ }
}

const WallView = {
  mount(el) {
    el.innerHTML = `
      <header class="wall-head">
        <div><div class="clock" data-clock></div><div class="date" data-date></div><div class="wall-food" data-food></div></div>
        <div class="wall-actions"><span class="dot" data-status></span><button class="link" data-exit>${icons.exit} App</button></div>
      </header>
      <div class="wall-grid">
        <section class="panel"><div class="panel-head"><h2>${icons.cal} Agenda</h2><button class="round small" data-new-event>${icons.plus}</button></div><div data-agenda></div></section>
        <section class="panel"><div class="panel-head"><h2>${icons.check} Taken</h2><button class="round small" data-new-chore>${icons.plus}</button></div><div data-chores></div></section>
        <section class="panel"><div class="panel-head"><h2>${icons.cart} Boodschappen</h2></div>${shopForm()}<div data-shop></div></section>
      </div>`;
    bindShop(el);
    bindChores(el);
    el.addEventListener('click', (e) => {
      if (e.target.closest('[data-exit]')) { device.wall = false; go('boodschappen'); }
      const w = e.target.closest('[data-water]');
      if (w) { w.closest('.row').classList.add('done'); setTimeout(() => waterPlant(w.dataset.water), 250); return; }
      const pl = e.target.closest('[data-plant]');
      if (pl) plantSheet(pl.dataset.plant);
      if (e.target.closest('[data-new-event]')) editEvent(null);
      const r = e.target.closest('[data-event]');
      if (r) editEvent(r.dataset.event);
      const rc = e.target.closest('[data-recipe]');
      if (rc) recipeSheet(rc.dataset.recipe, +rc.dataset.persons || 2);
    });
    keepAwake();
  },
  update(el) {
    const now = new Date();
    $('[data-clock]', el).textContent = now.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' });
    $('[data-date]', el).textContent = D.longDate(D.today());
    $('[data-status]', el).className = `dot ${store.status}`;
    const food = todaysMeals();
    $('[data-food]', el).innerHTML = food.length ? `🍽️ ${food.map((f) => `<button class="link-plain" data-recipe="${esc(f.id)}" data-persons="${f.persons}">${food.length > 1 ? `${MEALS[f.meal]}: ` : 'Vandaag: '}${esc(f.name)}</button>`).join(' · ')}` : '';
    const from = D.today(); const to = D.addDays(from, 6);
    $('[data-agenda]', el).innerHTML = agendaHtml(agendaDays(from, to), { long: false, emptyDays: true, from, to });
    const g = choreGroups();
    const tomorrow = g.week.filter((c) => c.data.due === D.addDays(D.today(), 1));
    const sect = (t, l, cls = '') => (l.length ? `<section class="group ${cls}"><h3>${t}</h3><ul class="list">${l.map(choreRow).join('')}</ul></section>` : '');
    const thirsty = thirstyPlants();
    $('[data-chores]', el).innerHTML = (sect('Te laat', g.late, 'late') + sect('Vandaag', g.today)
      + (thirsty.length ? `<section class="group water"><h3>🪴 Planten water geven</h3><ul class="list">${thirsty.map(plantRow).join('')}</ul></section>` : '')
      + sect('Morgen', tomorrow))
      || '<p class="empty">Niets te doen vandaag. ✨</p>';
    const { todo, done } = shopItems();
    $('#shop-history', el).innerHTML = suggestions().map((s) => `<option value="${esc(s.name)}">`).join('');
    $('[data-shop]', el).innerHTML = (todo.length ? groupedShopHtml(todo) : '<p class="empty">Niets nodig.</p>')
      + (done.length ? `<div class="section-head"><h3>In het mandje · ${done.length}</h3><button class="link" data-clear>Wis</button></div>` : '');
  },
};

// =====================================================================
// Navigatie
// =====================================================================

const views = { boodschappen: ShopView, menu: MenuView, agenda: AgendaView, taken: ChoreView, planten: PlantView, meer: MoreView, muur: WallView };
let current;
let viewEl;

function go(name) {
  if (!views[name]) name = 'boodschappen';
  if (location.hash !== `#${name}`) history.replaceState(null, '', `#${name}`);
  current = name;
  const wall = name === 'muur';
  document.body.classList.toggle('wall', wall);
  if (wall && !document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {});
  app.innerHTML = wall ? '<main class="view wallview"></main>' : `
    <header class="top"><h1>${esc(views[name].title)}</h1><span class="dot" data-status title="Synchronisatie"></span></header>
    <main class="view"></main>
    <nav class="tabs">${['boodschappen', 'menu', 'agenda', 'taken', 'planten', 'meer'].map((k) => `
      <button class="${k === name ? 'on' : ''}" data-go="${k}">${views[k].icon}<span>${esc(views[k].tab || views[k].title)}</span>${k === 'boodschappen' || k === 'taken' || k === 'planten' ? `<b class="badge" data-badge="${k}"></b>` : ''}</button>`).join('')}
    </nav>`;
  viewEl = $('.view', app);
  views[name].mount(viewEl);
  render();
  window.scrollTo(0, 0);
}

function render() {
  if (!current || !viewEl) return;
  views[current].update(viewEl);
  const st = $('.top [data-status]', app);
  if (st) st.className = `dot ${store.status}`;
  const shopN = shopItems().todo.length;
  const g = choreGroups();
  const choreN = g.late.length + g.today.length;
  const set = (k, n) => { const b = $(`[data-badge=${k}]`, app); if (b) { b.textContent = n || ''; b.hidden = !n; } };
  set('boodschappen', shopN);
  set('taken', choreN);
  set('planten', thirstyPlants().length);
}

app.addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]');
  if (b) go(b.dataset.go);
});
window.addEventListener('hashchange', () => { const n = location.hash.slice(1); if (n !== current) go(n); });

// Klok en dagwissel
setInterval(() => { if (!$('dialog[open]')) render(); }, 30 * 1000);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') { render(); if (current === 'muur') keepAwake(); }
});

let pending;
store.onChange(() => {
  cancelAnimationFrame(pending);
  pending = requestAnimationFrame(render);
});
document.addEventListener('close', () => render(), true);

// =====================================================================
// Inloggen en opstarten
// =====================================================================

function loginScreen() {
  document.body.classList.remove('wall');
  current = null;
  app.innerHTML = `<div class="login">
    <div class="logo">${icons.check}</div>
    <h1>Thuis</h1>
    <p>Log in om de lijstjes te delen.</p>
    <form class="stack">
      <input type="email" name="email" placeholder="E-mailadres" autocomplete="username" required>
      <input type="password" name="password" placeholder="Wachtwoord" autocomplete="current-password" required>
      <button class="pill big" type="submit">Inloggen</button>
      <p class="error" hidden></p>
    </form>
  </div>`;
  $('form', app).onsubmit = async (e) => {
    e.preventDefault();
    const f = e.target;
    const err = $('.error', f);
    err.hidden = true;
    f.querySelector('button').disabled = true;
    try {
      await store.signIn(f.email.value.trim(), f.password.value);
      boot();
    } catch (ex) {
      err.textContent = /invalid/i.test(ex.message) ? 'E-mailadres of wachtwoord klopt niet.' : `Inloggen mislukt: ${ex.message}`;
      err.hidden = false;
      f.querySelector('button').disabled = false;
    }
  };
}

async function boot() {
  if (store.cloud) {
    const user = await store.session();
    if (!user) return loginScreen();
    store.start();
  }
  const fromHash = location.hash.slice(1);
  go(views[fromHash] ? fromHash : device.wall ? 'muur' : 'boodschappen');
}

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}

boot();

export { uid };
