// Herkent een plantensoort met de gratis Pl@ntNet-API (my.plantnet.org, 500 herkenningen per dag gratis).
// De sleutel staat als geheim in Supabase (PLANTNET_API_KEY), nooit in de app zelf.
// Alleen ingelogde gebruikers van het huishouden mogen deze functie gebruiken.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_IMAGES = 5;
const MAX_IMAGE_CHARS = 2_500_000; // base64, ongeveer 1,8 MB per foto
const ORGANS = new Set(['auto', 'leaf', 'flower', 'fruit', 'bark', 'habit', 'other']);

function reply(status: number, body: unknown) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}

function toBlob(dataUrl: string): Blob {
  const m = /^data:(image\/[a-z+.-]+);base64,(.+)$/i.exec(dataUrl);
  if (!m) throw new Error('ongeldige foto');
  const bin = atob(m[2]);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type: m[1] });
}

async function identify(key: string, images: Blob[], organs: string[], lang: string) {
  const form = new FormData();
  images.forEach((b, i) => {
    form.append('images', b, `foto${i + 1}.jpg`);
    form.append('organs', organs[i]);
  });
  const url = new URL('https://my-api.plantnet.org/v2/identify/all');
  url.searchParams.set('api-key', key);
  url.searchParams.set('lang', lang);
  url.searchParams.set('include-related-images', 'true');
  url.searchParams.set('nb-results', '5');
  const res = await fetch(url, { method: 'POST', body: form });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* geen JSON */ }
  return { res, json, text };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'alleen POST' });

  // Controleer of de aanvrager is ingelogd.
  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: req.headers.get('Authorization') ?? '', apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!user.ok) return reply(401, { error: 'niet ingelogd' });

  const key = Deno.env.get('PLANTNET_API_KEY');
  if (!key) return reply(503, { error: 'De Pl@ntNet-sleutel ontbreekt nog. Zet PLANTNET_API_KEY bij de geheimen van je Supabase-functies.', code: 'no_key' });

  let images: Blob[];
  let organs: string[];
  try {
    const body = await req.json();
    const list = (body.images || []).slice(0, MAX_IMAGES);
    if (!list.length) return reply(400, { error: 'geen foto meegestuurd' });
    if (list.some((s: string) => typeof s !== 'string' || s.length > MAX_IMAGE_CHARS)) return reply(413, { error: 'foto is te groot' });
    images = list.map(toBlob);
    organs = images.map((_, i) => (ORGANS.has(body.organs?.[i]) ? body.organs[i] : 'auto'));
  } catch {
    return reply(400, { error: 'ongeldige aanvraag' });
  }

  let r = await identify(key, images, organs, 'nl');
  // Valt een instelling niet goed (taal of orgaan), probeer dan de veiligste variant.
  if (r.res.status === 400) r = await identify(key, images, organs.map((o) => (o === 'auto' ? 'leaf' : o)), 'en');

  if (r.res.status === 404) return reply(200, { results: [], remaining: null });
  if (r.res.status === 401 || r.res.status === 403) return reply(502, { error: 'Pl@ntNet weigert de sleutel. Controleer PLANTNET_API_KEY (en eventuele domeinbeperking) op my.plantnet.org.', code: 'bad_key' });
  if (r.res.status === 429) return reply(429, { error: 'Het gratis dagtegoed van Pl@ntNet is op. Morgen kan het weer.' });
  if (!r.res.ok || !r.json) return reply(502, { error: `Pl@ntNet gaf een fout (${r.res.status}): ${(r.json?.message || r.text || '').slice(0, 200)}` });

  const results = (r.json.results || []).slice(0, 5).map((x: any) => ({
    score: x.score ?? 0,
    latin: x.species?.scientificNameWithoutAuthor || x.species?.scientificName || '',
    author: x.species?.scientificNameAuthorship || '',
    genus: x.species?.genus?.scientificNameWithoutAuthor || '',
    family: x.species?.family?.scientificNameWithoutAuthor || '',
    names: (x.species?.commonNames || []).slice(0, 4),
    images: (x.images || []).slice(0, 3).map((im: any) => ({ url: im.url?.m || im.url?.s || im.url?.o || '', organ: im.organ || '' })).filter((im: any) => im.url),
    gbif: x.gbif?.id || null,
  }));
  return reply(200, { results, remaining: r.json.remainingIdentificationRequests ?? null, language: r.json.language || '' });
});
