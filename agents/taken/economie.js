// Revenue & Analytics, deel 4: wat levert het op, wat kost het, en wat is er nodig voor
// € 3.000 per maand, en loopt het echt zoals verwacht?
// Drie scenario's uit data/agents/economie.json. Een aanname blijft aanname tot er genoeg geteld is;
// daarna rekent het realistische scenario met de meting.
import { iso, MAANDDOEL, MIN_METING } from '../kern.js';

export const SCENARIOS = ['conservatief', 'realistisch', 'ambitieus'];
const r2 = (n) => Math.round(n * 100) / 100;

/** Eén scenario. w = de waarden van dit scenario, met alleen getallen. */
export function scenario(w, { doel, vast = 0 }) {
  const per1000 = w.advertentie + 1000 * w.klik * w.sluit * w.commissie * w.goedgekeurd * (1 - w.inhouding);
  const bezoek = (bedrag) => (per1000 > 0 ? Math.ceil((Math.max(0, bedrag) / per1000) * 1000 / 12) : null);
  const klanten = Math.ceil(doel / w.prijs), uit = w.aantal_in_mix;
  // Verwachte klantduur in jaren, hoogstens vijf: verder vooruit rekenen is gokken
  const jaren = Math.min(5, 1 / (1 - w.behoud));
  const uren = (n) => w.uren_per_week * 52 + n * w.steun;
  return {
    per1000: r2(per1000), alleenBezoek: bezoek(doel), alleenOrganisaties: klanten, gekwalificeerdNodig: Math.ceil(klanten / w.wordt_klant),
    mix: { organisaties: uit, bezoek: bezoek(doel - uit * w.prijs) }, ltv: Math.round(w.prijs * jaren),
    // Werven kost geen geld (CAC in euro's = 0) maar wel tijd: uren van de eigenaar per nieuwe klant
    cac: { euro: 0, uren: r2((w.uren_per_week * 52) / Math.max(1, uit)) },
    netto: Math.round(doel - vast), perUur: Math.round((doel - vast) / uren(uit)), uren: Math.round(uren(uit)),
  };
}

/** Aannames per scenario; het realistische scenario neemt een meting over zodra die er is. */
export function waarden(cfg, gemeten = {}) {
  const velden = { ...cfg.bezoek, ...cfg.organisaties, ...cfg.eigenaar };
  return SCENARIOS.map((naam, i) => ({ naam, w: Object.fromEntries(Object.entries(velden).map(([k, v]) => [k, i === 1 && gemeten[k] ? gemeten[k].waarde : v.waarden[i]])) }));
}

/** Wat is er al echt gemeten? Alleen met genoeg tellingen, anders blijft het een aanname. */
export function metingen({ bezoek = 0, kliks = 0, conversies = 0, commissie = 0, goedgekeurd = null, beoordeeld = 0, actief = 0, gestopt = 0 }) {
  const m = {};
  if (bezoek >= 1000) m.klik = { waarde: Math.min(1, kliks / bezoek), n: bezoek };
  if (kliks >= 200) m.sluit = { waarde: Math.min(1, conversies / kliks), n: kliks };
  if (conversies >= MIN_METING) m.commissie = { waarde: r2(commissie / conversies), n: conversies };
  if (goedgekeurd !== null && beoordeeld >= MIN_METING) m.goedgekeurd = { waarde: Math.min(1, goedgekeurd), n: beoordeeld };
  if (actief + gestopt >= MIN_METING) m.behoud = { waarde: Math.min(0.99, actief / (actief + gestopt)), n: actief + gestopt };
  return m;
}

const dagenIn = (maand) => new Date(Date.UTC(Number(maand.slice(0, 4)), Number(maand.slice(5)), 0)).getUTCDate();
/** Verwacht naast werkelijk, per maand. Verwacht is het pad van de eigenaar (een plan), werkelijk alleen wat is goedgekeurd.
 *  gemeten: [{ maand, bezoek, goed, wacht, bronnen }]. Zonder inkomstenbron is de omzet niet gemeten (null), nooit nul. */
