// Hoeveelheden op de boodschappenlijst: "500 g kipfilet", "2 pakken melk", "3x appels".

// Eenheden in de keuzelijst (code, label enkelvoud, meervoud).
export const UNITS = [
  ['st', 'stuks', 'stuks'], ['g', 'gram', 'gram'], ['kg', 'kilo', 'kilo'], ['ml', 'ml', 'ml'], ['l', 'liter', 'liter'],
  ['pak', 'pak', 'pakken'], ['fles', 'fles', 'flessen'], ['blik', 'blik', 'blikken'], ['pot', 'pot', 'potten'],
  ['zak', 'zak', 'zakken'], ['bakje', 'bakje', 'bakjes'], ['doos', 'doos', 'dozen'], ['tube', 'tube', 'tubes'],
  ['bos', 'bos', 'bossen'], ['rol', 'rol', 'rollen'], ['plak', 'plak', 'plakken'], ['krat', 'krat', 'kratten'],
  ['teen', 'teen', 'tenen'],
];
const UNIT = Object.fromEntries(UNITS.map(([c, one, many]) => [c, { one, many }]));

const ALIASES = {
  x: 'st', st: 'st', stuk: 'st', stuks: 'st',
  g: 'g', gr: 'g', gram: 'g', grams: 'g',
  kg: 'kg', kilo: 'kg', kilos: 'kg', "kilo's": 'kg',
  ml: 'ml', cl: 'cl', dl: 'dl', l: 'l', lt: 'l', ltr: 'l', liter: 'l', liters: 'l',
  pak: 'pak', pakken: 'pak', pakje: 'pak', pakjes: 'pak',
  fles: 'fles', flessen: 'fles', flesje: 'fles', flesjes: 'fles',
  blik: 'blik', blikken: 'blik', blikje: 'blik', blikjes: 'blik',
  pot: 'pot', potten: 'pot', potje: 'pot', potjes: 'pot',
  zak: 'zak', zakken: 'zak', zakje: 'zak', zakjes: 'zak',
  bakje: 'bakje', bakjes: 'bakje', bak: 'bakje',
  doos: 'doos', dozen: 'doos', doosje: 'doos', doosjes: 'doos',
  tube: 'tube', tubes: 'tube', bos: 'bos', bossen: 'bos', bosje: 'bos', bosjes: 'bos',
  rol: 'rol', rollen: 'rol', teen: 'teen', tenen: 'teen', teentje: 'teen', teentjes: 'teen', plak: 'plak', plakken: 'plak', plakje: 'plak', plakjes: 'plak', krat: 'krat', kratten: 'krat',
};

const num = (s) => parseFloat(String(s).replace(',', '.').replace('½', '.5'));

// "500 g kipfilet" → { qty: 500, unit: 'g', name: 'kipfilet' }. Zonder hoeveelheid: qty null.
export function splitQty(text) {
  const t = String(text || '').trim();
  // "3x appels" / "3 x appels"
  let m = t.match(/^(\d+(?:[.,]\d+)?)\s*[x×]\s+(.+)$/i);
  if (m) return { qty: num(m[1]), unit: 'st', name: m[2].trim() };
  // "appels 3x" / "appels x3"
  m = t.match(/^(.+?)\s+(?:(\d+(?:[.,]\d+)?)\s*[x×]|[x×]\s*(\d+(?:[.,]\d+)?))$/i);
  if (m) return { qty: num(m[2] || m[3]), unit: 'st', name: m[1].trim() };
  // "500 g kipfilet", "1,5 kg aardappels", "2 pakken melk", "2 uien", "½ watermeloen"
  m = t.match(/^(\d+(?:[.,]\d+)?|½)\s*([a-zA-Z']+\.?)?\s+(.+)$/);
  if (!m) return { qty: null, unit: '', name: t };
  let qty = num(m[1]);
  let word = (m[2] || '').toLowerCase().replace(/\.$/, '');
  let name = m[3].trim();
  let unit = ALIASES[word];
  if (word && !unit) { name = `${m[2]} ${name}`; unit = 'st'; }
  if (!unit) unit = 'st';
  if (unit === 'cl') { qty *= 10; unit = 'ml'; }
  if (unit === 'dl') { qty *= 100; unit = 'ml'; }
  return { qty, unit, name };
}

const fmt = (n) => (Math.round(n * 100) / 100).toLocaleString('nl-NL', { maximumFractionDigits: 2 });

// Weergave van de hoeveelheid: "500 g", "1,5 kg", "2 pakken", "3×".
export function fmtQty(qty, unit) {
  if (qty == null || qty === '' || !(qty > 0)) return '';
  if (unit === 'g' && qty >= 1000) return `${fmt(qty / 1000)} kg`;
  if (unit === 'ml' && qty >= 1000) return `${fmt(qty / 1000)} liter`;
  if (!unit || unit === 'st') return `${fmt(qty)}×`;
  if (unit === 'g' || unit === 'kg' || unit === 'ml') return `${fmt(qty)} ${unit}`;
  const u = UNIT[unit];
  return u ? `${fmt(qty)} ${qty === 1 ? u.one : u.many}` : `${fmt(qty)} ${unit}`;
}

// Twee hoeveelheden optellen als dat kan (zelfde of omrekenbare eenheid); anders null.
export function addQty(a, b) {
  if (a.qty == null || b.qty == null) return null;
  const base = (x) => (x.unit === 'kg' ? { q: x.qty * 1000, u: 'g' } : x.unit === 'l' ? { q: x.qty * 1000, u: 'ml' } : { q: x.qty, u: x.unit || 'st' });
  const A = base(a); const B = base(b);
  if (A.u !== B.u) return null;
  const q = A.q + B.q;
  // Houd de oorspronkelijke eenheid aan als die groter was (kg/liter).
  if (a.unit === 'kg' || b.unit === 'kg') return { qty: q / 1000, unit: 'kg' };
  if (a.unit === 'l' || b.unit === 'l') return { qty: q / 1000, unit: 'l' };
  return { qty: q, unit: A.u };
}

// Logische stapgrootte voor de −/+ knoppen.
export function step(unit, qty = 0) {
  if (unit === 'g' || unit === 'ml') return qty >= 500 ? 100 : 50;
  if (unit === 'kg' || unit === 'l') return 0.5;
  return 1;
}
