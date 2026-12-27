// Feed voor Facebook (/social/facebook.xml): een gratis koppeldienst (IFTTT) zet elk nieuw
// item als foto met tekst op de pagina. Zo is geen eigen, door Meta gecontroleerde app nodig.
// De hele tekst staat in <title>: dat is platte tekst en wordt letterlijk overgenomen.
import { voorFacebook } from './meta.js';

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export const fbTekst = (post) => voorFacebook(post.caption)
  .replace(/Uitleg in gewone taal, met ondertitels\. Meer weten of het zelf uitrekenen\? www\.toeslagbuddy\.nl\./, 'Bekijk de korte uitlegvideo op www.toeslagbuddy.nl, of reken het meteen uit.');

export const fbBeeld = (post, url) => (post.type === 'video' ? post.video.replace(/\.mp4$/, '.jpg') : `${url}/social/${post.id}/facebook.jpg`);

/** De eerste dia als los plaatje: zonder "Swipe" en zonder "1/5". */
export function fbDia(post) {
  const s = post.slides[0];
  const sub = /swipe/i.test(s.sub || '') ? 'Reken het gratis uit, zonder DigiD' : (s.sub || '').replace(/\s*→\s*$/, '');
  return { ...s, sub };
}

export function facebookFeed(posts, { url, vandaag }) {
  const items = posts.filter((p) => p.datum <= vandaag).sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 10);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>ToeslagBuddy op Facebook</title><link>${url}/</link><description>Berichten voor de Facebook-pagina</description><language>nl</language>
${items.map((p) => {
    const beeld = fbBeeld(p, url);
    return `<item><title>${x(fbTekst(p))}</title><link>${url}/</link><guid isPermaLink="false">${x(p.id)}-${p.datum}</guid><pubDate>${new Date(`${p.datum}T05:00:00Z`).toUTCString()}</pubDate><description>${x(`<img src="${beeld}">`)}</description><enclosure url="${beeld}" type="image/jpeg" length="0"/><media:content url="${beeld}" medium="image"/></item>`;
  }).join('\n')}
</channel></rss>
`;
}
