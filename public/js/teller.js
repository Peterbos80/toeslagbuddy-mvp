// Eigen bezoekersteller: alleen aantallen per dag in onze eigen database (Supabase, EU).
// Geen cookies, niets op het apparaat, geen herkenning. Er gaat nooit iets mee dat iemand
// invult: alleen de pagina, waar iemand vandaan komt, telefoon of computer, en vaste namen
// van gebeurtenissen (dezelfde die ook de statistieken gebruiken).
const BEKEND = [
  [/(^|\.)gemini\.google\./, 'gemini'], [/(^|\.)google\./, 'google'], [/(^|\.)bing\.com$/, 'bing'], [/(^|\.)duckduckgo\.com$/, 'duckduckgo'], [/(^|\.)ecosia\.org$/, 'ecosia'],
  [/(^|\.)(chatgpt|openai)\.com$/, 'chatgpt'], [/(^|\.)perplexity\.ai$/, 'perplexity'], [/(^|\.)copilot\.microsoft\.com$/, 'copilot'], [/(^|\.)claude\.ai$/, 'claude'],
  [/(^|\.)facebook\.com$/, 'facebook'], [/(^|\.)instagram\.com$/, 'instagram'], [/(^|\.)linkedin\.com$|^lnkd\.in$/, 'linkedin'], [/(^|\.)(whatsapp\.com|wa\.me)$/, 'whatsapp'], [/^t\.co$|(^|\.)x\.com$/, 'x'], [/(^|\.)reddit\.com$/, 'reddit'],
  [/(^|\.)pinterest\.(com|nl|de|fr|co\.uk)$|^pin\.it$/, 'pinterest'], [/(^|\.)youtube\.com$|^youtu\.be$/, 'youtube'], [/(^|\.)tiktok\.com$/, 'tiktok'],
];

/** Waar komt iemand vandaan? null = geen nieuw bezoek (doorgeklikt binnen de site, ververst of terug). */
export function bronVan({ verwijzer = '', zoek = '', host = '', soort = 'navigate' }) {
  if (soort === 'reload' || soort === 'back_forward') return null;
  const q = new URLSearchParams(zoek);
  const label = (q.get('ref') || q.get('utm_source') || '').toLowerCase();
  let h = '';
  try { h = new URL(verwijzer).hostname.toLowerCase(); } catch { /* geen verwijzer */ }
  if (h && h === host) return null;
  if (/^[a-z][a-z-]{1,19}$/.test(label)) return label;
  if (!h) return 'direct';
  return BEKEND.find(([re]) => re.test(h))?.[1] || h.replace(/^www\./, '').replace(/[^a-z0-9.-]/g, '').slice(0, 60) || 'direct';
}

/** Een robot die zich bekendmaakt (zoekmachines, AI, voorvertoningen, snelheidstests) of een testbrowser. Cubot is een telefoonmerk. */
export const isRobot = (n) => !!n.webdriver || /bot\b|bot[/;_-]|crawl|spider|slurp|headless|lighthouse|pagespeed|google-inspectiontool|googleother|mediapartners|externalhit|externalagent|bingpreview|prerender|phantomjs|puppeteer|playwright|pingdom|uptime|gptbot|chatgpt-user|claude-user|perplexity-user/i.test(String(n.userAgent || '').replace(/cubot/gi, ''));

// Wie niet wil meetellen (of de eigenaar zelf), zet dat op zijn eigen apparaat aan: /privacy/#niet-meetellen.
// Een IP-adres is daarvoor onbruikbaar: dat slaan we niet op, en op een telefoon wisselt het steeds.
const UIT = 'tb-niet-meetellen';
export const teltNiet = (w = window) => { try { return w.localStorage.getItem(UIT) === 'ja'; } catch { return false; } };
export function zetMeetellen(aan, w = window) {
  try {
    // skipgc is de naam die de statistiekdienst GoatCounter zelf gebruikt voor 'dit apparaat niet'
    for (const [k, v] of [[UIT, 'ja'], ['skipgc', 't']]) if (aan) w.localStorage.removeItem(k); else w.localStorage.setItem(k, v);
    return true;
  } catch { return false; }
}

export const schoonPad = (pad) => (String(pad).toLowerCase().replace(/index\.html$/, '').match(/^\/[a-z0-9/-]{0,90}$/) || [null])[0];

/** Luister mee met de bestaande tellingen, ook als de statistiekdienst (nog) niet geladen is. */
export function haakIn(w, stuur) {
  const gc = (w.goatcounter ||= {});
  let echt = gc.count;
  const count = (v, ...rest) => {
    if (v?.event && v.path) stuur(String(v.path));
    return echt?.call(gc, v, ...rest);
  };
  Object.defineProperty(gc, 'count', { configurable: true, enumerable: true, get: () => count, set: (f) => { echt = f; } });
}

/** Via welk eigen bericht kwam iemand binnen (?bericht=…)? Alleen de vorm van onze eigen berichten telt, naam plus datum of jaar, dus nooit vrije tekst. */
export const berichtUit = (zoek) => (new URLSearchParams(zoek).get('bericht') || '').match(/^[a-z][a-z0-9-]{1,60}-20\d\d(-\d\d-\d\d)?(-[a-z])?$/)?.[0] || '';

/** Een echte fout in onze eigen code, met de naam van het bestand. Een browsermelding zonder fout (zoals 'ResizeObserver loop', door een advertentie die van formaat verandert) draagt ook ons adres, maar telt niet. Een fout op het adres van de pagina zelf ook niet: onze pagina's hebben geen los script (test/teller-fouten.test.js), dus die code komt van een uitbreiding of een app met een eigen browser. */
export function foutNaam(e, eigen) {
  const f = String(e.filename || '');
  const bestand = e.error && f.startsWith(`${eigen}/`) && f.slice(eigen.length).match(/^\/js\/([a-z0-9-]{1,40})\.js/);
  return bestand ? `fout-in-${bestand[1]}` : null;
}

