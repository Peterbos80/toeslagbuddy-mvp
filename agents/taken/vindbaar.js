// Vindbaarheid, verdeeld over bestaande agents (geen nieuwe agent):
//   techniek.vindbaarheid  werkt alles op de live site wat zoekmachines nodig hebben?
//   cijfers.zoekdata       Search Console en Bing ophalen (stil zonder sleutel)
//   cijfers.bereik         groeidashboard: bereik, vindbaarheid, betrokkenheid, commercieel
//   groei.zoekkansen       gebruikt zoekKansen() en weeg() hieronder
import { iso, DAG } from '../kern.js';
import { q } from '../opslag.js';

const SITE = 'https://www.toeslagbuddy.nl';

// ── 1. De live site ──
const DOE_ZELF = {
  https: { wat: 'Zet “Enforce HTTPS” aan', waar: 'https://github.com/Peterbos80/toeslagbuddy-mvp/settings/pages', hoe: 'Vink “Enforce HTTPS” aan, onderaan bij “Custom domain”.', waarom: 'Nu bestaat elke pagina twee keer (http en https). Dat verdeelt je score in Google.' },
};
export async function vindbaarheid({ opslag, web, nu }) {
  if (!web) return { samenvatting: 'De live site is niet gecontroleerd: geen internet.', nieuw: 0 };
  const c = [], ok = (id, wat, goed, bewijs) => c.push({ id, wat, ok: goed, bewijs: String(bewijs).slice(0, 160) });
  const haal = async (url, o = {}) => { try { const r = await web(url, { redirect: 'manual', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'ToeslagBuddy-controle/1.0' }, ...o }); return { status: r.status, naar: r.headers?.get?.('location') || '', tekst: await r.text() }; } catch (e) { return { status: 0, naar: '', tekst: '', fout: e.name }; } };
  const [http, kaal, robots, kaart, stand, weg, agenda, feed] = await Promise.all(['http://www.toeslagbuddy.nl/', 'https://toeslagbuddy.nl/', `${SITE}/robots.txt`, `${SITE}/sitemap.xml`, `${SITE}/inhoud.json`, `${SITE}/bestaat-niet-${iso(nu)}/`, `${SITE}/agenda/toeslagen.ics`, `${SITE}/nieuws/feed.xml`].map((u) => haal(u)));
  if (!robots.status && !kaart.status) throw new Error('de live site is niet bereikbaar');
  ok('https', 'http stuurt door naar https', [301, 308].includes(http.status) && http.naar.startsWith('https://'), `status ${http.status}`);
  ok('www', 'Adres zonder www stuurt door', [301, 302, 308].includes(kaal.status) && /www\.toeslagbuddy\.nl/.test(kaal.naar), `status ${kaal.status}`);
  ok('robots', 'robots.txt laat zoekmachines toe', robots.status === 200 && /Sitemap: https:/.test(robots.tekst) && !/^Disallow: \/\s*$/m.test(robots.tekst), `status ${robots.status}`);
  const urls = [...kaart.tekst.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).filter((u) => u.startsWith(`${SITE}/`));
  ok('sitemap', 'Sitemap staat online', kaart.status === 200 && urls.length >= 50, `${urls.length} pagina's`);
  ok('404', 'Onbekend adres geeft een echte 404', weg.status === 404, `status ${weg.status}`);
  ok('verspreiding', 'Nieuwsfeed en betaalagenda staan online', feed.status === 200 && agenda.status === 200, `${feed.status} en ${agenda.status}`);
  const stuk = [], rij = urls.slice(0, 300);
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (rij.length) {
      const u = rij.shift(), r = await haal(u);
      if (r.status !== 200) stuk.push(`${new URL(u).pathname} (${r.status})`);
      else if (/<meta name="robots" content="[^"]*noindex/.test(r.tekst)) stuk.push(`${new URL(u).pathname} (noindex)`);
      else if (!r.tekst.includes(`rel="canonical" href="${u}"`)) stuk.push(`${new URL(u).pathname} (canonical)`);
    }
  }));
  ok('paginas', 'Alle pagina\'s bereikbaar en indexeerbaar', urls.length > 0 && !stuk.length, stuk.length ? stuk.slice(0, 4).join(', ') : `${urls.length} van ${urls.length}`);
  let inhoud = null; try { inhoud = JSON.parse(stand.tekst); } catch { /* geen stand */ }
  const vorigeWeek = iso(nu - 7 * DAG);
  const nieuw = Object.entries(inhoud?.datums || {}).filter(([, d]) => d >= vorigeWeek).map(([p]) => p);
  const vorige = await opslag.geheugen('vindbaar', {});
  const bekend = new Set(vorige.paginas || []), paginas = urls.map((u) => new URL(u).pathname);
  const erbij = bekend.size ? paginas.filter((p) => !bekend.has(p)) : [];
  const gepubliceerd = [...(vorige.gepubliceerd || []).filter((x) => x.dag >= iso(nu - 28 * DAG)), ...erbij.map((pagina) => ({ pagina, dag: iso(nu) }))];
  const mis = c.filter((x) => !x.ok), zelf = mis.filter((x) => DOE_ZELF[x.id]).map((x) => DOE_ZELF[x.id]);
  await opslag.onthoud('vindbaar', { op: iso(nu), controles: c, zelf, paginas, gepubliceerd, bijgewerkt: nieuw });
  return {
    samenvatting: `${c.length - mis.length} van ${c.length} controles op de live site goed.${mis.length ? ` Niet goed: ${mis.map((x) => `${x.wat.toLowerCase()} (${x.bewijs})`).join('; ')}.` : ''}`, nieuw: mis.length + erbij.length, bronnen: [SITE],
    metingen: [{ dag: iso(nu), maat: 'paginas_online', waarde: urls.length, bron: 'sitemap', soort: 'meting' }],
    vervolg: mis.filter((x) => !DOE_ZELF[x.id]).slice(0, 2).map((x) => ({ sleutel: `vindbaar:${x.id}`, soort: 'techniek.vindbaarheid', agent: 'techniek', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: `Herstel: ${x.wat.toLowerCase()}`, reden: x.bewijs } })),
  };
}

