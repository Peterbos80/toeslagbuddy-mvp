// Revenue & Analytics, deel 2: van tellingen naar verbeteringen, en meten of die hielpen.
// De drempels zijn aannames (geen branchecijfers); pas na genoeg tellingen volgt een opdracht.
import { iso } from '../kern.js';
import { q } from '../opslag.js';
import { uitslag } from './groei.js';

export const DOEL = { afmaken: 0.5, starten: 0.2, partner: 0.01, gelezen: 0.25 };
const MINIMAAL = 100;
const pct = (x) => `${Math.round(x * 1000) / 10}%`;

/** Welke pagina's laten iets liggen? rij: {pagina, bekeken, nu14, vorig14, gestart, berekend, partner, gelezen, traag, gemeten, fouten, rekenhulp, partnerplek} */
export function vindKansen(rijen) {
  const o = [];
  const zet = (r, maat, gewicht, titel, reden) => o.push({ pagina: r.pagina, maat, punten: gewicht * Math.log10(Math.max(10, r.bekeken)), titel, reden });
  for (const r of rijen) {
    if (r.fouten >= 5 && r.fouten / Math.max(1, r.bekeken) > 0.02) zet(r, 'fouten', 10, `Herstel de foutmeldingen op ${r.pagina}`, `bij ${pct(r.fouten / Math.max(1, r.bekeken))} van de weergaven`);
    const af = uitslag({ teller: Math.min(r.berekend, r.gestart), noemer: r.gestart, drempel: DOEL.afmaken, minimaal: 50 });
    if (r.rekenhulp && af.uitkomst === 'nee') zet(r, 'afmaken', 9, `Maak de rekenhulp op ${r.pagina} makkelijker af te ronden`, `${pct(af.deel)} rondt af, doel ${pct(DOEL.afmaken)}`);
    const begin = uitslag({ teller: Math.min(r.gestart, r.bekeken), noemer: r.bekeken, drempel: DOEL.starten, minimaal: MINIMAAL });
    if (r.rekenhulp && begin.uitkomst === 'nee') zet(r, 'starten', 7, `Laat meer bezoekers beginnen met de rekenhulp op ${r.pagina}`, `${pct(begin.deel)} begint, doel ${pct(DOEL.starten)}`);
    const klik = uitslag({ teller: Math.min(r.partner, r.bekeken), noemer: r.bekeken, drempel: DOEL.partner, minimaal: MINIMAAL });
    if (r.partnerplek && klik.uitkomst === 'nee') zet(r, 'partner', 8, `Verbeter de partnerplek op ${r.pagina}`, `${pct(klik.deel)} klikt door, doel ${pct(DOEL.partner)}`);
    const lees = uitslag({ teller: Math.min(r.gelezen, r.bekeken), noemer: r.bekeken, drempel: DOEL.gelezen, minimaal: MINIMAAL });
    if (!r.rekenhulp && lees.uitkomst === 'nee') zet(r, 'gelezen', 5, `Maak ${r.pagina} korter en duidelijker`, `${pct(lees.deel)} leest verder, doel ${pct(DOEL.gelezen)}`);
    if (r.gemeten >= 50 && r.traag / r.gemeten > 0.25) zet(r, 'snelheid', 6, `Maak ${r.pagina} sneller`, `${pct(r.traag / r.gemeten)} van de bezoekers wacht langer dan 2,5 seconden`);
    if (r.vorig14 >= MINIMAAL && r.nu14 < 0.6 * r.vorig14) zet(r, 'daling', 8, `Zoek uit waarom ${r.pagina} minder bezoek krijgt`, `${pct(1 - r.nu14 / r.vorig14)} minder dan twee weken ervoor`);
  }
  // Eén opdracht per pagina tegelijk, anders is niet te meten wat hielp
  const gezien = new Set();
  return o.sort((a, b) => b.punten - a.punten).filter((x) => !gezien.has(x.pagina) && gezien.add(x.pagina));
}

/** Hielp de verbetering? Twee verhoudingen vergeleken (90% zekerheid). */
export function effect(voor, na) {
  if (voor.n < 50 || na.n < 50) return { uitkomst: 'te-weinig' };
  const p1 = voor.k / voor.n, p2 = na.k / na.n, p = (voor.k + na.k) / (voor.n + na.n);
  const s = Math.sqrt(p * (1 - p) * (1 / voor.n + 1 / na.n));
  const z = s ? (p2 - p1) / s : 0;
  return { voor: p1, na: p2, uitkomst: z > 1.64 ? 'beter' : z < -1.64 ? 'slechter' : 'geen-verschil' };
}

const TELLER = { afmaken: ["g.naam like 'event-%'", "g.naam like 'start-%'"], starten: ["g.naam like 'start-%'", null], partner: ["g.naam like 'partner-%'", null], gelezen: ["g.naam = 'gelezen'", null] };

