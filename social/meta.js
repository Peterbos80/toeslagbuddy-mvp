// Koppeling met Meta uit één sleutel: het token van de Facebook-pagina (FB_PAGE_TOKEN).
// De nummers van de pagina en van het gekoppelde Instagram-account zoeken we zelf op.
// Een token van een persoon werkt ook, maar verloopt: vers uit de Graph API Explorer al na één
// of twee uur, verlengd na zo'n 60 dagen. Dat zeggen we erbij.
// Zonder versienummer kiest Meta zelf de oudste versie die deze app mag gebruiken.
export const API = (env = process.env) => `https://graph.facebook.com${env.GRAPH_VERSION ? `/${env.GRAPH_VERSION}` : ''}`;
const VELDEN = 'id,name,instagram_business_account{id,username}';

async function lees(env, pad, token, haal) {
  const r = await haal(`${API(env)}/${pad}`, { headers: { Authorization: `Bearer ${token}` } });
  const d = await r.json().catch(() => ({}));
  if (!r.ok || d.error) throw Object.assign(new Error(d.error?.message || `HTTP ${r.status}`), { code: d.error?.code, subcode: d.error?.error_subcode });
  return d;
}

/** → { pagina: { id, naam, token } | null, instagram: { id, naam, token } | null, let: [waarschuwingen], fout } */
export async function koppeling(env = process.env, haal = fetch) {
  // Ook goed: het hele antwoord uit de Graph API Explorer; we pakken het token eruit
  const ruw = (env.FB_PAGE_TOKEN || '').trim();
  let deze = ruw;
  // Een antwoord met meer pagina's: dan alleen het stuk van ToeslagBuddy
  try { const l = JSON.parse(ruw).data; deze = (l.find((x) => /toeslagbuddy/i.test(x.name)) || l[0]).access_token; } catch { /* gewoon een token, of een half geplakt antwoord */ }
  const token = deze.match(/EAA[A-Za-z0-9]{30,}/)?.[0] || deze;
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
      const rechten = ((await lees(env, 'me/permissions', token, haal).catch(() => ({}))).data || []).filter((x) => x.status === 'granted').map((x) => x.permission);
      if (rechten.length && !rechten.includes('pages_manage_posts')) return { ...uit, fout: 'het recht pages_manage_posts ontbreekt, dus berichten plaatsen kan niet' };
      uit.let.push('dit is het token van een persoon: het verloopt na een paar uur, of na 60 dagen als het is verlengd. Zet liever het token van de pagina erin');
    }
    uit.pagina = { id: p.id, naam: p.name, token: p.access_token };
    const i = p.instagram_business_account;
    if (i && !uit.instagram) uit.instagram = { id: i.id, naam: i.username || '', token: p.access_token };
  } catch (e) {
    const reden = String(e.message).match(/expired on ([^.]*\d)/i)?.[1];
    uit.fout = e.code === 190 ? `de sleutel is ${reden ? `verlopen op ${reden}` : e.subcode === 460 ? 'ongeldig geworden door een nieuw wachtwoord' : 'verlopen of ongeldig'}` : `Meta zegt: ${String(e.message).replace(/EAA\w+/g, '…').slice(0, 160)}`;
  }
  return uit;
}

/** De laatste berichten die echt op de pagina staan: zo controleren we of de keten werkt. */
export async function laatsteBerichten(pagina, env = process.env, haal = fetch) {
  const d = await lees(env, `${pagina.id}/posts?limit=10&fields=created_time,message,is_published,full_picture`, pagina.token, haal);
  return (d.data || []).map((p) => ({ tijd: p.created_time, tekst: (p.message || '').split('\n')[0].slice(0, 90), regels: (p.message || '').split('\n').filter(Boolean).length, foto: !!p.full_picture, openbaar: p.is_published !== false }));
}

export async function volgers(pagina, env = process.env, haal = fetch) {
  const d = await lees(env, `${pagina.id}?fields=followers_count`, pagina.token, haal);
  return Number.isFinite(d.followers_count) ? d.followers_count : null;
}

// Op Facebook bestaat geen "link in bio": daar staat het adres gewoon in het bericht.
export function voorFacebook(tekst, adres = 'www.toeslagbuddy.nl') {
  const regels = tekst.replace(/via de link in (onze |de )?bio/gi, `op ${adres}`).replace(/link in (onze |de )?bio/gi, adres).split('\n');
  const i = regels.findIndex((r) => /^#/.test(r));
  const kop = (i < 0 ? regels : regels.slice(0, i)).join('\n').trimEnd();
  // Veel hashtags helpen op Facebook niet; drie is genoeg
  const tags = i < 0 ? '' : `\n\n${regels[i].split(' ').slice(0, 3).join(' ')}`;
  return `${kop}${kop.includes(adres) ? '' : `\n\n👉 ${adres}`}${tags}`;
}

export function verslag(k) {
  const r = [];
  if (k.fout) r.push(`✗ Facebook: ${k.fout}`);
  else r.push(k.pagina ? `✓ Facebook: gekoppeld aan de pagina${k.pagina.naam ? ` ${k.pagina.naam}` : ''}` : '– Facebook: FB_PAGE_TOKEN ontbreekt');
  r.push(k.instagram ? `✓ Instagram: gekoppeld${k.instagram.naam ? ` aan @${k.instagram.naam}` : ''}` : '– Instagram: nog niet gekoppeld aan de pagina');
  return [...r, ...k.let.map((x) => `! ${x}`)];
}
