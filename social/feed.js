// Feed voor Facebook (/social/facebook.xml): een gratis koppeldienst (IFTTT) zet elk nieuw
// item als foto met tekst op de pagina. Zo is geen eigen, door Meta gecontroleerde app nodig.
// De hele tekst staat in <title>: dat is platte tekst en wordt letterlijk overgenomen.
import { voorFacebook } from './meta.js';
import { paginaVoorPost } from './pagina-bij.js';

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

const SITE = 'https://www.toeslagbuddy.nl';
// Facebook klapt lange teksten in na een paar regels. De link staat daarom direct onder de eerste
// regel, met https erbij zodat hij altijd aanklikbaar is, en gaat naar de pagina over dit onderwerp.
const metLink = (tekst, post) => { const { pad, knop } = paginaVoorPost(post), i = tekst.indexOf('\n'); const kop = i < 0 ? tekst : tekst.slice(0, i); return `${kop}\n\n👉 ${knop}: ${SITE}${pad}${tekst.slice(kop.length).replace(/👉 /g, '')}`; };
export const fbTekst = (post) => metLink(voorFacebook(post.caption), post)
  .replace(/Uitleg in gewone taal, met ondertitels\. Meer weten of het zelf uitrekenen\? www\.toeslagbuddy\.nl\./, 'Bekijk de korte uitlegvideo op www.toeslagbuddy.nl, of reken het meteen uit.');

/** Adres achter het bericht: bij een linkbericht is de hele kaart aanklikbaar. ref=facebook telt mee in de eigen teller. */
export const fbLink = (post, url, id) => `${url}${paginaVoorPost(post).pad}?ref=facebook&bericht=${id}`;

export const fbBeeld = (post, url) => `${url}/social/${post.id}/facebook.jpg`;

// Gratis pakket van IFTTT: 1.000 punten per maand en 60 per bericht (20 feed + 40 foto), dus
// hoogstens 16 berichten per maand. Vier per week is net te veel. Daarom slaan we om de week de
// uitlegvideo over: die is via IFTTT toch maar een stilstaand plaatje.
export const PER_MAAND = Math.floor(1000 / 60);
export const inFeed = (post) => post.type !== 'video' || Math.floor(Date.parse(`${post.datum}T00:00:00Z`) / 6048e5) % 2 === 0;

// Alleen berichten vanaf de start van de koppeling: oudere zouden alsnog geplaatst kunnen worden.
const START = '2026-12-28';
// Naar voren gehaald op 27 december 2026: de proef van de hele keten, en de deadline van
// 31 december zodat mensen nog een paar dagen hebben. Zelfde guid, dus nooit dubbel.
const EERDER = { 'seizoen-overstappen-2026-2026-12-29': '2026-12-28T05:00:00Z', 'mening-vanzelf-2027-01-02': '2026-12-30T05:00:00Z', 'flex-2-2026-12-28': '2026-12-27T16:45:00Z', 'seizoen-31december-2026-2026-12-30': '2026-12-27T18:00:00Z' };
// Verbeterde versie van een bericht dat verkeerd op de pagina kwam (tekst op de foto afgesneden):
// een nieuwe guid, zodat de koppeldienst hem nog één keer plaatst.
const VERSIE = { 'seizoen-31december-2026-2026-12-30': '-b' };
const sleutel = (p) => `${p.id}-${p.datum}`;
// Vlak voor de dagelijkse publicatie van 05:15 UTC. Een bericht komt pas in de feed als dit
// tijdstip voorbij is: een koppeldienst mag nooit een item met een datum in de toekomst zien.
const moment = (p) => EERDER[sleutel(p)] || `${p.datum}T05:00:00Z`;

const inDeFeed = (posts, nu) => posts.filter((p) => p.datum >= START && Date.parse(moment(p)) <= nu && inFeed(p)).sort((a, b) => Date.parse(moment(b)) - Date.parse(moment(a)));

