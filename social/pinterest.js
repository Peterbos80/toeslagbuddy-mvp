// Feed voor Pinterest (/social/pinterest.xml). Pinterest leest zelf een RSS-feed van een
// geclaimde website en maakt van elk item een pin: geen sleutel en geen koppeldienst nodig.
// Een pin blijft jaren vindbaar. Daarom alleen beeld dat blijft kloppen: de plaatjes met bedragen
// en de rekenvoorbeelden, en nooit iets met een deadline, een standpunt of een stilstaande video.
import { BEELDEN, bestandVan } from '../src/site/beelden.js';
import { NIEUWSTE_JAAR } from '../src/calc/params-officieel.js';
import { aangeboden } from './feed.js';
import { paginaVoorPost } from './pagina-bij.js';

const x = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const kort = (s, n) => (s.length <= n ? s : `${s.slice(0, n - 1).replace(/\s+\S*$/, '')}…`);
const plat = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
const BIJ = { 'per-gezin': '/toeslagen-met-kinderen/' };
// Verwijzingen die alleen op Instagram of Facebook kloppen
const ELDERS = /👉|👆|swipe|link in (de )?bio|\bbio\b|^www\./i;
const BLIJFT = ['rekenvoorbeeld', 'feit'];

/** Alles wat een pin mag worden: [{ id, titel, tekst, pad, beeld, tijd }], oudste eerst. */
export function pins(posts, { url, nu = Date.now(), jaar = NIEUWSTE_JAAR }) {
  const vast = BEELDEN.map((b) => ({ id: `beeld-${b.id}-${jaar}`, titel: b.naam, tekst: plat(b.bijschrift), pad: b.og[0] || BIJ[b.id] || '/toeslagen-mislopen/', beeld: `${url}${bestandVan(b, 'staand', 'jpg')}`, tijd: `${jaar - 1}-12-01T05:00:00Z` }));
  const los = aangeboden(posts, nu, 30).filter((b) => BLIJFT.includes(b.post.type)).map((b) => {
    const regels = b.post.caption.split('\n').map((r) => r.trim()).filter((r) => r && !r.startsWith('#') && !ELDERS.test(r));
    return { id: b.id, titel: regels[0].replace(/\s*[👇👉💪]+\s*$/u, ''), tekst: regels.slice(1).join(' '), pad: paginaVoorPost(b.post).pad, beeld: `${url}/social/${b.post.id}/facebook.jpg`, tijd: b.tijd };
  });
  return [...vast, ...los.reverse()];
}

export function pinterestFeed(posts, { url, nu = Date.now() }) {
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:media="http://search.yahoo.com/mrss/"><channel><title>ToeslagBuddy: toeslagen in beeld</title><link>${url}/</link><description>Plaatjes met bedragen, data en voorbeelden over toeslagen</description><language>nl</language>
${pins(posts, { url, nu }).map((p) => `<item><title>${x(kort(p.titel, 100))}</title><link>${x(`${url}${p.pad}?ref=pinterest&bericht=${p.id}`)}</link><guid isPermaLink="false">${x(p.id)}</guid><pubDate>${new Date(p.tijd).toUTCString()}</pubDate><description>${x(kort(p.tekst, 480))}</description><enclosure url="${x(p.beeld)}" type="image/jpeg" length="0"/><media:content url="${x(p.beeld)}" medium="image"/></item>`).join('\n')}
</channel></rss>
`;
}
