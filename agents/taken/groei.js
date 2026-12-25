// Growth & Marketing: zoekkansen, landingspagina's en experimenten.
import { veilig } from '../kern.js';
import { q } from '../opslag.js';
import { weeg, zoekKansen } from './vindbaar.js';
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

/** Onderwerpen waar Helder geen goed antwoord op had (vaste woordenlijst, nooit de vraag zelf). */
export function zonderAntwoord(rijen) {
  const per = {};
  for (const r of rijen) { const m = r.naam.match(/^helder-(geen-antwoord|twijfel)\/([a-z0-9-]+)$/); if (m) for (const w of m[2].split('-')) per[w] = (per[w] || 0) + r.n * (m[1] === 'twijfel' ? 1 : 2); }
  return Object.entries(per).filter(([w, n]) => n >= 5 && w.length > 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([onderwerp, aantal]) => ({ onderwerp, aantal }));
}

export async function zoekkansen({ opslag, lees, nu }) {
  // Zonder behoeftescan gaat de rest gewoon door: zoekcijfers en vragen aan Helder staan in de database
  const scan = lees('data/behoefte.json'), b = scan || {};
  const o = [];
  for (const m of b.momenten || []) if (!m.bestaat) o.push([90, `moment:${m.pagina}`, `Maak ${m.pagina}: ${m.onderwerp}`, 'dit moment komt eraan en de pagina ontbreekt']);
  for (const h of zonderAntwoord(await opslag.sql(`select naam, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam like 'helder-%' and dag > current_date - 28 group by naam`))) o.push([80, `helder:${h.id || h.onderwerp}`, `Helder kon vragen over “${h.kop || h.onderwerp || h.id}” niet beantwoorden`, `${h.aantal || 'meerdere'} keer gevraagd`]);
  for (const n of (b.nieuws || []).slice(0, 5)) o.push([60, `nieuws:${slug(n.titel)}`, `Nieuws zonder passende uitleg: “${veilig(n.titel, 140)}”`, 'past niet bij een bestaand thema']);
  for (const x of (b.officieel || []).slice(0, 5)) o.push([85, `officieel:${x.pagina}`, `Officieel bericht over ${x.pagina}: controleer de tekst`, 'nieuw bericht van de overheid']);
  for (const x of b.oud || []) o.push([40, `oud:${x.pagina || x.slug}`, `Zet ${x.pagina || x.slug} om naar het nieuwe jaar`, 'oud jaartal in de titel']);
  // Uit de zoekcijfers: bijna bovenaan, weinig aangeklikt, dalend, nieuw en nog niet in Google.
  // De cijfers zelf blijven in de database: het opdrachtenbord is openbaar en krijgt alleen de reden.
  const DRINGEND = { verliest: 85, bijna: 80, 'klikt-weinig': 75, nieuw: 60 };
  const cijfers = zoekKansen(await opslag.sql(`select bron, zoekvraag, pagina, klikken, vertoningen, positie::float as positie, klikken_voor, vertoningen_voor from agents.zoekvragen`));
  const kansen = o.map(([p, sleutel, titel, reden]) => { const pagina = titel.match(/\/[a-z0-9/-]+\//)?.[0] || null; return { sleutel, titel, reden, openbaar: reden, ...weeg({ zoekvraag: titel, pagina, vertoningen: 100, soort: 'inhoud' }), dringend: p, aanname: true }; });
  for (const k of cijfers) kansen.push({ sleutel: `zoek:${k.soort}:${slug(`${k.pagina}-${k.zoekvraag}`)}`, titel: k.titel, reden: k.reden, openbaar: k.openbaar, score: k.score, criteria: k.criteria, dringend: DRINGEND[k.soort] });
  const z = await opslag.geheugen('zoekdata', {}), oud = new Date(nu - 28 * 86400000).toISOString().slice(0, 10);
  const vers = new Set((((await opslag.geheugen('vindbaar', {})) || {}).gepubliceerd || []).filter((x) => x.dag > oud).map((x) => x.pagina));
  for (const x of (z?.index?.niet || []).filter((y) => !vers.has(y.pagina)).slice(0, 10)) kansen.push({ sleutel: `index:${slug(x.pagina)}`, titel: `Maak ${x.pagina} sterker: hij staat nog niet in Google`, reden: x.status, openbaar: 'nog niet in de index', ...weeg({ pagina: x.pagina, zoekvraag: '', vertoningen: 0, soort: 'index' }), dringend: 70 });
  // Hoogstens drie opdrachten per week: half dringend, half de weging op zeven punten
  const rang = kansen.map((k) => ({ ...k, totaal: Math.round((k.dringend + k.score) / 2) })).sort((a, c) => c.totaal - a.totaal), kies = rang.slice(0, 3);
  await opslag.onthoud('zoekkansen', rang.slice(0, 12).map(({ titel, reden, score, dringend, totaal, criteria, aanname }) => ({ titel: veilig(titel, 200), reden: veilig(reden, 200), score, dringend, totaal, criteria, aanname: Boolean(aanname) })));
  return {
    samenvatting: rang.length ? `${rang.length} kansen gevonden (${cijfers.length} uit zoekcijfers), ${kies.length} als opdracht klaargezet: ${kies.map((k) => k.titel).join('; ').slice(0, 500)}.` : scan ? 'Alle momenten en onderwerpen zijn gedekt.' : 'De behoeftescan is er nog niet.', nieuw: kies.length,
    vervolg: kies.map((k) => ({ sleutel: k.sleutel, soort: 'groei.zoekkansen', agent: 'groei', uitvoerder: 'claude', prioriteit: k.totaal / 10, invoer: { titel: k.titel, reden: k.openbaar } })),
  };
}

export async function paginas({ opslag, bestaat, lees }) {
  const rang = await opslag.geheugen('segmenten', []);
  const lijst = rang.length ? rang : lees('data/agents/segmenten.json').segmenten;
  const mist = lijst.filter((s) => s.pagina && !bestaat(s.pagina));
  return {
    samenvatting: mist.length ? `Landingspagina ontbreekt voor ${mist.map((s) => s.naam.toLowerCase()).join(', ')}.` : 'Elke doelgroep heeft een landingspagina.', nieuw: mist.length,
    vervolg: mist.slice(0, 2).map((s) => ({ sleutel: `pagina:${s.pagina}`, soort: 'groei.paginas', agent: 'groei', uitvoerder: 'claude', invoer: { titel: `Maak ${s.pagina} voor ${s.naam.toLowerCase()}`, reden: 'doelgroep zonder landingspagina' } })),
  };
}

/** Uitslag van een experiment: Wilson-interval (90%) om de verhouding teller/noemer. */
export function uitslag({ teller, noemer, drempel, minimaal }) {
  if (noemer < minimaal) return { klaar: false, nog: minimaal - noemer };
  const z = 1.64, p = teller / noemer, n = noemer;
  const mid = (p + (z * z) / (2 * n)) / (1 + (z * z) / n), h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / (1 + (z * z) / n);
  return { klaar: true, deel: p, laag: mid - h, hoog: mid + h, uitkomst: mid - h > drempel ? 'ja' : mid + h < drempel ? 'nee' : 'onbeslist' };
}

/** Tellen in de eigen teller of in de leadadministratie, sinds de start van het experiment. */
async function telling(opslag, b, start) {
  const r = b.budget
    ? await opslag.sql(`select count(*)::int as n from agents.leads where kanaal = 'site' and kenmerken ->> 'budget' in (${b.budget.map(q).join(', ')}) and aangemaakt >= date ${q(start)}`)
    : b.naar
    ? await opslag.sql(`select count(distinct g.lead)::int as n from agents.lead_log g join agents.leads l on l.id = g.lead where g.naar in (${b.naar.map(q).join(', ')}) and g.op >= date ${q(start)}${b.segment ? ` and l.segment = ${q(b.segment)}` : ''}`)
    : await opslag.sql(`select coalesce(sum(aantal), 0)::int as n from agents.teller where soort = ${q(b.soort)} and naam ~ ${q(b.naam)} and pagina ~ ${q(b.pagina || '')} and dag >= date ${q(start)}`);
  return Number(r[0].n);
}
const pct = (x) => `${String(Math.round(x * 1000) / 10).replace('.', ',')}%`;

/** Resultaat, conclusie en vervolg van één experiment. Is de looptijd om zonder genoeg gegevens, dan is dat de conclusie. */
export function besluit(e, u, dag) {
  const over = dag >= e.looptijd, doel = pct(e.drempel);
  if (!u.klaar) return over ? { resultaat: `${e.minimaal - u.nog} van ${e.minimaal} tellingen`, conclusie: 'Gestopt: te weinig gegevens om iets te concluderen', vervolg: 'Eerst meer bezoek of contacten, daarna opnieuw proberen' } : { resultaat: `Nog ${u.nog} tellingen nodig`, conclusie: null, vervolg: null };
  const gemeten = `${pct(u.deel)} (tussen ${pct(Math.max(0, u.laag))} en ${pct(u.hoog)}), doel ${doel}`;
  if (u.uitkomst === 'ja') return { resultaat: gemeten, conclusie: 'De hypothese klopt', vervolg: e.bij_ja };
  if (u.uitkomst === 'nee') return { resultaat: gemeten, conclusie: 'De hypothese klopt niet', vervolg: e.bij_nee };
  return { resultaat: gemeten, conclusie: over ? 'Geen duidelijk verschil met het doel' : null, vervolg: over ? e.bij_nee : null };
}

export async function experiment({ opslag, lees, nu }) {
  const vorige = Object.fromEntries((await opslag.geheugen('experimenten', [])).map((e) => [e.id, e]));
  const uit = [];
  for (const e of lees('data/agents/experimenten.json').experimenten) {
    const dag = Math.max(0, Math.floor((nu - new Date(e.start)) / 86400000));
    const u = uitslag({ teller: await telling(opslag, e.teller, e.start), noemer: await telling(opslag, e.noemer, e.start), drempel: e.drempel, minimaal: e.minimaal });
    const { id, soort, vraag, hypothese, doelgroep, verwacht, actie, meetmethode, start, looptijd } = e;
    uit.push({ id, soort, vraag, hypothese, doelgroep, verwacht, actie, meetmethode, start, looptijd, dag, ...u, ...besluit(e, u, dag) });
  }
  await opslag.onthoud('experimenten', uit);
  const klaar = uit.filter((e) => e.conclusie && e.conclusie !== vorige[e.id]?.conclusie);
  return {
    samenvatting: uit.map((e) => `${e.vraag} ${e.conclusie ? `${e.conclusie}: ${e.resultaat}` : e.resultaat}.`).join(' ').slice(0, 1500), nieuw: klaar.length,
    vervolg: klaar.filter((e) => e.vervolg).map((e) => ({ sleutel: `experiment:${e.id}`, soort: 'groei.experiment', agent: 'groei', uitvoerder: 'claude', invoer: { titel: e.vervolg, reden: `${e.vraag} ${e.conclusie}: ${e.resultaat}`, openbaar: `${e.vraag} ${e.conclusie}` } })),
  };
}