/** Wat de koppeldienst de laatste dagen kreeg aangeboden, nieuwste eerst: [{ id, tijd, tekst, post }] */
export const aangeboden = (posts, nu = Date.now(), dagen = 7) => inDeFeed(posts, +new Date(nu))
  .filter((p) => +new Date(nu) - Date.parse(moment(p)) <= dagen * 864e5)
  .map((p) => ({ id: sleutel(p) + (VERSIE[sleutel(p)] || ''), tijd: moment(p), tekst: fbTekst(p).split('\n')[0], post: p }));

/** Kan de koppeldienst zijn werk doen? Zonder sleutel van Meta: staat elk bericht in de echte feed, en is de foto op te halen? */
export async function feedFouten(posts, { url, haal = fetch, nu = Date.now(), marge = 2 }) {
  const mis = [], verwacht = aangeboden(posts, nu).filter((b) => nu - Date.parse(b.tijd) >= marge * 36e5).slice(0, 10);
  const pak = (u) => haal(u, { signal: AbortSignal.timeout(8000) }).catch(() => null); // IFTTT wacht ook niet langer
  const r = await pak(`${url}/social/facebook.xml`);
  if (!r?.ok) return [`de feed is niet te openen (${r ? r.status : 'geen antwoord binnen 8 seconden'})`];
  const xml = await r.text();
  for (const b of verwacht) {
    if (!xml.includes(`>${b.id}</guid>`)) { mis.push(`"${b.id}" staat niet in de feed`); continue; }
    const f = await pak(fbBeeld(b.post, url));
    if (!f?.ok || !/^image\//.test(f.headers.get('content-type') || '')) mis.push(`de foto van "${b.id}" is niet op te halen`);
  }
  return mis;
}

const plat = (s) => String(s).replace(/\s+/g, ' ').trim();
/** Berichten die al in de feed staan maar (na een ruime marge) nog niet op de pagina. */
export function nietGeplaatst(posts, opPagina, nu = Date.now(), { marge = 6, dagen = 4 } = {}) {
  // Op de pagina kennen we alleen de eerste regel; die kan korter zijn dan 40 tekens
  const zelfde = (begin, t) => t.length > 9 && (t.startsWith(begin) || begin.startsWith(t));
  return inDeFeed(posts, nu)
    .filter((p) => { const uur = (nu - Date.parse(moment(p))) / 36e5; return uur >= marge && uur <= dagen * 24; })
    .filter((p) => { const begin = plat(fbTekst(p)).slice(0, 40); return !opPagina.some((b) => zelfde(begin, plat(b.tekst)) && (!b.tijd || Date.parse(b.tijd) >= Date.parse(moment(p)) - 36e5)); });
}

/** De eerste dia als los plaatje: zonder "Swipe" en zonder "1/5". */
export function fbDia(post) {
  // Een stilstaand beeld uit de video toont een halve ondertitel; daarom een foto met de titel
  if (post.type === 'video') return { soort: 'haak', titel: post.caption.split('\n')[0].replace(/\s*🎬\s*$/u, ''), sub: 'Bekijk de korte uitlegvideo' };
  const s = post.slides[0];
  const sub = /swipe/i.test(s.sub || '') ? 'Reken het gratis uit, zonder DigiD' : (s.sub || '').replace(/\s*→\s*$/, '');
  return { ...s, sub };
}

export function facebookFeed(posts, { url, nu = Date.now() }) {
  const items = inDeFeed(posts, nu).slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>ToeslagBuddy op Facebook</title><link>${url}/</link><description>Berichten voor de Facebook-pagina</description><language>nl</language>
${items.map((p) => {
    const beeld = fbBeeld(p, url), id = sleutel(p) + (VERSIE[sleutel(p)] || '');
    return `<item><title>${x(fbTekst(p))}</title><link>${x(fbLink(p, url, id))}</link><guid isPermaLink="false">${x(id)}</guid><pubDate>${new Date(moment(p)).toUTCString()}</pubDate><description>${x(`<img src="${beeld}">`)}</description><enclosure url="${beeld}" type="image/jpeg" length="0"/><media:content url="${beeld}" medium="image"/></item>`;
  }).join('\n')}
</channel></rss>
`;
}