// ── 2. Zoekcijfers ──
const som = (l, k) => l.reduce((a, r) => a + Number(r[k] || 0), 0);
const kopie = (b) => ({ klikken: som(b.dagen, 'klikken'), vertoningen: som(b.dagen, 'vertoningen'), klikkenVoor: som(b.paginas, 'klikken_voor'), vertoningenVoor: som(b.paginas, 'vertoningen_voor'), positie: b.dagen.some((d) => d.positie) ? Math.round((b.dagen.reduce((a, d) => a + (d.positie || 0) * d.vertoningen, 0) / Math.max(1, som(b.dagen, 'vertoningen'))) * 10) / 10 : null });
export async function zoekdata({ opslag, zoekbron, nu }) {
  const vorige = await opslag.geheugen('zoekdata', {}), vindbaar = await opslag.geheugen('vindbaar', {});
  const uit = { op: iso(nu), index: vorige.index || null }, m = [], fout = [], ontbreekt = [];
  for (const bron of ['google', 'bing']) {
    const naam = bron === 'google' ? 'Google Search Console' : 'Bing Webmaster Tools';
    // De indexstatus per pagina vragen we één keer per week
    const metIndex = bron === 'google' && (!vorige.index?.op || vorige.index.op <= iso(nu - 7 * DAG));
    let b = null;
    try { b = await zoekbron?.[bron]?.({ nu, paginas: (vindbaar.paginas || []).slice(0, 200), metIndex }); } catch (e) { fout.push(`${naam}: ${String(e.message).slice(0, 100)}`); uit[bron] = vorige[bron] ? { ...vorige[bron], fout: true } : null; continue; }
    if (!b) { ontbreekt.push(naam); uit[bron] = null; continue; }
    uit[bron] = { ...kopie(b), sinds: vorige[bron]?.sinds || iso(nu), sitemaps: b.sitemaps, ...(bron === 'bing' ? { index: b.index } : {}), ...(b.ai ? { ai: { klikken: som(b.ai, 'klikken'), vertoningen: som(b.ai, 'vertoningen'), paginas: b.ai.sort((a, c) => c.vertoningen - a.vertoningen).slice(0, 5) } } : {}) };
    if (bron === 'google' && b.index) uit.index = { op: iso(nu), totaal: b.index.length, goed: b.index.filter((x) => x.ok).length, niet: b.index.filter((x) => x.ok === false).map(({ pagina, status, gezien }) => ({ pagina, status, gezien })).slice(0, 60) };
    for (const d of b.dagen) m.push({ dag: d.dag, maat: 'zoek_klikken', kanaal: bron, waarde: d.klikken, bron: naam, soort: 'meting' }, { dag: d.dag, maat: 'zoek_vertoningen', kanaal: bron, waarde: d.vertoningen, bron: naam, soort: 'meting' });
    const rijen = [...b.vragen.slice(0, 2000), ...b.paginas.slice(0, 500).map((p) => ({ ...p, zoekvraag: '' }))];
    await opslag.sql(`delete from agents.zoekvragen where bron = ${q(bron)}`);
    for (let i = 0; i < rijen.length; i += 250) await opslag.sql(`insert into agents.zoekvragen (bron, zoekvraag, pagina, klikken, vertoningen, positie, klikken_voor, vertoningen_voor) values ${rijen.slice(i, i + 250).map((r) => `(${q(bron)}, ${q(r.zoekvraag)}, ${q(r.pagina)}, ${Number(r.klikken) || 0}, ${Number(r.vertoningen) || 0}, ${r.positie === null ? 'null' : Number(r.positie) || 0}, ${Number(r.klikken_voor) || 0}, ${Number(r.vertoningen_voor) || 0})`).join(', ')} on conflict do nothing`);
  }
  await opslag.onthoud('zoekdata', uit);
  const delen = ['google', 'bing'].filter((b) => uit[b] && !uit[b].fout);
  return {
    samenvatting: `${delen.length ? `Zoekcijfers gelezen van ${delen.join(' en ')}.` : 'Nog geen zoekcijfers.'}${ontbreekt.length ? ` Sleutel ontbreekt: ${ontbreekt.join(', ')}.` : ''}${uit.index ? ` In Google: ${uit.index.goed} van ${uit.index.totaal} pagina's.` : ''}`,
    nieuw: delen.length, metingen: m, let_op: fout.join('; '),
  };
}

