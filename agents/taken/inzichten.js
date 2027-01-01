// Revenue & Analytics, deel 2: van tellingen naar kansen. Kiezen, effect meten en leren doet
// de productagent (product.js). Doelen komen uit de eigen metingen; tot er genoeg zijn, zijn
// het aannames (geen branchecijfers).
import { iso } from '../kern.js';
import { uitslag } from './groei.js';
import { STANDAARD, START_LUS, doelen } from '../lus.js';
import { VRAAG_RIJEN, oordelen, zwakste } from '../gedrag.js';

const pct = (x) => `${Math.round(x * 1000) / 10}%`;
const AANNAMES = Object.fromEntries(Object.entries(STANDAARD).map(([k, doel]) => [k, { doel, soort: 'aanname' }]));

/** Welke pagina's laten iets liggen? rij: {pagina, bekeken, nu14, vorig14, gestart, berekend, partner, gelezen, traag, gemeten, fouten, rekenhulp, partnerplek} */
export function vindKansen(rijen, { doel = AANNAMES, minimaal = 100, gewicht = () => 1 } = {}) {
  const o = [];
  const zet = (r, maat, zwaarte, titel, reden) => o.push({ pagina: r.pagina, maat, punten: Math.round(zwaarte * gewicht(maat) * Math.log10(Math.max(10, r.bekeken)) * 100) / 100, titel, reden });
  const tegen = (maat) => `doel ${pct(doel[maat].doel)}${doel[maat].soort === 'meting' ? ' (onze betere pagina’s)' : ''}`;
  for (const r of rijen) {
    const keer = Math.max(1, r.bekeken7 ?? r.bekeken); // een fout die al is hersteld, telt na een week niet meer mee
    if (r.fouten >= 5 && r.fouten / keer > 0.02) zet(r, 'fouten', 10, `Herstel de foutmeldingen op ${r.pagina}`, `bij ${pct(r.fouten / keer)} van de weergaven`);
    const af = uitslag({ teller: Math.min(r.berekend, r.gestart), noemer: r.gestart, drempel: doel.afmaken.doel, minimaal: Math.max(50, minimaal / 2) });
    if (r.rekenhulp && af.uitkomst === 'nee') zet(r, 'afmaken', 9, `Maak de rekenhulp op ${r.pagina} makkelijker af te ronden`, `${pct(af.deel)} rondt af, ${tegen('afmaken')}`);
    const begin = uitslag({ teller: Math.min(r.gestart, r.bekeken), noemer: r.bekeken, drempel: doel.starten.doel, minimaal });
    if (r.rekenhulp && begin.uitkomst === 'nee') zet(r, 'starten', 7, `Laat meer bezoekers beginnen met de rekenhulp op ${r.pagina}`, `${pct(begin.deel)} begint, ${tegen('starten')}`);
    const klik = uitslag({ teller: Math.min(r.partner, r.bekeken), noemer: r.bekeken, drempel: doel.partner.doel, minimaal });
    if (r.partnerplek && klik.uitkomst === 'nee') zet(r, 'partner', 8, `Verbeter de partnerplek op ${r.pagina}`, `${pct(klik.deel)} klikt door, ${tegen('partner')}`);
    const lees = uitslag({ teller: Math.min(r.gelezen, r.bekeken), noemer: r.bekeken, drempel: doel.gelezen.doel, minimaal });
    if (!r.rekenhulp && lees.uitkomst === 'nee') zet(r, 'gelezen', 5, `Maak ${r.pagina} korter en duidelijker`, `${pct(lees.deel)} leest verder, ${tegen('gelezen')}`);
    if (r.gemeten >= 50 && r.traag / r.gemeten > 0.25) zet(r, 'snelheid', 6, `Maak ${r.pagina} sneller`, `${pct(r.traag / r.gemeten)} van de bezoekers wacht langer dan 2,5 seconden`);
    if (r.vorig14 >= minimaal && r.nu14 < 0.6 * r.vorig14) zet(r, 'daling', 8, `Zoek uit waarom ${r.pagina} minder bezoek krijgt`, `${pct(1 - r.nu14 / r.vorig14)} minder dan twee weken ervoor`);
  }
  // Eén kans per pagina tegelijk, anders is niet te meten wat hielp
  const gezien = new Set();
  return o.sort((a, b) => b.punten - a.punten).filter((x) => !gezien.has(x.pagina) && gezien.add(x.pagina));
}

