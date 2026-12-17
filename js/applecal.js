// Afspraken uit Thuis doorzetten naar een iCloud-agenda (via de Supabase-functie apple-cal).
// Welke agenda, staat gedeeld in de instellingen (settings.appleCal = { url, name }).
// Lukt het niet (offline, fout), dan blijft de opdracht in een wachtrij op dit apparaat.

const QUEUE = 'thuis.applequeue.v1';
const STATUS = 'thuis.applestatus.v1';

const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* vol */ } };

export const target = (store) => store.get('settings')?.data?.appleCal || null;
export const status = (id) => load(STATUS, {})[id] || null;
const setStatus = (id, s) => { const all = load(STATUS, {}); if (s) all[id] = s; else delete all[id]; save(STATUS, all); };

export async function call(store, payload) {
  if (!store.cloud || !store.user) throw new Error('Alleen beschikbaar als je bent ingelogd.');
  const { data } = await store.sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${store.config.SUPABASE_URL}/functions/v1/apple-cal`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: store.config.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${data.session?.access_token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw Object.assign(new Error('Geen verbinding'), { offline: true });
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* geen JSON */ }
  if (res.status === 404) throw new Error('De koppeling met Apple Agenda staat nog niet online (functie apple-cal ontbreekt).');
  if (!res.ok) throw Object.assign(new Error(json?.error || `Fout ${res.status}`), { code: json?.code });
  return json;
}

const payloadFor = (rec) => ({ id: rec.id, ...rec.data });

let flushing = false;
async function run(store, job) {
  const t = target(store);
  if (!t) return true;
  if (job.op === 'put') {
    const rec = store.get(job.id);
    if (!rec) return true; // intussen verwijderd
    await call(store, { action: 'put', calendarUrl: t.url, event: payloadFor(rec) });
    setStatus(job.id, { ok: true, at: Date.now() });
  } else {
    await call(store, { action: 'delete', calendarUrl: t.url, id: job.id });
    setStatus(job.id, null);
  }
  return true;
}

// Zet een opdracht in de wachtrij en probeer hem meteen.
export function enqueue(store, op, id, onDone) {
  if (!target(store)) return;
  const q = load(QUEUE, []).filter((j) => j.id !== id);
  q.push({ op, id });
  save(QUEUE, q);
  flush(store, onDone);
}

export async function flush(store, onDone) {
  if (flushing || !target(store) || !store.user) return;
  flushing = true;
  let lastError = null;
  try {
    let q = load(QUEUE, []);
    while (q.length) {
      const job = q[0];
      try {
        await run(store, job);
      } catch (e) {
        if (e.offline) break; // later opnieuw
        lastError = e;
        if (job.op === 'put') setStatus(job.id, { ok: false, error: e.message, at: Date.now() });
        if (e.code === 'no_credentials' || e.code === 'auth') break; // eerst instellen
      }
      q = load(QUEUE, []).filter((j) => !(j.id === job.id && j.op === job.op));
      save(QUEUE, q);
    }
  } finally {
    flushing = false;
  }
  onDone?.(lastError);
}

export const pending = () => load(QUEUE, []).length;