// ── 3. Kansen uit zoekcijfers, gewogen op zeven punten ──
// Wat een plek gemiddeld aan kliks oplevert: aanname, bewust voorzichtig. Alleen gebruikt om
// pagina's te vinden die er ver onder zitten.
const VERWACHT = [0.2, 0.11, 0.07, 0.05, 0.04, 0.03, 0.025, 0.02, 0.018, 0.015];
const COMMERCIEEL = /energie|stroom|gas|zorgverzeker|overstap|premie|internet|mobiel|laadpaal|batterij|eigen risico|opvang/;
const RELEVANT = /toeslag|zorg|huur|kindgebonden|kinderbijslag|kinderopvang|inkomen|vermogen|energie|gemeente|bijstand|aow|subsidie|terugbetal|brief|bezwaar|premie|noodfonds|salder|laadpaal|allowance|benefit/;

/** Zeven criteria (0-1) → 0-100. Elk criterium is terug te zien, zodat een keuze uit te leggen is. */
export function weeg(k) {
  const v = Math.min(1, Math.log10(1 + (k.vertoningen || 0)) / 3.5), p = k.positie ?? 30, tekst = `${k.zoekvraag || ''} ${k.pagina || ''}`.toLowerCase();
  const c = {
    vraag: v, relevantie: RELEVANT.test(tekst) ? 1 : 0.4, concurrentie: p <= 10 ? 0.9 : p <= 20 ? 0.6 : 0.3, bereik: k.soort === 'bijna' ? 0.9 : k.soort === 'klikt-weinig' ? 0.8 : k.soort === 'verliest' ? 0.7 : 0.6,
    commercieel: COMMERCIEEL.test(tekst) ? 1 : 0.5, betrouwbaar: k.pagina ? 1 : 0.6, onderhoud: k.pagina ? 0.9 : 0.5,
  };
  const gewicht = { vraag: 25, relevantie: 20, concurrentie: 10, bereik: 20, commercieel: 10, betrouwbaar: 10, onderhoud: 5 };
  return { score: Math.round(Object.entries(gewicht).reduce((a, [n, g]) => a + g * c[n], 0)), criteria: c };
}

