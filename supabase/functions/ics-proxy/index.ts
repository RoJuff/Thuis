// Haalt een agenda (iCal/ICS-link) op namens de app.
// Browsers mogen deze links zelf niet ophalen (CORS), daarom gaat het via deze functie.
// Alleen ingelogde gebruikers van het huishouden mogen haar gebruiken.

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const MAX_BYTES = 5 * 1024 * 1024;

function reply(status: number, body: string, type = 'application/json') {
  return new Response(body, { status, headers: { ...cors, 'Content-Type': type } });
}

function isPrivateHost(host: string) {
  return /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|0\.|\[?::1\]?$|\[?f[cd])/i.test(host)
    || host.endsWith('.internal') || host.endsWith('.local');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, '{"error":"alleen POST"}');

  // Controleer of de aanvrager is ingelogd.
  const auth = req.headers.get('Authorization') ?? '';
  const user = await fetch(`${Deno.env.get('SUPABASE_URL')}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: Deno.env.get('SUPABASE_ANON_KEY') ?? '' },
  });
  if (!user.ok) return reply(401, '{"error":"niet ingelogd"}');

  let url: URL;
  try {
    const body = await req.json();
    url = new URL(String(body.url).trim().replace(/^webcals?:\/\//i, 'https://'));
  } catch {
    return reply(400, '{"error":"ongeldige link"}');
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') return reply(400, '{"error":"alleen http(s)-links"}');
  if (isPrivateHost(url.hostname)) return reply(400, '{"error":"deze link is niet toegestaan"}');

  let res: Response;
  try {
    res = await fetch(url, { redirect: 'follow', headers: { 'User-Agent': 'Thuis-app (agenda)', Accept: 'text/calendar, */*' } });
  } catch (e) {
    return reply(502, JSON.stringify({ error: `agenda niet bereikbaar: ${e}` }));
  }
  if (!res.ok) return reply(502, JSON.stringify({ error: `agenda gaf status ${res.status}` }));

  const buf = await res.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) return reply(413, '{"error":"agenda is te groot"}');
  const text = new TextDecoder().decode(buf);
  if (!text.includes('BEGIN:VCALENDAR')) return reply(422, '{"error":"dit is geen agenda-link (geen iCal-gegevens)"}');

  return reply(200, text, 'text/calendar; charset=utf-8');
});
