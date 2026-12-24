// Growth & Marketing: zoekkansen, landingspagina's en experimenten.
/** Onderwerpen waar Helder geen goed antwoord op had (vaste woordenlijst, nooit de vraag zelf). */
export function zonderAntwoord(rijen) {
  const per = {};
  for (const r of rijen) { const m = r.naam.match(/^helder-(geen-antwoord|twijfel)\/([a-z0-9-]+)$/); if (m) for (const w of m[2].split('-')) per[w] = (per[w] || 0) + r.n * (m[1] === 'twijfel' ? 1 : 2); }
  return Object.entries(per).filter(([w, n]) => n >= 5 && w.length > 2).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([onderwerp, aantal]) => ({ onderwerp, aantal }));
}

export async function zoekkansen({ opslag, lees }) {
  const b = lees('data/behoefte.json');
  if (!b) return { samenvatting: 'De behoeftescan is er nog niet.', nieuw: 0 };
  const o = [];
  for (const m of b.momenten || []) if (!m.bestaat) o.push([90, `moment:${m.pagina}`, `Maak ${m.pagina}: ${m.onderwerp}`, 'dit moment komt eraan en de pagina ontbreekt']);
  for (const h of zonderAntwoord(await opslag.sql(`select naam, sum(aantal)::int as n from agents.teller where soort = 'gebeurtenis' and naam like 'helder-%' and dag > current_date - 28 group by naam`))) o.push([80, `helder:${h.id || h.onderwerp}`, `Helder kon vragen over “${h.kop || h.onderwerp || h.id}” niet beantwoorden`, `${h.aantal || 'meerdere'} keer gevraagd`]);
  for (const n of (b.nieuws || []).slice(0, 5)) o.push([60, `nieuws:${String(n.titel).slice(0, 60)}`, `Nieuws zonder passende uitleg: ${String(n.titel).slice(0, 140)}`, 'past niet bij een bestaand thema']);
  for (const x of (b.officieel || []).slice(0, 5)) o.push([85, `officieel:${x.pagina}`, `Officieel bericht over ${x.pagina}: controleer de tekst`, 'nieuw bericht van de overheid']);
  for (const x of b.oud || []) o.push([40, `oud:${x.pagina || x.slug}`, `Zet ${x.pagina || x.slug} om naar het nieuwe jaar`, 'oud jaartal in de titel']);
  // Hoogstens drie opdrachten per week, de belangrijkste eerst
  const kies = o.sort((a, c) => c[0] - a[0]).slice(0, 3);
  return {
    samenvatting: o.length ? `${o.length} kansen gevonden, ${kies.length} als opdracht klaargezet: ${kies.map((k) => k[2]).join('; ').slice(0, 500)}.` : 'Alle momenten en onderwerpen zijn gedekt.', nieuw: kies.length,
    vervolg: kies.map(([p, sleutel, titel, reden]) => ({ sleutel, soort: 'groei.zoekkansen', agent: 'groei', uitvoerder: 'claude', prioriteit: p / 10, invoer: { titel, reden } })),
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

export async function experiment({ opslag, lees }) {
  const tel = await opslag.sql(`select kanaal, sum(waarde)::float as n from agents.metingen where maat = 'gebeurtenis' and dag > current_date - 28 group by kanaal`);
  const som = (re) => tel.filter((t) => new RegExp(re).test(t.kanaal)).reduce((a, t) => a + t.n, 0);
  const uit = lees('data/agents/experimenten.json').experimenten.map((e) => ({ ...e, u: uitslag({ teller: som(e.teller), noemer: som(e.noemer), drempel: e.drempel, minimaal: e.minimaal }) }));
  await opslag.onthoud('experimenten', uit.map(({ id, vraag, u }) => ({ id, vraag, ...u })));
  const nee = uit.filter((e) => e.u.uitkomst === 'nee');
  return {
    samenvatting: uit.map((e) => `${e.vraag} ${e.u.klaar ? `${e.u.uitkomst === 'onbeslist' ? 'Nog onbeslist' : e.u.uitkomst === 'ja' ? 'Ja' : 'Nee'} (${Math.round(e.u.deel * 1000) / 10}%)` : `Nog ${e.u.nog} tellingen nodig`}.`).join(' '),
    nieuw: uit.filter((e) => e.u.klaar && e.u.uitkomst !== 'onbeslist').length,
    vervolg: nee.map((e) => ({ sleutel: `experiment:${e.id}`, soort: 'groei.experiment', agent: 'groei', uitvoerder: 'claude', invoer: { titel: `Verbeter: ${e.vraag}`, reden: `gemeten ${Math.round(e.u.deel * 1000) / 10}%, doel ${e.drempel * 100}%` } })),
  };
}