export function zoekKansen(rijen) {
  const uit = [];
  for (const r of rijen) {
    const x = { ...r, positie: r.positie === null ? null : Number(r.positie) }, naam = x.zoekvraag ? `“${x.zoekvraag}”` : x.pagina;
    if (!x.zoekvraag) {
      if (x.klikken_voor >= 20 && x.klikken < x.klikken_voor * 0.7) uit.push({ ...x, soort: 'verliest', titel: `${x.pagina} verliest bezoek uit ${x.bron === 'google' ? 'Google' : 'Bing'}: controleer de tekst en de concurrenten`, openbaar: 'minder klikken dan de vier weken ervoor', reden: `${x.klikken} klikken, was ${x.klikken_voor}` });
      continue;
    }
    const ctr = x.klikken / Math.max(1, x.vertoningen);
    if (x.vertoningen >= 100 && x.positie && x.positie <= 10 && ctr < VERWACHT[Math.max(0, Math.round(x.positie) - 1)] / 2) uit.push({ ...x, soort: 'klikt-weinig', titel: `Maak titel en omschrijving van ${x.pagina} beter voor ${naam}`, openbaar: 'wordt goed getoond maar weinig aangeklikt', reden: `${x.vertoningen} keer getoond op plek ${x.positie}, ${x.klikken} klikken` });
    else if (x.vertoningen >= 50 && x.positie > 7.5 && x.positie <= 20) uit.push({ ...x, soort: 'bijna', titel: `Beantwoord ${naam} duidelijker op ${x.pagina} en link ernaartoe`, openbaar: 'staat net buiten de eerste plekken', reden: `plek ${x.positie}, ${x.vertoningen} keer getoond` });
    else if (x.vertoningen >= 30 && !x.vertoningen_voor) uit.push({ ...x, soort: 'nieuw', titel: `Nieuwe zoekvraag ${naam}: past ${x.pagina} er echt bij?`, openbaar: 'nieuwe zoekvraag', reden: `${x.vertoningen} keer getoond, eerder nooit` });
  }
  return uit.map((k) => ({ ...k, ...weeg(k) })).sort((a, b) => b.score - a.score);
}

// ── 4. Groeidashboard ──
const GROEP = [['ai', 'AI-zoekmachines', /^(chatgpt|perplexity|gemini|copilot|claude)$/], ['zoeken', 'Zoekmachines', /^(google|bing|duckduckgo|ecosia)$/], ['social', 'Sociale media', /^(instagram|facebook|youtube|tiktok|linkedin|x|reddit|pinterest)$/], ['terug', 'Herinnering, agenda en delen', /^(mail|herinnering|brevo|agenda|whatsapp|deel|spiekbriefje)$/], ['eigen', 'Rekenhulp op andere sites', /^(widget|wordpress)$/], ['direct', 'Direct', /^direct$/], ['sites', 'Andere websites', /\./]];
export const groepVan = (naam) => GROEP.find(([, , re]) => re.test(naam))?.[0] || 'overig';

