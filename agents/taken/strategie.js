// Revenue & Analytics, deel 3: de verkooptrechter in negen fasen en de koers van de organisatie.
// De trechter wijst de zwakste stap aan; de koers geeft de agents die daaraan werken voorrang.
import { iso, JAARDOEL, MIN_METING } from '../kern.js';

// norm = wat we redelijk vinden (aanname, bij te stellen zodra er genoeg metingen zijn)
export const FASEN = [
  { id: 'kans', naam: 'Kansen ontdekt', agents: ['markt'] },
  { id: 'gevonden', naam: 'Organisaties gevonden', agents: ['leads', 'markt'] },
  { id: 'gekwalificeerd', naam: 'Gekwalificeerd', norm: 0.3, agents: ['leads'] },
  { id: 'interesse', naam: 'Interesse getoond', norm: 0.1, agents: ['groei', 'verkoop'] },
  { id: 'demo', naam: 'Demo bekeken', norm: 0.5, agents: ['verkoop'] },
  { id: 'pilot', naam: 'Doet mee', norm: 0.5, agents: ['verkoop', 'product'] },
  { id: 'klant', naam: 'Klant', norm: 0.3, agents: ['verkoop'] },
  { id: 'behoud', naam: 'Blijft gebruiken', norm: 0.8, agents: ['product', 'verkoop'] },
  { id: 'uitbreiding', naam: 'Gebruikt meer', norm: 0.2, agents: ['verkoop', 'partners'] },
];

/** aantallen per fase → conversie per stap en de zwakste stap. noemers: afwijkende noemer (bijv. alleen onderzochte leads). */
export function bereken(aantal, noemers = {}) {
  const fasen = FASEN.map((f, i) => {
    const n = aantal[f.id] || 0;
    if (!f.norm) return { id: f.id, naam: f.naam, aantal: n };
    const van = noemers[f.id] ?? (aantal[FASEN[i - 1].id] || 0);
    return { id: f.id, naam: f.naam, aantal: n, van, norm: f.norm, conversie: van ? Math.round((n / van) * 1000) / 1000 : null, soort: van >= MIN_METING ? 'meting' : 'hypothese' };
  });
  const gemeten = fasen.filter((f) => f.soort === 'meting').map((f) => ({ ...f, deel: f.conversie / f.norm })).filter((f) => f.deel < 1).sort((a, b) => a.deel - b.deel);
  // Geen enkele stap met genoeg gegevens: dan is de instroom van de eerste te dunne stap het probleem
  const dun = fasen.findIndex((f) => f.soort === 'hypothese');
  const lek = gemeten[0]
    ? { fase: gemeten[0].id, naam: gemeten[0].naam, reden: `${gemeten[0].aantal} van ${gemeten[0].van} (${Math.round(gemeten[0].conversie * 100)}%), streven ${Math.round(gemeten[0].norm * 100)}%`, soort: 'meting' }
    : dun > 0 ? { fase: fasen[dun - 1].id, naam: fasen[dun - 1].naam, reden: `te weinig instroom: ${fasen[dun].van} van de ${MIN_METING} die nodig zijn om verder te meten`, soort: 'hypothese' } : null;
  return { fasen, lek };
}

