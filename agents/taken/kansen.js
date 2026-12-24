// Market Intelligence, deel 2: de doorlopende kansenlijst. Vier bronnen, elk met bewijs:
//   doelgroepen (gewogen), aanbestedingen (wie geeft hier geld aan uit?), bezoek aan de eigen
//   pagina's voor organisaties (wie zoekt ons?) en soorten opdrachtgevers die we nog niet kennen.
import { DAG, iso, veilig } from '../kern.js';

export const kansscore = ({ waarde = 0, haalbaarheid = 0.5, vraag = 0 }) => Math.min(100, Math.round((Math.log10(1 + waarde) / Math.log10(5001)) * 70 * (0.3 + 0.7 * haalbaarheid) + Math.min(vraag, 15) * 2));

// Soort opdrachtgever: segment als we de doelgroep al bedienen, anders een nieuwe doelgroep
const SOORT = [
  [/^gemeente\b|\bgemeente /i, 'gemeenten'], [/sociale dienst|werk (en|&) inkomen|kredietbank|\bISD\b|\bRSD\b/i, 'sociale-diensten'], [/woning(corporatie|stichting|bouw)|corporatie/i, 'corporaties'],
  [/universiteit|hogeschool|\bROC\b|\bMBO\b/i, 'onderwijs'], [/waterschap|hoogheemraadschap|belastingsamenwerking|belastingen\b/i, null, 'Waterschappen en belastingsamenwerkingen'], [/ministerie|dienst toeslagen|belastingdienst|\bRIS\b|\bSVB\b|\bUWV\b|\bCAK\b/i, null, 'Rijksoverheid en uitvoerders'],
  [/provincie/i, null, 'Provincies'], [/\bGGD\b|\bGGZ\b|ziekenhuis|zorg/i, null, 'Zorgorganisaties'], [/regio|samen/i, null, 'Regionale samenwerkingen'],
];
export const soortKoper = (naam) => { const r = SOORT.find(([re]) => re.test(naam)); return r ? { segment: r[1], naam: r[2] || null } : { segment: null, naam: null }; };
const kaal = (n) => String(n || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^(de )?gemeente /, '').replace(/[^a-z0-9]+/g, ' ').trim();

