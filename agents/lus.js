// De zelfverbeterende lus: kiezen, meten, leren en de eigen werkwijze bijstellen.
// Pure functies, zonder netwerk of database (test/lus.test.js). Uitleg: docs/agents.md.
import { uitslag } from './taken/groei.js';

const rond = (x, n = 100) => Math.round(x * n) / n;
const klem = (x, laag, hoog) => Math.min(hoog, Math.max(laag, x));

// ── Grenzen: wat de lus nooit zelf verandert ──────────────────────────────
// Rekenregels, officiële bedragen, privacy, veiligheid, geld, database, tests en zijn eigen
// regels vallen erbuiten. Zo kan de lus zichzelf geen ruimere bevoegdheden geven.
const MAG_WIJZIGEN = [/^src\/site\/(?!juridisch)[\w.-]+\.(js|css)$/, /^src\/i18n\/[\w.-]+\.js$/, /^public\/js\/[\w.-]+\.js$/, /^public\/css\/[\w.-]+\.css$/, /^public\/img\//, /^data\/agents\/(klaar|aanpakken)\.json$/, /^test\/e2e\/[\w.-]+\.js$/, /^test\/[\w.-]+\.test\.js$/, /^docs\/backlog\.md$/];
const NOOIT = [/^public\/js\/(teller|config|supabase|kluis|pro-server|familie-opslag)[\w.-]*\.js$/, /^test\/(veiligheid|agents|lus|csv-privacy|officieel)/];
/** Bestanden die buiten de grenzen van de lus vallen (leeg = binnen de grenzen). */
export const buitenGrens = (bestanden) => bestanden.filter((b) => !MAG_WIJZIGEN.some((re) => re.test(b)) || NOOIT.some((re) => re.test(b)));

// ── Drempels uit eigen metingen ───────────────────────────────────────────
export const STANDAARD = { afmaken: 0.5, starten: 0.2, partner: 0.01, gelezen: 0.25 };
const DEEL = { afmaken: (r) => [r.berekend, r.gestart], starten: (r) => [r.gestart, r.bekeken], partner: (r) => [r.partner, r.bekeken], gelezen: (r) => [r.gelezen, r.bekeken] };
const TELT = { afmaken: (r) => r.rekenhulp, starten: (r) => r.rekenhulp, partner: (r) => r.partnerplek, gelezen: (r) => !r.rekenhulp };
/** Doel per maat: wat de beste 40% van onze eigen pagina's haalt. Zonder vijf gemeten pagina's: de aanname. */
export function doelen(rijen, minimaal = 100) {
  return Object.fromEntries(Object.entries(STANDAARD).map(([maat, aanname]) => {
    const delen = rijen.filter(TELT[maat]).map(DEEL[maat]).filter(([, n]) => n >= minimaal).map(([k, n]) => Math.min(1, k / n)).sort((a, b) => a - b);
    if (delen.length < 5) return [maat, { doel: aanname, soort: 'aanname' }];
    return [maat, { doel: rond(klem(delen[Math.floor(0.6 * (delen.length - 1))], aanname / 2, aanname * 2), 1000), soort: 'meting' }];
  }));
}

// ── Eerlijk vergelijken ───────────────────────────────────────────────────
/** Hielp de verbetering? Voor en na, gecorrigeerd voor wat de rest van de site in die weken deed. */
export function effect(voor, na, rest = null, z = 1.64) {
  if (voor.n < 50 || na.n < 50) return { uitkomst: 'te-weinig' };
  const p1 = voor.k / voor.n, p2 = na.k / na.n;
  // Seizoen of een drukke dag raakt alle pagina's: die verandering telt niet als effect
  let mee = 1;
  if (rest && rest.voor.n >= 200 && rest.na.n >= 200 && rest.voor.k >= 10 && rest.na.k >= 10) mee = klem(rest.na.k / rest.na.n / (rest.voor.k / rest.voor.n), 0.5, 2);
  const verwacht = Math.min(1, p1 * mee), p = (verwacht * voor.n + na.k) / (voor.n + na.n);
  const s = Math.sqrt(p * (1 - p) * (1 / voor.n + 1 / na.n));
  const score = s ? (p2 - verwacht) / s : 0;
  return { voor: p1, na: p2, verwacht: rond(verwacht, 10000), uitkomst: score > z ? 'beter' : score < -z ? 'slechter' : 'geen-verschil' };
}

// ── Leren welke aanpak werkt ──────────────────────────────────────────────
const geteld = (lijst) => { const n = lijst.length, beter = lijst.filter((e) => e.uitkomst === 'beter').length, slechter = lijst.filter((e) => e.uitkomst === 'slechter').length; return { n, beter, slechter, kans: rond((beter + 1) / (n + 3)) }; };
const metUitslag = (effecten) => effecten.filter((e) => ['beter', 'slechter', 'geen-verschil'].includes(e.uitkomst));
export function geleerdeAanpakken(effecten) {
  const uit = {};
  for (const e of metUitslag(effecten)) (uit[`${e.maat}/${e.aanpak || 'onbekend'}`] ||= []).push(e);
  return Object.fromEntries(Object.entries(uit).map(([k, l]) => [k, geteld(l)]));
}
/** Hoe zwaar weegt een soort verbetering? 1 = nog niets geleerd; tussen 0,5 en 1,5. */
export function gewichtVanMaat(maat, effecten) {
  const l = metUitslag(effecten).filter((e) => e.maat === maat);
  return l.length < 3 ? 1 : rond(klem(0.5 + geteld(l).kans * 1.5, 0.5, 1.5));
}
/** De beste aanpak die op deze pagina nog niet is geprobeerd; af en toe iets nieuws (UCB). null = op. */
export function kiesAanpak(maat, pagina, aanpakken, effecten) {
  const geprobeerd = new Set(effecten.filter((e) => e.maat === maat && e.pagina === pagina).map((e) => e.aanpak));
  const geleerd = geleerdeAanpakken(effecten), n = metUitslag(effecten).filter((e) => e.maat === maat).length;
  const punten = (a) => { const g = geleerd[`${maat}/${a.id}`] || { n: 0, kans: 1 / 3 }; return g.kans + 0.35 * Math.sqrt(Math.log(n + 2) / (g.n + 1)); };
  return (aanpakken[maat] || []).filter((a) => !geprobeerd.has(a.id)).map((a) => [punten(a), a]).sort((a, b) => b[0] - a[0])[0]?.[1] || null;
}
/** Maten waarvoor elke aanpak genoeg is geprobeerd en geen ervan werkt: tijd voor nieuwe ideeën. */
export function uitgewerkt(aanpakken, effecten) {
  const g = geleerdeAanpakken(effecten);
  return Object.entries(aanpakken).filter(([maat, l]) => l.length > 1 && l.every((a) => (g[`${maat}/${a.id}`]?.n || 0) >= 2) && !l.some((a) => g[`${maat}/${a.id}`].beter > 0)).map(([maat]) => maat);
}

// ── De lus beoordeelt zichzelf ────────────────────────────────────────────
export const START_LUS = { perWeek: 2, minBezoek: 100 };
/** Nieuw tempo en nieuwe ondergrens, uit de eigen resultaten. open = opdrachten die nog wachten. */
export function stelBij(lus, { effecten, open }) {
  const nu = { ...START_LUS, ...lus }, laatste = effecten.slice(-10), uit = metUitslag(laatste), g = geteld(uit);
  const teWeinig = laatste.length ? (laatste.length - uit.length) / laatste.length : 0;
  let perWeek = nu.perWeek, reden = 'Nog te weinig uitslagen om iets bij te stellen.';
  if (open >= 6) [perWeek, reden] = [0, `Er wachten nog ${open} opdrachten: eerst afmaken.`];
  else if (uit.length >= 3 && g.slechter / g.n > 1 / 3) [perWeek, reden] = [1, `${g.slechter} van de ${g.n} maakten het slechter: rustiger aan.`];
  else if (uit.length >= 5 && g.beter / g.n >= 0.4) [perWeek, reden] = [3, `${g.beter} van de ${g.n} hielpen: een stap sneller.`];
  else if (perWeek === 0) [perWeek, reden] = [START_LUS.perWeek, 'De wachtrij is weer kort.'];
  else if (uit.length >= 3) [perWeek, reden] = [START_LUS.perWeek, `${g.beter} van de ${g.n} hielpen: gewoon tempo.`];
  let minBezoek = nu.minBezoek;
  if (laatste.length >= 4 && teWeinig > 0.5) minBezoek = Math.min(400, Math.round(minBezoek * 1.5));
  else if (laatste.length >= 4 && teWeinig === 0) minBezoek = Math.max(100, Math.round(minBezoek * 0.8));
  return { perWeek, minBezoek, reden, geslaagd: g.n ? rond(g.beter / g.n) : null, uitslagen: g.n };
}

// ── Scorekaart: elke functie beheerd ──────────────────────────────────────
export const hoortBij = (functie, pagina) => functie.paginas.some((p) => (p.endsWith('*') ? pagina.startsWith(p.slice(0, -1)) : p === pagina));
/** cijfers: { nu: {bezoek, gebruik}, vorig: {bezoek} } per functie-id; site: {bezoek, dagen} */
export function scorekaart(functies, cijfers, site) {
  return functies.map((f) => {
    const { bezoek = 0, gebruik = 0, vorig = 0 } = cijfers[f.id] || {};
    const u = f.gebruik ? uitslag({ teller: Math.min(gebruik, bezoek), noemer: bezoek, drempel: f.drempel, minimaal: 100 }) : { klaar: false };
    const trend = vorig >= 100 && site.dagen >= 56 ? rond(bezoek / vorig) : null;
    let status = 'houden', reden = 'Doet wat hij belooft.';
    if (site.dagen < 28 || site.bezoek < 300) [status, reden] = ['te-vroeg', `Nog ${Math.max(0, 28 - site.dagen)} dagen en ${Math.max(0, 300 - site.bezoek)} weergaven nodig.`];
    else if (site.dagen >= 56 && site.bezoek >= 1000 && bezoek / site.bezoek < 0.005) [status, reden] = ['sluimert', `Maar ${bezoek} van de ${site.bezoek} weergaven.`];
    else if (u.uitkomst === 'nee') [status, reden] = ['verbeteren', `${Math.round(u.deel * 100)}% gebruikt hem echt, doel ${Math.round(f.drempel * 100)}%.`];
    else if (trend !== null && trend < 0.7) [status, reden] = ['krimpt', `${Math.round((1 - trend) * 100)}% minder bezoek dan vier weken ervoor.`];
    else if (trend !== null && trend > 1.3) [status, reden] = ['groeit', `${Math.round((trend - 1) * 100)}% meer bezoek dan vier weken ervoor.`];
    else if (bezoek < 100) [status, reden] = ['te-vroeg', `Nog ${100 - bezoek} weergaven nodig.`];
    return { id: f.id, naam: f.naam, bezoek, gebruik: f.gebruik ? gebruik : null, trend, status, reden };
  });
}