export async function trechter({ opslag, nu }) {
  const rijen = await opslag.sql(`select x.ver, count(*)::int as n from (select greatest(1, agents.rang(l.status), coalesce((select max(agents.rang(g.naar)) from agents.lead_log g where g.lead = l.id), 0)) as ver from agents.leads l where l.soort = 'klant') x group by x.ver`);
  const vanaf = (r) => rijen.filter((x) => Number(x.ver) >= r).reduce((a, x) => a + x.n, 0);
  const k = (await opslag.sql(`select (select count(*)::int from agents.kansen where status <> 'afgevallen') as kansen, (select count(*)::int from agents.leads where soort = 'klant' and onderzocht is not null) as onderzocht, (select count(distinct lead)::int from agents.lead_log where naar = 'benaderd') as benaderd`))[0];
  const g = await opslag.geheugen('gebruik', {});
  const doet = (g.actief || 0) + (g.gestopt || 0);
  const t = bereken({ kans: k.kansen, gevonden: vanaf(1), gekwalificeerd: vanaf(2), interesse: vanaf(4), demo: vanaf(5), pilot: vanaf(6), klant: vanaf(7), behoud: g.actief || 0, uitbreiding: g.groeit || 0 }, { gekwalificeerd: k.onderzocht, behoud: doet, uitbreiding: g.actief || 0 });
  await opslag.onthoud('trechter', { op: iso(nu), ...t, benaderd: k.benaderd });
  return {
    samenvatting: `Trechter: ${t.fasen.map((f) => `${f.naam.toLowerCase()} ${f.aantal}`).join(', ')}.${t.lek ? ` Zwakste stap: ${t.lek.naam.toLowerCase()} (${t.lek.reden}).` : ''}`, nieuw: t.lek ? 1 : 0,
    metingen: t.fasen.map((f) => ({ dag: iso(nu), maat: 'trechter', kanaal: f.id, waarde: f.aantal, bron: 'leadadministratie', soort: 'meting' })),
  };
}

// Wat doet de organisatie aan een zwakke stap, zonder dat de eigenaar iets hoeft te doen?
const KOERS = {
  kans: ['Nieuwe doelgroepen onderzoeken', 'Zoek twee doelgroepen die ToeslagBuddy nog niet bedient en leg de behoefte vast met een bron'],
  gevonden: ['Meer registers lezen', 'Voeg een openbaar register toe voor de best scorende doelgroep zonder register'],
  gekwalificeerd: ['Betere doelgroep kiezen', 'Bekijk waarom onderzochte organisaties afvallen en pas het profiel of de doelgroep aan'],
  interesse: ['Gevonden worden in plaats van bellen', 'Maak de beste pagina voor organisaties sterker: voorbeeld bovenaan, code zonder aanvraag, en een plek in Google voor “rekentool toeslagen website”'],
  demo: ['Het voorbeeld zelf laten overtuigen', 'Laat op de pagina voor organisaties de rekenhulp direct werken met een voorbeeld uit hun eigen branche'],
  pilot: ['Plaatsen makkelijker maken', 'Zoek waar organisaties afhaken bij het plaatsen van de code en haal die stap weg'],
  klant: ['Waarde bewijzen', 'Maak voor deelnemers een overzicht van hoe vaak hun bezoekers de rekenhulp gebruiken, als basis voor een betaalde versie'],
  behoud: ['Gebruik vasthouden', 'Onderzoek waarom websites stoppen met de rekenhulp en los de grootste oorzaak op'],
  uitbreiding: ['Meer laten gebruiken', 'Bied websites met de ene rekenhulp ook de andere aan, in de voettekst van de rekenhulp'],
};

/** Besluiten waarvan de datum voorbij is: wat werd ervan? Alleen getelde feiten, geen oordeel achteraf bijgesteld. */
export async function beoordelen({ opslag, nu, lees }, fasen = []) {
  const doelen = lees?.('data/agents/doelen.json')?.doelen || [];
  for (const { vervolg, ...d } of doelen) await opslag.besluit(d);
  const klaar = await opslag.sql(`select id, sleutel, meet, to_char(op, 'YYYY-MM-DD') as vanaf from agents.besluitlog where beoordeeld is null and deadline <= date '${iso(nu)}' order by id`);
  for (const b of klaar) {
    const m = b.meet || {};
    if (m.gebeurtenis) {
      const n = Number((await opslag.sql(`select coalesce(sum(aantal), 0)::int as n from agents.teller where soort = 'gebeurtenis' and naam = '${String(m.gebeurtenis).replace(/[^a-z-]/g, '')}' and dag >= date '${b.vanaf}'`))[0].n);
      const gelukt = n >= Number(m.minimaal), v = doelen.find((d) => d.sleutel === b.sleutel)?.vervolg;
      await opslag.beoordeel(b.id, { uitkomst: `${n} geteld, nodig was ${m.minimaal}`, gelukt, vervolg: v?.[gelukt ? 'ja' : 'nee'] });
    } else {
      const f = fasen.find((x) => x.id === m.fase), was = m.was ?? null;
      await opslag.beoordeel(b.id, f && was !== null ? { uitkomst: `Van ${was} naar ${f.aantal}`, gelukt: f.aantal > was, vervolg: f.aantal > was ? 'Doorgaan zolang dit de zwakste stap is' : 'Andere aanpak kiezen voor deze stap' } : { uitkomst: 'Niet te meten', gelukt: null });
    }
  }
  return klaar.length;
}

