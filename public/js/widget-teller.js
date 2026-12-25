// Rekenhulp op een andere website: we tellen op welke website hij staat (alleen de domeinnaam)
// en hoe vaak hij wordt geopend en gebruikt. Niets over de bezoeker, geen cookies, niets op het
// apparaat. Een organisatie zet het uit met ?tellen=nee in de code.
import { CONFIG } from './config.js';
import { isRobot, schoonPad } from './teller.js';

/** De website waar de rekenhulp op staat, of null als we die niet moeten tellen. */
export function website({ verwijzer = '', voorouder = '', eigen = '' }) {
  let h = '';
  for (const u of [voorouder, verwijzer]) try { h ||= new URL(u).hostname.toLowerCase(); } catch { /* onbekend */ }
  h = h.replace(/^www\./, '');
  return /^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$/.test(h) && !/^[\d.]+$/.test(h) && h.length <= 80 && h !== eigen.replace(/^www\./, '') ? h : null;
}

export function startWidgetTeller({ url, sleutel }, w = window) {
  const p = schoonPad(w.location.pathname), b = website({ verwijzer: w.document.referrer, voorouder: w.location.ancestorOrigins?.[0], eigen: w.location.hostname });
  if (!url || !sleutel || !p || !b || w.top === w || isRobot(w.navigator) || new URLSearchParams(w.location.search).get('tellen') === 'nee') return;
  const stuur = (d) => {
    try {
      w.fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/tel_bezoek`, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { apikey: sleutel, 'Content-Type': 'application/json' }, body: JSON.stringify({ d }) }).catch(() => {});
    } catch { /* tellen mag niets breken */ }
  };
  let klaar = false;
  w.tbMeet = () => { if (!klaar) { klaar = true; stuur({ p, b, e: 'berekend' }); } };
  stuur({ p, b });
}

/** Via de WordPress-plugin geplaatst? Dan krijgen links naar ToeslagBuddy dat als herkomst mee. */
export const metHerkomst = (href, zoek) => (new URLSearchParams(zoek).get('via') === 'wordpress' ? href.replace(/([?&])ref=widget\b/, '$1ref=wordpress') : href);
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href*="ref=widget"]'); if (a) a.href = metHerkomst(a.href, location.search); }, true);

if (typeof window !== 'undefined') startWidgetTeller({ url: CONFIG.supabaseUrl, sleutel: CONFIG.supabaseAnonKey });
