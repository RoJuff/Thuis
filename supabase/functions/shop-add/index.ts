// Zet iets op de boodschappenlijst of de takenlijst vanuit de Opdrachten-app (widget op het beginscherm, Siri, actieknop).
// De opdracht stuurt een persoonlijke code mee die je in de app maakt (Meer → Snel toevoegen).
// In de database staat alleen een hash van die code; intrekken kan in de app.
//
// Aanroep: POST met JSON { "token": "thuis_…", "tekst": "melk, brood en 2 uien", "lijst": "boodschappen" | "taken" }
// Zonder "lijst" gaat het naar de boodschappen. Een taak komt als eenmalige taak voor vandaag op de lijst.
// Antwoord: platte tekst, bedoeld voor een melding ("Melk en brood staan op de lijst").

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-thuis-token',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_ITEMS = 20;
const MAX_LEN = 80;

function reply(status: number, text: string) {
  return new Response(text, { status, headers: { ...cors, 'Content-Type': 'text/plain; charset=utf-8' } });
}

const URL_ = Deno.env.get('SUPABASE_URL') ?? '';
// Nieuwe projecten hebben geheime sleutels (sb_secret_…) in SUPABASE_SECRET_KEYS (JSON);
// de oude service_role-sleutel werkt niet meer als de legacy-sleutels uit staan.
function secretKey() {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    const k = keys.default ?? Object.values(keys)[0];
    if (k) return String(k);
  } catch { /* geen nieuwe sleutels */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}
const KEY = secretKey();