export async function inzichten({ opslag, html, nu }) {
  const rijen = (await opslag.sql(`with p as (
      select naam as pagina, sum(aantal)::int as bekeken, coalesce(sum(aantal) filter (where dag > current_date - 15), 0)::int as nu14,
        coalesce(sum(aantal) filter (where dag <= current_date - 15), 0)::int as vorig14
      from agents.teller where soort = 'pagina' and dag between current_date - 28 and current_date - 1 group by naam order by 2 desc limit 200
    ) select p.*, coalesce(sum(g.aantal) filter (where g.naam like 'start-%'), 0)::int as gestart, coalesce(sum(g.aantal) filter (where g.naam like 'event-%'), 0)::int as berekend,
      coalesce(sum(g.aantal) filter (where g.naam like 'partner-%'), 0)::int as partner, coalesce(sum(g.aantal) filter (where g.naam = 'gelezen'), 0)::int as gelezen,
      coalesce(sum(g.aantal) filter (where g.naam in ('snelheid-matig', 'snelheid-slecht')), 0)::int as traag, coalesce(sum(g.aantal) filter (where g.naam like 'snelheid-%'), 0)::int as gemeten,
      coalesce(sum(g.aantal) filter (where g.naam = 'fout-script'), 0)::int as fouten
    from p left join agents.teller g on g.soort = 'gebeurtenis' and g.pagina = p.pagina and g.dag between current_date - 28 and current_date - 1
    group by p.pagina, p.bekeken, p.nu14, p.vorig14`)).flatMap((r) => {
    const h = html(r.pagina);
    return h ? [{ ...r, rekenhulp: /data-calc="/.test(h), partnerplek: /rel="[^"]*sponsored/.test(h) }] : [];
  });
  const kansen = vindKansen(rijen);
  const weg = await opslag.sql(`select pagina, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam = 'niet-gevonden' and dag > current_date - 28 group by pagina having sum(aantal) >= 5 order by 2 desc limit 3`);

  // Afgeronde verbeteringen van 15 tot 60 dagen geleden: twee weken ervoor tegenover twee weken erna
  const effecten = await opslag.geheugen('effecten', []);
  const terug = [];
  for (const t of await opslag.sql(`select sleutel, invoer->>'pagina' as pagina, invoer->>'maat' as maat, invoer->>'titel' as titel, to_char(afgerond, 'YYYY-MM-DD') as dag from agents.taken
      where soort = 'cijfers.inzichten' and uitvoerder = 'claude' and status = 'klaar' and afgerond between now() - interval '60 days' and now() - interval '15 days'`)) {
    const id = `${t.sleutel}@${t.dag}`;
    if (!TELLER[t.maat] || effecten.some((e) => e.id === id)) continue;
    const [k, n] = TELLER[t.maat];
    const meet = async (van, tot) => (await opslag.sql(`select coalesce(sum(g.aantal) filter (where g.soort = 'gebeurtenis' and g.pagina = ${q(t.pagina)} and ${k}), 0)::int as k,
      coalesce(sum(g.aantal) filter (where ${n ? `g.soort = 'gebeurtenis' and g.pagina = ${q(t.pagina)} and ${n}` : `g.soort = 'pagina' and g.naam = ${q(t.pagina)}`}), 0)::int as n
      from agents.teller g where g.dag between date '${t.dag}' + ${van} and date '${t.dag}' + ${tot}`))[0];
    const u = effect(await meet(-14, -1), await meet(1, 14));
    effecten.push({ id, pagina: t.pagina, maat: t.maat, ...u, op: iso(nu) });
    if (u.uitkomst === 'slechter') terug.push({ sleutel: `terug:${t.maat}:${t.pagina}`, soort: 'cijfers.terugdraaien', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: `Draai terug of herzie op ${t.pagina}: ${t.titel}`, reden: `ging van ${pct(u.voor)} naar ${pct(u.na)}` } });
  }
  await opslag.onthoud('effecten', effecten.slice(-60));
  await opslag.onthoud('inzichten', { op: iso(nu), paginas: rijen.length, kansen: kansen.slice(0, 10) });
  const vervolg = [
    ...terug,
    ...weg.map((w) => ({ sleutel: `weg:${w.pagina}`, soort: 'cijfers.nietgevonden', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 6, invoer: { titel: `Bezoekers zoeken ${w.pagina}, maar die pagina bestaat niet`, reden: 'doorverwijzen of maken' } })),
    ...kansen.slice(0, 3).map((x) => ({ sleutel: `inzicht:${x.maat}:${x.pagina}`, soort: 'cijfers.inzichten', agent: 'cijfers', uitvoerder: 'claude', prioriteit: Math.min(9, x.punten / 3), invoer: { titel: x.titel, reden: x.reden, pagina: x.pagina, maat: x.maat } })),
  ];
  return { samenvatting: rijen.length ? `${rijen.length} pagina's bekeken: ${kansen.length} kansen, ${effecten.filter((e) => e.uitkomst === 'beter').length} verbeteringen hielpen aantoonbaar.` : 'Nog geen bezoekcijfers om van te leren.', nieuw: vervolg.length, vervolg };
}