export async function strategie(ctx) {
  const { opslag, nu } = ctx;
  await trechter(ctx).then((u) => opslag.meet(u.metingen));
  const t = await opslag.geheugen('trechter', {}), omzet = await opslag.geheugen('omzet', {}), vorige = await opslag.geheugen('strategie', {});
  const fase = t.lek?.fase || 'interesse', f = FASEN.find((x) => x.id === fase), [koers, doe] = KOERS[fase];
  // De agent die het lek moet dichten 1,5×, wie helpt 1,25×; Sales zakt nooit onder normaal
  const gewichten = Object.fromEntries(f.agents.map((a, i) => [a, i ? 1.25 : 1.5]));
  const zelfde = vorige.fase === fase;
  const nieuw = {
    op: iso(nu), fase, koers, waarom: `De zwakste stap is “${f.naam.toLowerCase()}”: ${t.lek?.reden || 'nog geen gegevens'}.`, gewichten, sinds: zelfde ? vorige.sinds : iso(nu),
    doel: { jaar: JAARDOEL, gerealiseerd: omzet.gerealiseerd?.jaar ?? null }, uitkomst: vorige.fase ? { fase: vorige.fase, was: vorige.stand ?? null, nu: t.fasen?.find((x) => x.id === vorige.fase)?.aantal ?? null } : null, stand: t.fasen?.find((x) => x.id === fase)?.aantal ?? null,
  };
  await opslag.onthoud('strategie', nieuw);
  await beoordelen(ctx, t.fasen || []);
  await opslag.besluit({
    sleutel: `koers:${fase}:${iso(nu).slice(0, 7)}`, besluit: `Koers: ${koers}`, reden: nieuw.waarom.slice(0, 600), bewijs: 'De verkooptrechter in de leadadministratie', verwacht: `Meer bij “${f.naam}” dan nu`,
    risico: 'De agents die hier niet aan werken, krijgen minder voorrang', agent: f.agents[0], deadline: iso(new Date(nu.getTime() + 28 * 86400000)), klaar_als: `“${f.naam}” is hoger dan ${nieuw.stand ?? 0}`, meet: { fase, was: nieuw.stand ?? 0 },
  });
  return {
    samenvatting: `Koers: ${koers.toLowerCase()}. ${nieuw.waarom}${nieuw.uitkomst ? ` Vorige koers (${nieuw.uitkomst.fase}): van ${nieuw.uitkomst.was ?? '?'} naar ${nieuw.uitkomst.nu ?? '?'}.` : ''}`, nieuw: zelfde ? 0 : 1,
    vervolg: [{ sleutel: `koers:${fase}:${iso(nu).slice(0, 7)}`, soort: 'cijfers.strategie', agent: 'cijfers', uitvoerder: 'claude', prioriteit: 8, invoer: { titel: koers, reden: `${doe}. ${nieuw.waarom}`, openbaar: `${doe}. De zwakste stap is “${f.naam.toLowerCase()}”` } }],
  };
}