/** De ToeslagenRadar van begin tot eind, per vraag: waar stoppen mensen, en ontdekt iemand iets nieuws? */
export function radarTrechter(paginas, daden, kanaal = []) {
  const som = (l, f) => l.filter((r) => r.p === 'nu' && f(r)).reduce((a, r) => a + Number(r.n), 0);
  const d = (re) => som(daden, (r) => re.test(r.naam));
  // Per kanaal alleen wie op de Radar zelf binnenkwam: onderweg onthouden we niets
  const via = (soort) => GROEP.map(([id, naam]) => ({ id, naam, n: kanaal.filter((r) => r.pagina === soort && groepVan(r.naam) === id).reduce((a, r) => a + Number(r.n), 0) }));
  const kansen = Object.fromEntries(via('/radar-kans/').map((g) => [g.id, g.n]));
  const vanaf = {}; for (const r of daden) if (r.p === 'nu' && r.naam === 'funnel-naar-radar' && r.pagina !== '/toeslagenradar/') vanaf[r.pagina] = (vanaf[r.pagina] || 0) + Number(r.n);
  const begonnen = d(/^start-radar$/), klaar = d(/^radar-klaar$/);
  const stappen = [1, 2, 3, 4, 5, 6].map((n) => ({ vraag: n, door: d(new RegExp(`^radar-stap-${n}$`)) }));
  // Uitval per vraag, pas bij genoeg mensen: van wie er was, ging dit deel niet verder
  const uitval = stappen.map((s, i) => { const er = i ? stappen[i - 1].door : begonnen; return { vraag: s.vraag, weg: er >= 30 ? Math.max(0, Math.round((1 - s.door / er) * 1000) / 1000) : null }; });
  const grootste = uitval.filter((u) => u.weg !== null).sort((a, b) => b.weg - a.weg)[0] || null;
  return {
    bekeken: som(paginas, (r) => r.naam === '/toeslagenradar/'), begonnen, stappen, klaar, kans: d(/^radar-kans$/),
    verder: d(/^radar-(verder|aanvraag)-/), terug: d(/^radar-terug$/), hercheck: d(/^radar-hercheck$/), bewaard: d(/^radar-(bewaard|agenda)$/), gedeeld: d(/^radar-(gedeeld|gekopieerd)$/),
    besparen: d(/^radar-verder-besparen$/), kanalen: via('/radar-klaar/').filter((g) => g.n).map((g) => ({ naam: g.naam, klaar: g.n, kans: kansen[g.id] || 0 })),
    vanaf: Object.entries(vanaf).map(([pagina, n]) => ({ pagina, n })).sort((a, b) => b.n - a.n).slice(0, 8), grootste, // de Radar zelf heeft geen partnerlinks; die staan op /besparen/
  };
}

/** Welke foto of welk plaatje zet mensen aan tot een volgende stap? Een percentage pas vanaf 100 keer gezien. */
export function beeldScore(daden) {
  const per = {};
  for (const r of daden) { const m = r.p === 'nu' && r.naam.match(/^beeld-(gezien|klik|deel|code)-(.+)$/); if (m) (per[m[2]] ||= { beeld: m[2], gezien: 0, klik: 0, deel: 0, code: 0 })[m[1]] += Number(r.n); }
  return Object.values(per).map((b) => ({ ...b, deelKlik: b.gezien >= 100 ? Math.round((Math.min(b.klik, b.gezien) / b.gezien) * 1000) / 1000 : null })).sort((a, b) => b.klik - a.klik || b.gezien - a.gezien);
}

/** Een foto die vaak gezien is maar minder dan half zo goed werkt als de beste, moet anders. Eén tegelijk. */
export function zwakBeeld(score) {
  const l = score.filter((b) => b.beeld.startsWith('foto-') && b.gezien >= 300 && b.deelKlik !== null), best = Math.max(0, ...l.map((b) => b.deelKlik));
  return l.length >= 3 ? l.filter((b) => b.deelKlik < best / 2).sort((a, b) => a.deelKlik - b.deelKlik)[0] || null : null;
}