export function verwachtWerkelijk({ per_maand, pad }, gemeten, { per1000, nu }) {
  const nuMaand = iso(nu).slice(0, 7), per = Object.fromEntries(gemeten.map((g) => [g.maand, g])), laatste = Object.keys(pad).sort().pop();
  const maanden = [...new Set([...Object.keys(pad), ...Object.keys(per), nuMaand])].sort();
  return maanden.map((maand) => {
    const g = per[maand], verwacht = pad[maand] ?? (maand > laatste ? per_maand : null), toekomst = maand > nuMaand;
    const omzet = !toekomst && g?.bronnen > 0 ? r2(g.goed) : null, bezoek = toekomst ? null : g?.bezoek ?? null;
    // De lopende maand vergelijken we met het deel van de maand dat voorbij is
    const deel = maand === nuMaand ? Number(iso(nu).slice(8)) / dagenIn(maand) : 1;
    const verschil = omzet === null || verwacht === null ? null : r2(omzet - verwacht * deel);
    return {
      maand, verwacht, omzet, wacht: omzet === null ? null : r2(Math.max(0, g.wacht)), verschil, bezoek,
      bezoekVerwacht: verwacht === null || !(per1000 > 0) ? null : Math.round((verwacht / per1000) * 1000),
      stand: toekomst ? 'komt' : verwacht === null ? 'aanloop' : verschil === null ? 'niet-gemeten' : verschil >= 0 ? 'op-koers' : 'achter', loopt: maand === nuMaand,
    };
  });
}

// Wat draagt elke agent bij aan omzet? Eén getal uit de administratie, geen oordeel over zichzelf.
const BIJDRAGE = {
  markt: ['nieuwe marktkansen', `select count(*)::int from agents.kansen where gevonden > now() - interval '28 days'`],
  leads: ['organisaties gekwalificeerd', `select count(*)::int from agents.leads where soort = 'klant' and agents.rang(status) >= 2 and onderzocht > now() - interval '28 days'`],
  groei: ['bezoeken', `select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'bron' and dag > current_date - 28`],
  verkoop: ['organisaties met interesse of verder', `select count(distinct lead)::int from agents.lead_log where naar in ('interesse', 'demo', 'pilot', 'klant') and op > now() - interval '28 days'`],
  partners: ['kliks op een partnerlink', `select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'gebeurtenis' and naam like 'partner-%' and dag > current_date - 28`],
  product: ['verbeteringen met een gemeten effect', `select coalesce((select count(*)::int from agents.geheugen g, jsonb_array_elements(g.waarde) e where g.sleutel = 'effecten' and e ->> 'uitkomst' = 'beter'), 0)`],
  cijfers: ['aannames vervangen door een meting', null],
  techniek: ['uren uitval voorkomen of gemeld', null],
};

