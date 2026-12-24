// Growth & Marketing, deel 2: welk kanaal levert iets op per uur dat de eigenaar erin steekt?
// De lijst staat in data/agents/kanalen.json; het echte bezoek komt uit de eigen teller.
import { iso, DAG } from '../kern.js';

/** Verwachte opbrengst per maand (aanname) en per uur van de eigenaar. */
export function waardeer(k, per1000 = 0) {
  const midden = (k.bezoek[0] + k.bezoek[1]) / 2, perMaand = Math.round((midden * per1000) / 10) / 100;
  return { perMaand, score: k.stand === 'nee' ? 0 : Math.round(((perMaand + 1) * k.conversie * k.schaal) / (1 + k.uren) / (1 + k.weken / 26)) };
}

/** Oordeel over een kanaal: pas na acht weken en alleen als er genoeg bezoek is om te vergelijken. */
export function oordeel({ stand, dagen, bezoek, totaal }) {
  if (stand !== 'aan') return stand === 'nee' ? 'uitgesloten' : 'wacht op eigenaar';
  if (dagen < 56 || totaal < 300) return 'te vroeg';
  return bezoek / totaal >= 0.05 ? 'werkt' : bezoek / totaal >= 0.01 ? 'klein' : 'levert niets op';
}

export async function kanalen({ opslag, lees, nu }) {
  const { kanalen: lijst } = lees('data/agents/kanalen.json');
  const per1000 = (await opslag.geheugen('economie', {})).scenarios?.[1]?.per1000 ?? 0;
  const vorige = Object.fromEntries((await opslag.geheugen('kanalen', [])).map((k) => [k.id, k]));
  const rijen = await opslag.sql(`select naam, sum(aantal)::int as n from agents.teller where soort = 'bron' and dag > current_date - 28 group by naam`);
  // Wat doen bezoekers uit een kanaal op de pagina waar ze binnenkomen? (rekenhulp begonnen, partnerklik, code gekopieerd)
  const daden = await opslag.sql(`select naam, pagina, sum(aantal)::int as n from agents.teller where soort = 'kanaal' and dag > current_date - 28 group by naam, pagina`);
  const totaal = rijen.reduce((a, r) => a + r.n, 0), eerst = new Set(), van = {};
  // Elke bron hoort bij hoogstens één kanaal: het eerste dat past
  for (const k of lijst) if (k.bronnen) for (const r of rijen) if (!eerst.has(r.naam) && new RegExp(k.bronnen).test(r.naam)) { eerst.add(r.naam); (van[k.id] ||= new Set()).add(r.naam); }
  const uit = lijst.map((k) => {
    const bronnen = van[k.id] || new Set(), som = (l, f) => l.filter((r) => bronnen.has(r.naam) && f(r)).reduce((a, r) => a + r.n, 0);
    const bezoek = som(rijen, () => true), sinds = vorige[k.id]?.sinds || iso(nu), dagen = Math.round((nu - new Date(sinds)) / DAG);
    return {
      id: k.id, naam: k.naam, hoe: k.hoe, stand: k.stand, recht: k.recht, uren: k.uren, weken: k.weken, sinds, bezoek, gebruikt: som(daden, (r) => r.pagina === '/rekenhulp/'), partner: som(daden, (r) => r.pagina === '/partner/'), code: som(daden, (r) => r.pagina === '/code/'),
      verwacht: k.bezoek, kosten: 0, ...waardeer(k, per1000), oordeel: oordeel({ stand: k.stand, dagen, bezoek, totaal }),
    };
  }).sort((a, b) => b.score - a.score);
  await opslag.onthoud('kanalen', uit);
  // Een kanaal dat na acht weken niets oplevert, krijgt één verbeterpoging; daarna gaat er geen tijd meer heen
  const stil = uit.filter((k) => k.oordeel === 'levert niets op' && vorige[k.id]?.oordeel !== 'levert niets op');
  const aan = uit.filter((k) => k.stand === 'aan');
  return {
    samenvatting: `${aan.length} kanalen staan aan, ${uit.filter((k) => k.stand === 'eigenaar').length} wachten op de eigenaar, ${uit.filter((k) => k.stand === 'nee').length} zijn uitgesloten. Meeste waarde per uur: ${aan[0].naam}.${stil.length ? ` Levert niets op: ${stil.map((k) => k.naam).join(', ')}.` : ''}`,
    nieuw: uit.filter((k) => vorige[k.id]?.oordeel !== k.oordeel).length,
    metingen: uit.filter((k) => k.bezoek).map((k) => ({ dag: iso(nu), maat: 'kanaal_bezoek', kanaal: k.id, waarde: k.bezoek, bron: 'eigen teller, 28 dagen', soort: 'meting' })),
    vervolg: stil.slice(0, 1).map((k) => ({ sleutel: `kanaal:${k.id}`, soort: 'groei.kanalen', agent: 'groei', uitvoerder: 'claude', prioriteit: 6, invoer: { titel: `Verbeter het kanaal “${k.naam}” één keer, of laat het los`, reden: `na ${Math.round((nu - new Date(k.sinds)) / DAG)} dagen minder dan 1% van het bezoek` } })),
    besluiten: lijst.filter((k) => k.besluit).slice(0, 1).map((k) => ({ sleutel: `kanaal:${k.id}`, soort: 'campagne', vraag: k.besluit.vraag, toelichting: k.besluit.toelichting, invoer: { bij_ja: [{ titel: `Zet de aanmelding voor ${k.naam} klaar en schrijf in drie stappen op wat de eigenaar doet` }] } })),
  };
}
