// Gebruikersbeheer voor de beheerder van Thuis (Meer → Beheer).
// Alleen accounts met app_metadata.role = 'admin' mogen deze functie gebruiken; dat controleert de functie zelf
// (verify_jwt staat uit, net als bij de andere functies). De geheime sleutel blijft hier en komt nooit in de app.
//
// Acties (POST JSON):
//   { action: 'list' }                                        → alle accounts
//   { action: 'invite', email, name?, redirectTo }            → uitnodiging per e-mail
//   { action: 'reset', userId, redirectTo }                   → wachtwoordreset naar het e-mailadres van dat account
//   { action: 'link', userId, redirectTo }                    → link om een (nieuw) wachtwoord te kiezen, zonder e-mail
//   { action: 'remove', userId }                              → account verwijderen (niet je eigen account)

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const reply = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const URL_ = (Deno.env.get('SUPABASE_URL') ?? '').replace(/\/$/, '');
const ANON = Deno.env.get('SUPABASE_ANON_KEY') ?? '';

// Nieuwe projecten hebben geheime sleutels (sb_secret_…) in SUPABASE_SECRET_KEYS (JSON).
function secretKey() {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}');
    const k = keys.default ?? Object.values(keys)[0];
    if (k) return String(k);
  } catch { /* geen nieuwe sleutels */ }
  return Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
}
const KEY = secretKey();

function adminHeaders() {
  const h: Record<string, string> = { apikey: KEY, 'Content-Type': 'application/json' };
  if (KEY.startsWith('eyJ')) h.Authorization = `Bearer ${KEY}`;
  return h;
}

async function auth(path: string, init: RequestInit = {}) {
  const res = await fetch(`${URL_}/auth/v1${path}`, { ...init, headers: { ...adminHeaders(), ...(init.headers ?? {}) } });
  const text = await res.text();
  let json: any = null;
  try { json = JSON.parse(text); } catch { /* leeg of geen JSON */ }
  return { res, json, text };
}

// Foutmeldingen van Supabase Auth in gewone taal.
function authError(status: number, json: any, text: string) {
  const msg = String(json?.msg ?? json?.message ?? json?.error_description ?? json?.error ?? text ?? '');
  const code = String(json?.error_code ?? json?.code ?? '');
  if (status === 429 || /rate limit/i.test(msg)) {
    return 'Er zijn te veel e-mails verstuurd. Supabase stuurt zonder eigen mailserver maar een paar mails per uur. Kopieer de link en stuur hem zelf.';
  }
  if (/already been registered|already registered|email_exists/i.test(msg + code)) return 'Dit e-mailadres heeft al een account.';
  if (/invalid.*email|email.*invalid/i.test(msg)) return 'Dat e-mailadres klopt niet.';
  if (/not authorized|address not authorized|smtp|sending/i.test(msg)) {
    return 'De e-mail kon niet worden verstuurd. Zonder eigen mailserver stuurt Supabase alleen mail naar leden van het Supabase-team. Kopieer de link en stuur hem zelf.';
  }
  return msg ? `Supabase: ${msg}` : `Supabase gaf fout ${status}`;
}

// Alleen terugsturen naar een https-adres (of localhost voor testen).
function safeRedirect(u: unknown) {
  try {
    const url = new URL(String(u ?? ''));
    if (url.protocol === 'https:' || url.hostname === 'localhost' || url.hostname === '127.0.0.1') {
      url.hash = '';
      return url.href;
    }
  } catch { /* geen geldig adres */ }
  return '';
}

const isAdmin = (u: any) => u?.app_metadata?.role === 'admin';

function view(u: any) {
  return {
    id: u.id,
    email: u.email,
    name: u.user_metadata?.name ?? '',
    created_at: u.created_at,
    last_sign_in_at: u.last_sign_in_at ?? null,
    invited_at: u.invited_at ?? null,
    confirmed: !!(u.email_confirmed_at || u.confirmed_at),
    admin: isAdmin(u),
  };
}