export async function economie({ opslag, lees, nu }) {
  const cfg = lees('data/agents/economie.json');
  const een = async (q) => (await opslag.sql(q))[0];
  const t = await een(`select (select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'bron' and dag > current_date - 90) as bezoek, (select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'bron' and dag > current_date - 30) as bezoek30,
    (select count(distinct dag)::int from agents.teller where soort = 'bron' and dag > current_date - 30) as dagen30, (select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'gebeurtenis' and naam like 'partner-%' and dag > current_date - 90) as kliks,
    coalesce(sum(waarde) filter (where maat = 'conversies'), 0)::int as conversies, coalesce(sum(waarde) filter (where maat = 'commissie'), 0)::float as commissie from agents.metingen where dag > current_date - 90`);
  const oud = await een(`select coalesce(sum(waarde) filter (where maat = 'commissie_goed'), 0)::float as goed, coalesce(sum(waarde) filter (where maat = 'commissie'), 0)::float as alles, coalesce(sum(waarde) filter (where maat = 'conversies'), 0)::int as n from agents.metingen where dag between current_date - 365 and current_date - 90`);
  const g = await opslag.geheugen('gebruik', {}), omzet = await opslag.geheugen('omzet', {});
  const gemeten = metingen({ ...t, goedgekeurd: oud.alles > 0 ? oud.goed / oud.alles : null, beoordeeld: oud.n, actief: g.actief, gestopt: g.gestopt });
  const scenarios = waarden(cfg, gemeten).map(({ naam, w }) => ({ naam, ...scenario(w, { doel: cfg.doel, vast: cfg.kosten.vast_per_jaar }) }));
  // Wat zou het bezoek van nu per maand opleveren? Pas vanaf een week tellen
  const maand = t.dagen30 >= 7 ? Math.round((t.bezoek30 / t.dagen30) * 30) : null;
  const nuBedrag = maand === null ? null : { bezoek: maand, laag: r2((maand * scenarios[0].per1000) / 1000), midden: r2((maand * scenarios[1].per1000) / 1000), hoog: r2((maand * scenarios[2].per1000) / 1000), soort: 'hypothese' };
  const kl = await een(`select count(*) filter (where status = 'klant')::int as klanten, (select count(distinct lead)::int from agents.lead_log where naar = 'klant' and op > now() - interval '365 days') as nieuw from agents.leads where soort = 'klant'`);
  const jaar = omzet.gerealiseerd?.jaar ?? 0;

  // Verwacht naast werkelijk, per maand; een maand telt als gemeten zodra een partnernetwerk is ingelezen
  const perMaand = await opslag.sql(`select maand, sum(bezoek)::int as bezoek, sum(goed)::float as goed, sum(alles - goed)::float as wacht, sum(bronnen)::int as bronnen from (
      select to_char(dag, 'YYYY-MM') as maand, sum(aantal) as bezoek, 0 as goed, 0 as alles, 0 as bronnen from agents.teller where soort = 'bron' group by 1
      union all select to_char(dag, 'YYYY-MM'), 0, coalesce(sum(waarde) filter (where maat = 'commissie_goed'), 0), coalesce(sum(waarde) filter (where maat = 'commissie'), 0), count(*) filter (where maat = 'omzetbron') from agents.metingen where maat in ('commissie', 'commissie_goed', 'omzetbron') group by 1
    ) x where maand > to_char(current_date - interval '13 months', 'YYYY-MM') group by maand order by maand`);
  const maanden = verwachtWerkelijk(cfg.prognose, perMaand, { per1000: scenarios[1].per1000, nu });

  // Operationeel: hoe goed loopt de organisatie zelf?
  const o = await een(`select count(*) filter (where status = 'klaar')::int as klaar, count(*) filter (where status = 'mislukt')::int as mislukt, round((avg(extract(epoch from afgerond - gestart)) filter (where status = 'klaar'))::numeric, 1)::float as seconden,
    (select count(*)::int from agents.besluiten where beantwoord > now() - interval '28 days') as antwoorden, (select count(*)::int from agents.besluiten where antwoord is null) as vragen from agents.taken where uitvoerder = 'automaat' and afgerond > now() - interval '28 days'`);
  const klok = (await een(`select to_regclass('cron.job_run_details') is not null as er`)).er
    ? await een(`select count(*)::int as n, count(*) filter (where d.status = 'succeeded')::int as goed from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname like 'toeslagbuddy-agents-%' and d.start_time > now() - interval '28 days'`) : { n: 0, goed: 0 };
  const per = await opslag.sql(`select agent, count(*) filter (where status = 'klaar')::int as klaar, count(*) filter (where status = 'mislukt')::int as mislukt, round((sum(extract(epoch from afgerond - gestart)) / 60)::numeric, 1)::float as minuten from agents.taken where uitvoerder = 'automaat' and afgerond > now() - interval '28 days' group by agent order by agent`);
  const agents = [];
  for (const p of per) {
    const [wat, sql] = BIJDRAGE[p.agent] || ['', null];
    const n = p.agent === 'cijfers' ? Object.keys(gemeten).length : sql ? Number(Object.values(await een(sql))[0]) : null;
    agents.push({ ...p, bijdrage: n, wat });
  }
  const uit = {
    op: iso(nu), doel: cfg.doel, maanddoel: MAANDDOEL, maanden, scenarios, gemeten, aannames: Object.keys({ ...cfg.bezoek, ...cfg.organisaties }).filter((k) => !gemeten[k] && k !== 'inhouding').length, nu: nuBedrag,
    werkelijk: { omzet: jaar, kosten: cfg.kosten.vast_per_jaar, netto: r2(jaar - cfg.kosten.vast_per_jaar), klanten: kl.klanten, nieuw: kl.nieuw, cac: kl.nieuw ? { euro: 0, uren: r2(52 / kl.nieuw) } : null, churn: gemeten.behoud ? r2(1 - gemeten.behoud.waarde) : null, perUur: r2(jaar / 52) },
    werk: { klaar: o.klaar, mislukt: o.mislukt, succes: o.klaar + o.mislukt ? r2(o.klaar / (o.klaar + o.mislukt)) : null, seconden: o.seconden, antwoorden: o.antwoorden, vragen: o.vragen, beschikbaar: klok.n ? r2(klok.goed / klok.n) : null, agents },
  };
  await opslag.onthoud('economie', uit);
  const m = scenarios[1], nl = (n) => (n === null ? 'niet haalbaar' : n.toLocaleString('nl-NL'));
  return {
    samenvatting: `Voor € ${nl(cfg.doel)} per jaar zijn ${nl(m.alleenBezoek)} bezoeken per maand nodig, of ${nl(m.alleenOrganisaties)} betalende organisaties, of ${nl(m.mix.organisaties)} organisaties met ${nl(m.mix.bezoek)} bezoeken (realistisch scenario, ${uit.aannames} aannames).`, nieuw: Object.keys(gemeten).length,
  };
}