export async function bereik({ opslag, nu }) {
  const s = opslag.sql, T = `from agents.teller where dag > current_date - 56`, P = `case when dag > current_date - 28 then 'nu' else 'voor' end`;
  const [paginas, bronnen, daden, kanaal, omzet] = [
    await s(`select naam, ${P} as p, sum(aantal)::int as n ${T} and soort = 'pagina' group by 1, 2`),
    await s(`select naam, ${P} as p, sum(aantal)::int as n ${T} and soort = 'bron' group by 1, 2`),
    await s(`select naam, pagina, ${P} as p, sum(aantal)::int as n ${T} and soort = 'gebeurtenis' and (naam ~ '^(start-|partner-|agenda-|herinner|gelezen$|snelheid-|radar-|beeld-|funnel-naar-radar$)') group by 1, 2, 3`),
    await s(`select naam, pagina, sum(aantal)::int as n from agents.teller where dag > current_date - 28 and soort = 'kanaal' group by 1, 2`),
    (await s(`select coalesce(sum(waarde) filter (where maat = 'commissie' and dag > current_date - 28), 0)::float as nu, coalesce(sum(waarde) filter (where maat = 'commissie' and dag <= current_date - 28), 0)::float as voor, coalesce(sum(waarde) filter (where maat = 'conversies' and dag > current_date - 28), 0)::int as conversies from agents.metingen where dag > current_date - 56`))[0],
  ];
  const dagen = Number((await s(`select count(distinct dag)::int as n from agents.teller where dag > current_date - 56`))[0].n), vol = dagen >= 50;
  const z = await opslag.geheugen('zoekdata', {}), v = await opslag.geheugen('vindbaar', {});
  const tel = (l, p, f = () => true) => l.filter((r) => r.p === p && f(r)).reduce((a, r) => a + Number(r.n), 0);
  const paar = (l, f) => ({ nu: tel(l, 'nu', f), voor: vol ? tel(l, 'voor', f) : null });
  const top10 = (await s(`select count(distinct zoekvraag)::int as n from agents.zoekvragen where zoekvraag <> '' and positie <= 10`))[0].n;
  const zoekt = (k) => { const b = [z.google, z.bing].filter(Boolean); return b.length ? { nu: b.reduce((a, x) => a + x[k], 0), voor: b.reduce((a, x) => a + (x[`${k}Voor`] || 0), 0) } : null; };
  const bezoek = paar(bronnen), weergaven = paar(paginas), starten = paar(daden, (r) => r.naam.startsWith('start-')), partner = paar(daden, (r) => r.naam.startsWith('partner-'));
  const groepen = GROEP.map(([id, naam]) => ({ id, naam, ...paar(bronnen, (r) => groepVan(r.naam) === id), rekent: kanaal.filter((r) => r.pagina === '/rekenhulp/' && groepVan(r.naam) === id).reduce((a, r) => a + Number(r.n), 0), partner: kanaal.filter((r) => r.pagina === '/partner/' && groepVan(r.naam) === id).reduce((a, r) => a + Number(r.n), 0) })).filter((g) => g.nu || g.voor);
  const per = {}; for (const r of paginas) (per[r.naam] ||= { pagina: r.naam, nu: 0, voor: 0 })[r.p] += Number(r.n);
  const lijst = Object.values(per), groeit = vol ? lijst.filter((p) => p.nu >= 20 && p.nu > p.voor * 1.3).sort((a, b) => (b.nu - b.voor) - (a.nu - a.voor)).slice(0, 5) : [], daalt = vol ? lijst.filter((p) => p.voor >= 20 && p.nu < p.voor * 0.7).sort((a, b) => (a.nu - a.voor) - (b.nu - b.voor)).slice(0, 5) : [];
  const gezien = new Set((await opslag.geheugen('bereik', {})).sites || []), sites = [...new Set(bronnen.filter((r) => groepVan(r.naam) === 'sites').map((r) => r.naam))];
  const nieuweSites = gezien.size ? sites.filter((x) => !gezien.has(x)) : [];
  const snel = daden.filter((r) => r.naam.startsWith('snelheid-') && r.p === 'nu'), snelN = snel.reduce((a, r) => a + Number(r.n), 0);
  const perPagina = Object.values(daden.filter((r) => r.naam.startsWith('partner-') && r.p === 'nu').reduce((a, r) => { (a[r.pagina] ||= { pagina: r.pagina, n: 0 }).n += Number(r.n); return a; }, {})).sort((a, b) => b.n - a.n).slice(0, 5);
  const vragen = (await s(`select zoekvraag, pagina, vertoningen, klikken, positie::float as positie from agents.zoekvragen where zoekvraag <> '' and vertoningen_voor = 0 order by vertoningen desc limit 5`));
  const d = {
    op: iso(nu), dagen, vergelijken: vol,
    bereik: { vertoningen: zoekt('vertoningen'), bezoek, sites: sites.length, nieuweSites, social: paar(bronnen, (r) => groepVan(r.naam) === 'social') },
    vindbaar: { klikken: zoekt('klikken'), positie: z.google?.positie ?? null, top10: z.google || z.bing ? top10 : null, index: z.index ? { goed: z.index.goed, totaal: z.index.totaal, niet: z.index.niet.slice(0, 10) } : null, bingIndex: z.bing?.index?.aantal ?? null, ai: paar(bronnen, (r) => groepVan(r.naam) === 'ai'), aiGoogle: z.google?.ai ? { vertoningen: z.google.ai.vertoningen, klikken: z.google.ai.klikken } : null, controles: v.controles ? { goed: v.controles.filter((x) => x.ok).length, totaal: v.controles.length } : null },
    betrokken: { weergaven, perBezoek: bezoek.nu ? Math.round((weergaven.nu / bezoek.nu) * 10) / 10 : null, gelezen: paar(daden, (r) => r.naam === 'gelezen'), starten, terug: paar(bronnen, (r) => groepVan(r.naam) === 'terug'), agenda: paar(daden, (r) => r.naam.startsWith('agenda-')), snel: snelN >= 20 ? Math.round((snel.filter((r) => r.naam === 'snelheid-goed').reduce((a, r) => a + Number(r.n), 0) / snelN) * 100) / 100 : null },
    radar: radarTrechter(paginas, daden, kanaal), beelden: beeldScore(daden),
    commercieel: { partner, conversies: omzet.conversies, commissie: { nu: Math.round(omzet.nu * 100) / 100, voor: Math.round(omzet.voor * 100) / 100 }, perPagina },
    groepen, groeit, daalt, vragen, sites: [...new Set([...gezien, ...sites])].slice(-500), gepubliceerd: (v.gepubliceerd || []).filter((x) => x.dag > iso(nu - 7 * DAG)).map((x) => x.pagina), bijgewerkt: v.bijgewerkt || [], zelf: [...(v.zelf || []), ...ZELF_SLEUTELS.filter((x) => !z[x.bron]).map(({ bron, ...x }) => x)],
  };
  await opslag.onthoud('bereik', d);
  const zwak = zwakBeeld(d.beelden);
  const vervolg = zwak ? [{ sleutel: `beeld:${zwak.beeld}:${iso(nu).slice(0, 7)}`, soort: 'cijfers.beeld', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 4, invoer: { titel: `Probeer een andere foto of vraag voor ${zwak.beeld}`, reden: `${Math.round(zwak.deelKlik * 1000) / 10}% van de kijkers gebruikt de knop, de beste foto haalt meer dan twee keer zoveel (docs/beeldstrategie.md)` } }] : [];
  return { samenvatting: `${bezoek.nu} bezoeken in 28 dagen; ${groepen.filter((g) => g.nu).map((g) => `${g.naam.toLowerCase()} ${g.nu}`).join(', ') || 'nog geen herkomst bekend'}.${nieuweSites.length ? ` Nieuwe websites die naar ons linken: ${nieuweSites.length}.` : ''}`, nieuw: nieuweSites.length + groeit.length, vervolg };
}

// Wat alleen de eigenaar kan: een sleutel maken in zijn eigen account
const ZELF_SLEUTELS = [
  { bron: 'google', wat: 'Koppel Google Search Console', waar: 'https://github.com/Peterbos80/toeslagbuddy-mvp/blob/claude/toeslagbuddy-mvp/docs/vindbaarheid-doe-dit-zelf.md', hoe: 'Volg stap 3 in de uitleg (±10 minuten).', waarom: 'Dan zien de agents op welke zoekvragen je getoond wordt en welke pagina\'s nog niet in Google staan.' },
  { bron: 'bing', wat: 'Koppel Bing Webmaster Tools', waar: 'https://github.com/Peterbos80/toeslagbuddy-mvp/blob/claude/toeslagbuddy-mvp/docs/vindbaarheid-doe-dit-zelf.md', hoe: 'Volg stap 2 in de uitleg (±2 minuten).', waarom: 'Bing is ook de bron van Copilot, en laat zien op welke zoekvragen je getoond wordt.' },
];
