// Koppeling met Meta uit één sleutel: het token van de Facebook-pagina (FB_PAGE_TOKEN).
// De nummers van de pagina en van het gekoppelde Instagram-account zoeken we zelf op.
// Een token van een persoon werkt ook, maar verloopt na zo'n 60 dagen; dat zeggen we erbij.
// Zonder versienummer kiest Meta zelf de oudste versie die deze app mag gebruiken.
export const API = (env = process.env) => `https://graph.facebook.com${env.GRAPH_VERSION ? `/${env.GRAPH_VERSION}` : ''}`;
const VELDEN = 'id,name,instagram_business_account{id,username}';

async function lees(env, pad, token, haal) {
  const r = await haal(`${API(env)}/${pad}`, { headers: { Authorization: `Bearer ${token}` } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw Object.assign(new Error(d.error?.message || `HTTP ${r.status}`), { code: d.error?.code });
  return d;
}

/** → { pagina: { id, naam, token } | null, instagram: { id, naam, token } | null, let: [waarschuwingen], fout } */
export async function koppeling(env = process.env, haal = fetch) {
  const token = (env.FB_PAGE_TOKEN || '').trim();
  const instaToken = (env.IG_ACCESS_TOKEN || '').trim();
  const uit = { pagina: null, instagram: null, let: [], fout: '' };
  if (env.IG_USER_ID && instaToken) uit.instagram = { id: env.IG_USER_ID.trim(), naam: '', token: instaToken };
  if (!token) return uit;
  if (env.FB_PAGE_ID && uit.instagram) return { ...uit, pagina: { id: env.FB_PAGE_ID.trim(), naam: '', token } };
  try {
    let p;
    try {
      p = { ...(await lees(env, `me?fields=${VELDEN}`, token, haal)), access_token: token };
    } catch (e) {
      if (e.code !== 100) throw e; // 100: dit veld bestaat niet bij een persoon, dus het is geen paginatoken
      const paginas = (await lees(env, `me/accounts?fields=${VELDEN},access_token`, token, haal)).data || [];
      p = paginas.find((x) => x.id === env.FB_PAGE_ID) || paginas.find((x) => /toeslagbuddy/i.test(x.name)) || null;
      if (!p) return { ...uit, fout: 'deze sleutel is van een persoon en geeft geen toegang tot de pagina ToeslagBuddy' };
      uit.let.push('dit is het token van een persoon: het verloopt na ongeveer 60 dagen. Zet liever het token van de pagina erin');
    }
    uit.pagina = { id: p.id, naam: p.name, token: p.access_token };
    const i = p.instagram_business_account;
    if (i && !uit.instagram) uit.instagram = { id: i.id, naam: i.username || '', token: p.access_token };
  } catch (e) {
    uit.fout = e.code === 190 ? 'de sleutel is verlopen of ongeldig' : `Meta zegt: ${String(e.message).replace(/EAA\w+/g, '…').slice(0, 160)}`;
  }
  return uit;
}

export function verslag(k) {
  const r = [];
  if (k.fout) r.push(`✗ Facebook: ${k.fout}`);
  else r.push(k.pagina ? `✓ Facebook: gekoppeld aan de pagina${k.pagina.naam ? ` ${k.pagina.naam}` : ''}` : '– Facebook: FB_PAGE_TOKEN ontbreekt');
  r.push(k.instagram ? `✓ Instagram: gekoppeld${k.instagram.naam ? ` aan @${k.instagram.naam}` : ''}` : '– Instagram: nog niet gekoppeld aan de pagina');
  return [...r, ...k.let.map((x) => `! ${x}`)];
}