export async function inzichten({ opslag, html, lees, nu }) {
  const rijen = (await opslag.sql(`with p as (
      select naam as pagina, sum(aantal)::int as bekeken, coalesce(sum(aantal) filter (where dag > current_date - 15), 0)::int as nu14,
        coalesce(sum(aantal) filter (where dag <= current_date - 15), 0)::int as vorig14, coalesce(sum(aantal) filter (where dag > current_date - 8), 0)::int as bekeken7
      from agents.teller where soort = 'pagina' and dag between current_date - 28 and current_date - 1 group by naam order by 2 desc limit 200
    ) select p.*, coalesce(sum(g.aantal) filter (where g.naam like 'start-%'), 0)::int as gestart, coalesce(sum(g.aantal) filter (where g.naam like 'event-%'), 0)::int as berekend,
      coalesce(sum(g.aantal) filter (where g.naam like 'partner-%'), 0)::int as partner, coalesce(sum(g.aantal) filter (where g.naam = 'gelezen'), 0)::int as gelezen,
      coalesce(sum(g.aantal) filter (where g.naam in ('snelheid-matig', 'snelheid-slecht')), 0)::int as traag, coalesce(sum(g.aantal) filter (where g.naam like 'snelheid-%'), 0)::int as gemeten,
      coalesce(sum(g.aantal) filter (where g.naam = 'fout-script' and g.dag > current_date - 8), 0)::int as fouten
    from p left join agents.teller g on g.soort = 'gebeurtenis' and g.pagina = p.pagina and g.dag between current_date - 28 and current_date - 1
    group by p.pagina, p.bekeken, p.nu14, p.vorig14, p.bekeken7`)).flatMap((r) => {
    const h = html(r.pagina);
    return h ? [{ ...r, rekenhulp: /data-calc="/.test(h), partnerplek: /rel="[^"]*sponsored/.test(h) }] : [];
  });
  const lus = { ...START_LUS, ...(await opslag.geheugen('lus', {})) };
  const doel = doelen(rijen, lus.minBezoek);
  const kansen = vindKansen(rijen, { doel, minimaal: lus.minBezoek, gewicht: (m) => lus.gewichten?.[m] || 1 });
  const weg = await opslag.sql(`select pagina, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam = 'niet-gevonden' and dag > current_date - 28 group by pagina having sum(aantal) >= 5 order by 2 desc limit 3`);
  await opslag.onthoud('inzichten', { op: iso(nu), paginas: rijen.length, doelen: doel, kansen: kansen.slice(0, 20) });
  const vervolg = weg.map((w) => ({ sleutel: `weg:${w.pagina}:${iso(nu).slice(0, 7)}`, soort: 'cijfers.nietgevonden', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 6, invoer: { titel: `Bezoekers zoeken ${w.pagina}, maar die pagina bestaat niet`, reden: 'doorverwijzen of maken' } }));
  // Waar haken mensen af op hun route? Hoogstens één opdracht per stap per maand; het percentage blijft in /beheer/
  const o = oordelen(lees('data/agents/reizen.json').reizen, await opslag.sql(VRAAG_RIJEN), iso(nu)), z = zwakste(o);
  await opslag.onthoud('gedrag', { op: iso(nu), stappen: o.map(({ reis, naar, k, n, doel, uitkomst, zeker, voor, sinds }) => ({ reis, naar, k, n, doel, uitkomst, zeker, voor, sinds })) });
  if (z) vervolg.push({ sleutel: `reis:${z.reis}:${z.stap}:${iso(nu).slice(0, 7)}`, soort: 'cijfers.route', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 8, invoer: { titel: `${z.naam}: meer bezoekers van '${z.van}' naar '${z.naar}'`, reden: `${pct(z.k / z.n)} gaat verder, doel ${pct(z.doel)} (${z.zeker}). ${z.aanpak}`, openbaar: `${z.aanpak} Zet daarna de dag en de aanpassing bij deze stap in data/agents/reizen.json.` } });
  return { samenvatting: rijen.length ? `${rijen.length} pagina's bekeken: ${kansen.length} kansen gevonden.` : 'Nog geen bezoekcijfers om van te leren.', nieuw: kansen.length + vervolg.length, vervolg };
}