async function getUser(id: string) {
  const { res, json } = await auth(`/admin/users/${encodeURIComponent(id)}`);
  return res.ok ? json : null;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return reply(405, { error: 'alleen POST' });
  if (!URL_ || !KEY || !ANON) return reply(500, { error: 'Functie is niet goed ingesteld' });

  // Wie vraagt dit? Altijd vers bij Supabase nagaan, niet op de app vertrouwen.
  const me = await fetch(`${URL_}/auth/v1/user`, {
    headers: { Authorization: req.headers.get('Authorization') ?? '', apikey: ANON },
  });
  if (!me.ok) return reply(401, { error: 'niet ingelogd' });
  const caller = await me.json();
  if (!isAdmin(caller)) return reply(403, { error: 'Alleen de beheerder mag dit.', code: 'not_admin' });

  let body: any;
  try { body = await req.json(); } catch { return reply(400, { error: 'ongeldige aanvraag' }); }
  const redirectTo = safeRedirect(body.redirectTo);
  const rq = redirectTo ? `?redirect_to=${encodeURIComponent(redirectTo)}` : '';

  try {
    if (body.action === 'list') {
      const { res, json, text } = await auth('/admin/users?page=1&per_page=200');
      if (!res.ok) return reply(502, { error: authError(res.status, json, text) });
      const users = (json?.users ?? []).map(view).sort((a: any, b: any) => String(a.created_at).localeCompare(String(b.created_at)));
      return reply(200, { users, me: caller.id });
    }

    if (body.action === 'invite') {
      const email = String(body.email ?? '').trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: 'Dat e-mailadres klopt niet.' });
      const name = String(body.name ?? '').trim().slice(0, 60);
      const { res, json, text } = await auth(`/invite${rq}`, {
        method: 'POST', body: JSON.stringify({ email, data: name ? { name } : {} }),
      });
      if (!res.ok) return reply(res.status === 429 ? 429 : 400, { error: authError(res.status, json, text), code: res.status === 429 ? 'rate_limit' : 'mail' });
      return reply(200, { ok: true, user: json?.id ? view(json) : null });
    }

    if (body.action === 'reset' || body.action === 'link') {
      const u = await getUser(String(body.userId ?? ''));
      if (!u?.email) return reply(404, { error: 'Account niet gevonden.' });

      if (body.action === 'reset') {
        // Dezelfde route als "Wachtwoord vergeten": Supabase mailt een link naar het e-mailadres van het account.
        const res = await fetch(`${URL_}/auth/v1/recover${rq}`, {
          method: 'POST', headers: { apikey: ANON, 'Content-Type': 'application/json' }, body: JSON.stringify({ email: u.email }),
        });
        if (!res.ok) {
          const text = await res.text();
          let json = null;
          try { json = JSON.parse(text); } catch { /* */ }
          return reply(res.status === 429 ? 429 : 400, { error: authError(res.status, json, text), code: res.status === 429 ? 'rate_limit' : 'mail' });
        }
        return reply(200, { ok: true, email: u.email });
      }

      // Link zonder e-mail: uitnodiging als het account nog niet bevestigd is, anders een herstel-link.
      const type = u.email_confirmed_at || u.confirmed_at ? 'recovery' : 'invite';
      const { res, json, text } = await auth('/admin/generate_link', {
        method: 'POST', body: JSON.stringify({ type, email: u.email, redirect_to: redirectTo || undefined }),
      });
      if (!res.ok) return reply(400, { error: authError(res.status, json, text) });
      const link = json?.action_link ?? json?.properties?.action_link;
      if (!link) return reply(502, { error: 'Supabase gaf geen link terug.' });
      return reply(200, { link, email: u.email, type });
    }

    if (body.action === 'remove') {
      const id = String(body.userId ?? '');
      if (!id) return reply(400, { error: 'geen account gekozen' });
      if (id === caller.id) return reply(400, { error: 'Je kunt je eigen account niet verwijderen.' });
      const { res, json, text } = await auth(`/admin/users/${encodeURIComponent(id)}`, { method: 'DELETE' });
      if (!res.ok) return reply(502, { error: authError(res.status, json, text) });
      return reply(200, { ok: true });
    }

    return reply(400, { error: 'onbekende actie' });
  } catch (e) {
    return reply(500, { error: (e as Error).message || String(e) });
  }
});