function headers(extra: Record<string, string> = {}) {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json', ...extra };
  // Oude service_role-sleutels zijn JWT's en moeten ook als Bearer mee; nieuwe sb_secret-sleutels niet.
  if (KEY.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function sha256(s: string) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Ingesproken tekst eindigt vaak met een punt en gebruikt "en" tussen artikelen.
const clean = (s: string) => s.replace(/^\s*[-•*]\s*/, '').replace(/\s+/g, ' ').replace(/[.!?]+$/, '').trim();

function splitItems(text: string) {
  return text
    .split(/[\n,;]+|\s+en\s+/i)
    .map((s) => clean(s).slice(0, MAX_LEN))
    .filter(Boolean)
    .slice(0, MAX_ITEMS);
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function joinNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} en ${names[names.length - 1]}`;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, 'Alleen POST');
  if (!URL_ || !KEY) return reply(500, 'Functie is niet goed ingesteld');

  let token = req.headers.get('x-thuis-token') ?? '';
  let text = '';
  let list = 'boodschappen';
  const raw = await req.text();
  try {
    // Veldnamen hoofdletterongevoelig: "Lijst" en "lijst" werken allebei.
    const body = Object.fromEntries(Object.entries(JSON.parse(raw)).map(([k, v]) => [k.toLowerCase().trim(), v]));
    token = String(body.token ?? token);
    text = String(body.tekst ?? body.text ?? '');
    list = String(body.lijst ?? body.list ?? list).toLowerCase().trim();
  } catch {
    text = raw;
  }
  // De lijst mag ook in het adres staan: …/shop-add?lijst=taken
  const q = new URL(req.url).searchParams.get('lijst');
  if (q) list = q.toLowerCase().trim();
  token = token.trim();
  if (!token) return reply(401, 'Code ontbreekt in de opdracht');

  // Code controleren tegen de hashes in de instellingen.
  const sres = await fetch(`${URL_}/rest/v1/records?id=eq.settings&select=data`, { headers: headers() });
  if (!sres.ok) {
    console.error('settings ophalen mislukt', sres.status, await sres.text());
    return reply(502, `Kon de lijst niet bereiken (fout ${sres.status})`);
  }
  const settings = (await sres.json())[0]?.data ?? {};
  const hash = await sha256(token);
  const code = (settings.quickAdd ?? []).find((c: { hash: string }) => c.hash === hash);
  if (!code) return reply(401, 'Deze code werkt niet (meer). Maak een nieuwe in Thuis → Meer.');

  if (list.startsWith('ta')) return addChores(text, code.name ?? '', settings.people?.length === 2 ? settings.people : ['Isabel', 'Ik']);

  const items = splitItems(text);
  if (!items.length) return reply(400, 'Er stond niets in');

  // Wat al open op de lijst staat niet dubbel zetten.
  const ores = await fetch(`${URL_}/rest/v1/records?kind=eq.shop&select=data`, { headers: headers() });
  const open = new Set<string>();
  if (ores.ok) {
    for (const r of await ores.json()) if (!r.data?.done) open.add(String(r.data?.name ?? '').toLowerCase());
  }

  const now = new Date().toISOString();
  const added: string[] = [];
  const already: string[] = [];
  const rows = [];
  for (const it of items) {
    const name = cap(it);
    if (open.has(name.toLowerCase())) { already.push(name); continue; }
    open.add(name.toLowerCase());
    added.push(name);
    rows.push({
      id: crypto.randomUUID(),
      kind: 'shop',
      // Categorie en hoeveelheid ("2 uien") bepaalt de app zelf bij het tonen.
      data: { name, qty: null, unit: '', cat: '', note: '', done: false, created: now, by: code.name ?? '' },
      updated_at: now,
    });
  }
  if (rows.length) {
    const ires = await fetch(`${URL_}/rest/v1/records`, {
      method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(rows),
    });
    if (!ires.ok) {
      console.error('opslaan mislukt', ires.status, await ires.text());
      return reply(502, `Opslaan mislukt (fout ${ires.status}), probeer het nog eens`);
    }
  }

  const parts = [];
  if (added.length) parts.push(`${joinNames(added)} ${added.length === 1 ? 'staat' : 'staan'} op de lijst`);
  if (already.length) parts.push(`${joinNames(already)} ${already.length === 1 ? 'stond' : 'stonden'} er al op`);
  return reply(200, `${parts.join('; ')}.`);
});

// Voor wie is de taak? Herkent "… voor Isabel", "voor Isabel …", "Isabel: …", "… samen" / "voor ons".
function whoFrom(title: string, people: string[], me: string) {
  const mine = title.match(/^(.+?)\s*,?\s+voor\s+(?:mij|mezelf|me)\s*$/i) ?? title.match(/^\s*voor\s+(?:mij|mezelf|me)\s*[:,-]?\s+(.+)$/i);
  if (mine && me) return { who: me, title: mine[1].trim() };
  const names = [...people.filter(Boolean), 'Samen'];
  const esc = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const n of names) {
    const e = esc(n);
    const pats = [
      new RegExp(`^\\s*${e}\\s*[:,-]\\s*(.+)$`, 'i'),
      new RegExp(`^\\s*voor\\s+${e}\\s*[:,-]?\\s+(.+)$`, 'i'),
      new RegExp(`^(.+?)\\s*,?\\s+voor\\s+${e}\\s*$`, 'i'),
    ];
    for (const re of pats) {
      const m = title.match(re);
      if (m) return { who: n, title: m[1].trim() };
    }
  }
  const s = title.match(/^(.+?)\s*,?\s+(?:voor\s+ons|voor\s+allebei|samen)\s*$/i);
  if (s) return { who: 'Samen', title: s[1].trim() };
  return { who: '', title };
}

// Taken: elke regel is één taak (komma's horen vaak bij de zin zelf), eenmalig, voor vandaag.
async function addChores(text: string, by: string, people: string[]) {
  const items = text.split(/\n+/).map((s) => whoFrom(clean(s), people, by)).map((x) => ({ ...x, title: cap(x.title).slice(0, 120) }))
    .filter((x) => x.title).slice(0, MAX_ITEMS);
  if (!items.length) return reply(400, 'Er stond niets in');
  const now = new Date().toISOString();
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Amsterdam' }).format(new Date());
  const rows = items.map(({ title, who }) => ({
    id: crypto.randomUUID(),
    kind: 'chore',
    data: { title, who, every: 'once', due: today, created: now, by },
    updated_at: now,
  }));
  const res = await fetch(`${URL_}/rest/v1/records`, {
    method: 'POST', headers: headers({ Prefer: 'return=minimal' }), body: JSON.stringify(rows),
  });
  if (!res.ok) {
    console.error('taak opslaan mislukt', res.status, await res.text());
    return reply(502, `Opslaan mislukt (fout ${res.status}), probeer het nog eens`);
  }
  const who = items.length === 1 && items[0].who ? ` voor ${items[0].who}` : '';
  return reply(200, `${joinNames(items.map((x) => x.title))} ${items.length === 1 ? 'staat' : 'staan'} bij de taken${who}.`);
}