/** Publicaties → opdrachten zonder vacatures, per opdrachtgever en onderwerp één keer (de nieuwste). */
export function leesAanbestedingen(lijst, { wel, niet }, nu) {
  const W = new RegExp(wel, 'i'), N = new RegExp(niet, 'i'), uit = new Map();
  for (const p of lijst) {
    const naam = veilig(p.aanbestedingNaam, 160), koper = veilig(p.opdrachtgeverNaam, 120), dag = String(p.publicatieDatum || '').slice(0, 10);
    if (!naam || !koper || !/^\d{4}-\d\d-\d\d$/.test(dag) || !W.test(naam) || N.test(naam)) continue;
    const id = `${kaal(koper)}|${kaal(naam).slice(0, 60)}`;
    if (uit.has(id) && uit.get(id).dag >= dag) continue;
    const code = p.typePublicatie?.code || '', sluit = String(p.sluitingsDatum || '').slice(0, 10) || null;
    // Gunningen (AGO) zijn voorbij; een marktconsultatie of open opdracht loopt nog
    const open = code !== 'AGO' && (sluit ? sluit >= iso(nu) : nu - new Date(dag) < 60 * DAG);
    uit.set(id, { id, naam, koper, dag, sluit, code, open, link: /^https:\/\/www\.tenderned\.nl\//.test(p.link?.href || '') ? p.link.href : null });
  }
  return [...uit.values()].sort((a, b) => Number(b.open) - Number(a.open) || b.dag.localeCompare(a.dag));
}

export async function kansen({ opslag, lees, haal, nu }) {
  const cfg = lees('data/agents/aanbestedingen.json');
  const segmenten = lees('data/agents/segmenten.json').segmenten, concurrenten = lees('data/agents/concurrenten.json').concurrenten;
  const rang = Object.fromEntries((await opslag.geheugen('segmenten', [])).map((s) => [s.id, s]));
  const lijst = [], bronnen = [], mis = [];

  // 1. Doelgroepen
  for (const s of segmenten) {
    const wie = concurrenten.filter((c) => new RegExp(s.id.split('-')[0].slice(0, 7), 'i').test(c.voor)).map((c) => c.naam);
    lijst.push({
      sleutel: `doelgroep:${s.id}`, soort: 'doelgroep', titel: s.naam, onderbouwing: s.behoefte, bron: s.bewijs?.[0]?.url || 'eigen onderzoek (docs/marktonderzoek-2026-12.md)', klantwaarde: s.waarde.bedrag, waarde_soort: s.waarde.soort, haalbaarheid: s.beslissnelheid,
      concurrentie: wie.length ? wie.join(', ') : 'Geen bekend hulpmiddel gevonden', vervolgstap: s.register ? 'Organisaties uit het openbare register onderzoeken' : 'Gevonden worden: landingspagina en rekenhulp', score: kansscore({ waarde: s.waarde.bedrag, haalbaarheid: s.beslissnelheid, vraag: rang[s.id]?.leads ? 3 : 0 }), kenmerken: { segment: s.id },
    });
  }

  // 2. Aanbestedingen: open data, zonder account
  const gevonden = [];
  for (const z of cfg.zoek) {
    const url = `https://www.tenderned.nl/papi/tenderned-rs-tns/v2/publicaties?page=0&size=50&search=${encodeURIComponent(z)}&publicatieDatumVanaf=${iso(nu - 270 * DAG)}`;
    const a = await haal(url, { ms: 25000, max: 5e6 });
    try { gevonden.push(...(JSON.parse(a.tekst).content || [])); } catch { mis.push(z); }
  }
  if (mis.length < cfg.zoek.length) bronnen.push(cfg.bron);
  const opdrachten = leesAanbestedingen(gevonden, cfg, nu);
  for (const o of opdrachten.slice(0, 40)) lijst.push({
    sleutel: `aanbesteding:${o.id}`.slice(0, 200), soort: 'aanbesteding', titel: `${o.koper}: ${o.naam}`.slice(0, 200), onderbouwing: `Gepubliceerd op ${o.dag}. ${o.open ? `Loopt nog${o.sluit ? `, sluit op ${o.sluit}` : ''}` : 'Al gegund of gesloten'}. Deze organisatie geeft hier geld aan uit.`, bron: o.link || cfg.bron,
    klantwaarde: 1500, waarde_soort: 'aanname', haalbaarheid: o.open && o.code === 'MAC' ? 0.3 : 0.15, concurrentie: 'Grote leveranciers schrijven in', score: kansscore({ waarde: 1500, haalbaarheid: o.open ? 0.3 : 0.15, vraag: o.open ? 6 : 2 }),
    vervolgstap: 'Bied de gratis snelcheck aan. Zelf inschrijven kan alleen met een KvK-nummer', kenmerken: { opdrachtgever: o.koper, open: o.open, sluit: o.sluit },
  });

  // Koopintentie bij organisaties die al in de lijst staan
  const kopers = new Map(opdrachten.map((o) => [kaal(o.koper), o]));
  const raak = (await opslag.sql(`select sleutel, organisatie from agents.leads where soort = 'klant' and segment in ('gemeenten', 'sociale-diensten', 'corporaties', 'onderwijs') and koopintentie < 60`)).filter((l) => kopers.has(kaal(l.organisatie)));
  if (raak.length) await opslag.sql(`update agents.leads l set koopintentie = 60, gewijzigd = now(), kenmerken = l.kenmerken || jsonb_build_object('aanbesteding', x.w) from jsonb_each_text('${JSON.stringify(Object.fromEntries(raak.map((l) => [l.sleutel, `${kopers.get(kaal(l.organisatie)).naam} (${kopers.get(kaal(l.organisatie)).dag})`]))).replace(/'/g, "''")}'::jsonb) as x(s, w) where l.sleutel = x.s`);

  // 3. Wie zoekt ons? Bezoek aan de pagina's voor organisaties
  for (const r of await opslag.sql(`select naam, sum(aantal)::int as n from agents.teller where soort = 'pagina' and (naam like '/voor-organisaties/%' or naam in ('/hulpverleners/', '/widget/')) and dag > current_date - 28 group by naam having sum(aantal) >= 5 order by n desc limit 10`)) lijst.push({
    sleutel: `zoekvraag:${r.naam}`, soort: 'zoekvraag', titel: `Bezoek aan ${r.naam}`, onderbouwing: `${r.n} keer bekeken in 28 dagen. Dit zijn vooral mensen van organisaties.`, bron: 'eigen teller', klantwaarde: null, waarde_soort: 'meting', haalbaarheid: 0.6, concurrentie: null, vervolgstap: 'Aanvragen makkelijker maken en meten of het helpt', score: Math.min(90, 30 + r.n), kenmerken: { bekeken: r.n },
  });

  // 4. Soorten opdrachtgevers die we nog niet bedienen, vanaf twee verschillende organisaties
  const onbekend = {};
  for (const o of opdrachten) { const k = soortKoper(o.koper); if (!k.segment && k.naam) (onbekend[k.naam] ||= new Set()).add(o.koper); }
  const nieuweSoort = Object.entries(onbekend).filter(([, s]) => s.size >= 2);
  for (const [naam, s] of nieuweSoort) lijst.push({
    sleutel: `doelgroep:nieuw:${kaal(naam).replace(/ /g, '-')}`, soort: 'doelgroep', titel: `${naam} (nieuw ontdekt)`, onderbouwing: `${s.size} organisaties van deze soort publiceerden opdrachten over geldzorgen of regelingen: ${[...s].slice(0, 4).join(', ')}.`.slice(0, 900), bron: cfg.bron, klantwaarde: 1500, waarde_soort: 'hypothese', haalbaarheid: 0.2,
    concurrentie: 'Nog niet onderzocht', vervolgstap: 'Behoefte onderzoeken en beslissen of er een passende pagina komt', score: kansscore({ waarde: 1500, haalbaarheid: 0.2, vraag: s.size * 2 }), kenmerken: { voorbeelden: s.size },
  });

  const n = await opslag.kansen(lijst);
  const lopend = opdrachten.filter((o) => o.open);
  return {
    samenvatting: `${lijst.length} kansen op de lijst, ${n} nieuw. ${opdrachten.length} opdrachten over geldzorgen en regelingen, waarvan ${lopend.length} nog open. Koopintentie gezien bij ${raak.length} organisaties.`, nieuw: n, bronnen,
    let_op: mis.length ? `TenderNed gaf geen antwoord op ${mis.length} van ${cfg.zoek.length} zoekvragen.` : '',
    vervolg: nieuweSoort.slice(0, 1).map(([naam]) => ({ sleutel: `doelgroep:${kaal(naam).replace(/ /g, '-')}`, soort: 'markt.kansen', agent: 'markt', uitvoerder: 'claude', invoer: { titel: `Onderzoek een nieuwe doelgroep: ${naam.toLowerCase()}`, reden: 'meerdere organisaties besteden hier geld aan; voeg toe aan data/agents/segmenten.json als er een echte behoefte is' } })),
  };
}
