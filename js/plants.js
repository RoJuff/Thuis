// Planten: foto's verkleinen, de plantenscan aanroepen en het waterschema berekenen.
import * as D from './dates.js';

// Verklein een foto (iPhone-foto's zijn vaak 3-5 MB) tot een JPEG als data-URL.
export async function shrinkImage(file, maxSide = 1280, quality = 0.82) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Deze foto kan niet worden gelezen'));
      i.src = url;
    });
    const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.round(img.naturalWidth * scale);
    const h = Math.round(img.naturalHeight * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    canvas.getContext('2d').drawImage(img, 0, 0, w, h);
    return canvas.toDataURL('image/jpeg', quality);
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Kleine vierkante versie voor in de lijst (ongeveer 10-20 kB).
export async function thumbnail(dataUrl, side = 240) {
  const img = await new Promise((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = reject;
    i.src = dataUrl;
  });
  const s = Math.min(img.naturalWidth, img.naturalHeight);
  const canvas = document.createElement('canvas');
  canvas.width = side; canvas.height = side;
  canvas.getContext('2d').drawImage(img, (img.naturalWidth - s) / 2, (img.naturalHeight - s) / 2, s, s, 0, 0, side, side);
  return canvas.toDataURL('image/jpeg', 0.72);
}

export async function scan(store, payload) {
  if (!store.cloud) throw new Error('De plantenscan werkt alleen als de app aan Supabase gekoppeld is.');
  const { data } = await store.sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${store.config.SUPABASE_URL}/functions/v1/plant-scan`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: store.config.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${data.session?.access_token}`,
      },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error('Geen verbinding. Probeer het opnieuw als je online bent.');
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* geen JSON */ }
  if (res.status === 404) throw new Error('De plantenscan staat nog niet online (functie plant-scan ontbreekt in Supabase).');
  if (!res.ok) throw new Error(json?.error || `Scan mislukt (${res.status})`);
  return json.report;
}

// ---------- Water geven ----------

const isSummer = (iso = D.today()) => { const m = +iso.slice(5, 7); return m >= 4 && m <= 9; };

export function waterEvery(p) {
  const d = p.data;
  if (d.waterCustom) return +d.waterCustom;
  const n = isSummer() ? d.waterSummer : d.waterWinter;
  return n > 0 ? n : 0;
}

export function nextWater(p) {
  const every = waterEvery(p);
  if (!every) return null;
  return D.addDays(p.data.lastWatered || D.today(), p.data.lastWatered ? every : 0);
}

// Hoeveel dagen tot de volgende keer water (negatief = te laat), of null.
export function waterDue(p) {
  const n = nextWater(p);
  return n ? D.diffDays(D.today(), n) : null;
}

export function waterLabel(p) {
  const n = waterDue(p);
  if (n === null) return '';
  if (n < 0) return `${-n} ${-n === 1 ? 'dag' : 'dagen'} te laat water`;
  if (n === 0) return 'Vandaag water';
  if (n === 1) return 'Morgen water';
  return `Water over ${n} dagen`;
}

export const STATUS = {
  gezond: { label: 'Gezond', cls: 'ok', icon: '🌿' },
  aandacht: { label: 'Let op', cls: 'warn', icon: '⚠️' },
  probleem: { label: 'Probleem', cls: 'bad', icon: '🚨' },
};

export const LIGHT = [
  ['', 'Weet ik niet'],
  ['zon', 'Veel directe zon'],
  ['licht', 'Licht, weinig directe zon'],
  ['half', 'Halfschaduw'],
  ['donker', 'Weinig licht'],
];
export const WINDOW = ['', 'noorden', 'oosten', 'zuiden', 'westen', 'geen raam in de buurt'];
export const DISTANCE = ['', 'direct voor het raam', 'binnen 1 meter', '1 tot 3 meter', 'meer dan 3 meter'];

// Korte tekst over de vorige scan, zodat de plantendokter kan vergelijken.
export function previousSummary(p) {
  const last = p?.data.scans?.[0];
  if (!last) return '';
  const probs = (last.report?.problemen || []).map((x) => x.titel).join(', ');
  return `${D.dayLabel(last.at.slice(0, 10)).toLowerCase()}: ${last.report?.gezondheid?.samenvatting || ''}${probs ? ` Problemen toen: ${probs}.` : ''}`;
}

// ---------- Soort herkennen met Pl@ntNet (gratis) ----------

export const ORGANS = [
  ['auto', 'Automatisch'], ['leaf', 'Blad'], ['flower', 'Bloem'], ['fruit', 'Vrucht'], ['bark', 'Stam / schors'], ['habit', 'Hele plant'],
];

export async function identify(store, { images, organ = 'auto' }) {
  if (!store.cloud) throw new Error('Planten herkennen werkt alleen als de app aan Supabase gekoppeld is.');
  const { data } = await store.sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${store.config.SUPABASE_URL}/functions/v1/plant-id`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: store.config.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${data.session?.access_token}`,
      },
      body: JSON.stringify({ images, organs: images.map(() => organ) }),
    });
  } catch {
    throw new Error('Geen verbinding. Probeer het opnieuw als je online bent.');
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* geen JSON */ }
  if (res.status === 404) throw new Error('Plantherkenning staat nog niet online (functie plant-id ontbreekt in Supabase).');
  if (!res.ok) {
    const e = new Error(json?.error || `Herkennen mislukt (${res.status})`);
    e.code = json?.code;
    throw e;
  }
  return json; // { results: [{ score, latin, family, names, images, gbif }], remaining }
}

export const plantName = (r) => (r?.names?.[0] ? r.names[0][0].toUpperCase() + r.names[0].slice(1) : r?.latin || 'Onbekende plant');
