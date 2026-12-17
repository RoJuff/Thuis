// Gebruikersbeheer (Meer → Beheer), alleen voor de beheerder.
// Alles loopt via de Supabase-functie admin-users; die controleert zelf of je beheerder bent.

export const isAdmin = (store) => store.user?.app_metadata?.role === 'admin';

// Hierheen komen mensen terug na de link in de uitnodiging of de wachtwoord-mail.
export const appUrl = () => `${location.origin}${location.pathname}`;

export async function call(store, payload) {
  if (!store.cloud || !store.user) throw new Error('Alleen beschikbaar als je bent ingelogd.');
  const { data } = await store.sb.auth.getSession();
  let res;
  try {
    res = await fetch(`${store.config.SUPABASE_URL}/functions/v1/admin-users`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: store.config.SUPABASE_ANON_KEY,
        Authorization: `Bearer ${data.session?.access_token}`,
      },
      body: JSON.stringify({ redirectTo: appUrl(), ...payload }),
    });
  } catch {
    throw Object.assign(new Error('Geen verbinding'), { offline: true });
  }
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* geen JSON */ }
  if (res.status === 404) throw new Error('Gebruikersbeheer staat nog niet online (functie admin-users ontbreekt).');
  if (!res.ok) throw Object.assign(new Error(json?.error || `Fout ${res.status}`), { code: json?.code });
  return json;
}