// Waar iemand het echt regelt. Alleen de naam van de instantie telt, nooit welke link of wat er is ingevuld.
const OFFICIEEL = [['toeslagen', /(^|\.)toeslagen\.nl$/], ['belastingdienst', /(^|\.)belastingdienst\.nl$/], ['svb', /(^|\.)svb\.nl$/], ['duo', /(^|\.)duo\.nl$/], ['uwv', /(^|\.)uwv\.nl$/], ['cak', /(^|\.)hetcak\.nl$/], ['noodfonds', /(^|\.)noodfondsenergie\.nl$/], ['rvo', /(^|\.)rvo\.nl$/]];
export function officieelNaar(href) {
  let host;
  try { host = new URL(href).hostname; } catch { return null; }
  const o = OFFICIEEL.find(([, re]) => re.test(host));
  return o ? `naar-${o[0]}` : null;
}

// Zes signalen om de site te verbeteren, elk hoogstens één keer per pagina: een rekenhulp
// begonnen, naar de officiële instantie, echt gelezen, een partnerlink in beeld, laadsnelheid (LCP) en een fout in onze eigen code.
function extra(w, meld) {
  const d = w.document, gemeld = new Set();
  const een = (naam) => { if (!gemeld.has(naam)) { gemeld.add(naam); meld(naam); } };
  if (d.querySelector('[data-niet-gevonden]')) return een('niet-gevonden');
  d.addEventListener('input', (e) => { const c = e.target.closest?.('form[data-calc]')?.dataset.calc; if (c) een(`start-${c.toLowerCase()}`); });
  // Op de pagina voor hulpverleners tellen we niet waar iemand op klikt (staat zo in de privacyverklaring)
  if (!w.location.pathname.startsWith('/hulpverleners/')) d.addEventListener('click', (e) => { const n = officieelNaar(e.target.closest?.('a[href^="http"]')?.href); if (n) een(n); });
  w.addEventListener('error', (e) => { const f = foutNaam(e, w.location.origin); if (f) { een('fout-script'); een(f); } });
  // Gelezen = een halve minuut in beeld én voorbij de helft van de pagina
  let tijd = 0, diep = false;
  w.addEventListener('scroll', () => { diep ||= w.scrollY + w.innerHeight > d.documentElement.scrollHeight / 2; }, { passive: true });
  const klok = w.setInterval(() => {
    if (d.visibilityState !== 'visible') return;
    if (++tijd >= 30 && diep) een('gelezen');
    // Zag iemand de partnerlink wel? Anders zegt 'niemand klikt' niets. Ook als hij pas na een berekening verschijnt
    for (const p of gemeld.has('partnerplek-gezien') ? [] : d.querySelectorAll('[data-partner]')) { const r = p.getBoundingClientRect(); if (r.height && r.top < w.innerHeight * 0.8 && r.bottom > 0) een('partnerplek-gezien'); }
    if (tijd > 900 || (gemeld.has('gelezen') && gemeld.has('partnerplek-gezien'))) w.clearInterval(klok);
  }, 1000);
  let lcp = 0;
  try { new w.PerformanceObserver((l) => { for (const x of l.getEntries()) lcp = x.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch { /* oude browser */ }
  d.addEventListener('visibilitychange', () => { if (d.visibilityState === 'hidden' && lcp) een(`snelheid-${lcp <= 2500 ? 'goed' : lcp <= 4000 ? 'matig' : 'slecht'}`); });
}

export function startTeller({ url, sleutel }, w = window) {
  const pagina = schoonPad(w.location.pathname);
  // Robots en testen niet meetellen; /beheer/ is geen bezoek
  if (!url || !sleutel || !pagina || isRobot(w.navigator) || pagina.startsWith('/beheer/') || teltNiet(w) || w.location.hash === '#niet-meetellen') return;
  const stuur = (d) => {
    try {
      w.fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/tel_bezoek`, { method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer', headers: { apikey: sleutel, 'Content-Type': 'application/json' }, body: JSON.stringify({ d }) }).catch(() => {});
    } catch { /* tellen mag niets breken */ }
  };
  // Alleen op de pagina waar iemand binnenkomt weten we het kanaal; er wordt niets onthouden
  const kanaal = bronVan({ verwijzer: w.document.referrer, zoek: w.location.search, host: w.location.hostname, soort: w.performance.getEntriesByType?.('navigation')[0]?.type });
  const bericht = kanaal && berichtUit(w.location.search);
  const daad = (e) => stuur({ p: pagina, e, ...(kanaal && /^(partner-|start-|radar-klaar$|radar-kans$|code-gekopieerd$)/.test(e) ? { b: kanaal } : {}) });
  haakIn(w, (naam) => daad(naam.toLowerCase().replace(/[^a-z0-9/-]/g, '-').slice(0, 98)));
  const bekeken = () => {
    stuur({ p: pagina, ...(kanaal ? { b: kanaal, a: w.matchMedia('(max-width: 760px)').matches ? 'm' : 'c' } : {}) });
    if (bericht) daad(`bericht-${bericht}`);
  };
  extra(w, daad);
  // Knoppen met een vaste naam in de pagina zelf (data-ev), zoals 'Begin gratis' bij het CRM
  w.document.addEventListener('click', (e) => { const n = e.target.closest?.('[data-ev]')?.dataset.ev; if (/^[a-z][a-z0-9-]{1,60}$/.test(n || '')) daad(n); }, { capture: true });
  if (w.document.prerendering) w.document.addEventListener('prerenderingchange', bekeken, { once: true });
  else bekeken();
}
