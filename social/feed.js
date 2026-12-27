// Feed voor Facebook (/social/facebook.xml): een gratis koppeldienst (IFTTT) zet elk nieuw
// item als foto met tekst op de pagina. Zo is geen eigen, door Meta gecontroleerde app nodig.
// De hele tekst staat in <title>: dat is platte tekst en wordt letterlijk overgenomen.
import { voorFacebook } from './meta.js';

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const fbTekst = (post) => voorFacebook(post.caption)
  .replace(/Uitleg in gewone taal, met ondertitels\. Meer weten of het zelf uitrekenen\? www\.toeslagbuddy\.nl\./, 'Bekijk de korte uitlegvideo op www.toeslagbuddy.nl, of reken het meteen uit.');

export const fbBeeld = (post, url) => (post.type === 'video' ? post.video.replace(/\.mp4$/, '.jpg') : `${url}/social/${post.id}/facebook.jpg`);

// Gratis pakket van IFTTT: 1.000 punten per maand en 60 per bericht (20 feed + 40 foto), dus
// hoogstens 16 berichten per maand. Vier per week is net te veel. Daarom slaan we om de week de
// uitlegvideo over: die is via IFTTT toch maar een stilstaand plaatje.
export const PER_MAAND = Math.floor(1000 / 60);
export const inFeed = (post) => post.type !== 'video' || Math.floor(Date.parse(`${post.datum}T00:00:00Z`) / 6048e5) % 2 === 0;

/** De eerste dia als los plaatje: zonder "Swipe" en zonder "1/5". */
export function fbDia(post) {
  const s = post.slides[0];
  const sub = /swipe/i.test(s.sub || '') ? 'Reken het gratis uit, zonder DigiD' : (s.sub || '').replace(/\s*→\s*$/, '');
  return { ...s, sub };
}

export function facebookFeed(posts, { url, vandaag }) {
  const items = posts.filter((p) => p.datum <= vandaag && inFeed(p)).sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>ToeslagBuddy op Facebook</title><link>${url}/</link><description>Berichten voor de Facebook-pagina</description><language>nl</language>
${items.map((p) => {
    const beeld = fbBeeld(p, url);
    return `<item><title>${x(fbTekst(p))}</title><link>${url}/</link><guid isPermaLink="false">${x(p.id)}-${p.datum}</guid><pubDate>${new Date(`${p.datum}T05:00:00Z`).toUTCString()}</pubDate><description>${x(`<img src="${beeld}">`)}</description><enclosure url="${beeld}" type="image/jpeg" length="0"/><media:content url="${beeld}" medium="image"/></item>`;
  }).join('\n')}
</channel></rss>
`;
}
