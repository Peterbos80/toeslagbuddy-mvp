// Revenue & Analytics: meten, een eerlijke prognose en leren wat werkt.
import { iso, DAG, geleerd } from '../kern.js';

export const JAARDOEL = 20000;
const meting = (dag, maat, waarde, bron, kanaal = 'totaal') => ({ dag, maat, kanaal, waarde, bron, soort: 'meting' });

export async function meten({ opslag, tradetracker, nu }) {
  const gisteren = iso(nu - DAG), vandaag = iso(nu);
  const m = [], ontbreekt = [];
  for (const r of await opslag.sql(`select soort, count(*)::int as n from public.berichten where soort <> 'weekrapport' and (aangemaakt at time zone 'Europe/Amsterdam')::date = '${gisteren}' group by soort`)) m.push(meting(gisteren, 'berichten', r.n, 'formulieren', r.soort));
  const b = (await opslag.sql(`select count(*)::int as n, coalesce(round(avg(sterren), 2), 0)::float as gem from public.beoordelingen`))[0];
  m.push(meting(vandaag, 'beoordelingen', b.n, 'beoordelingen op de site'));
  for (const r of await opslag.sql(`select status, count(*)::int as n from agents.leads group by status`)) m.push(meting(vandaag, 'leads', r.n, 'leadadministratie', r.status));
  // Eigen teller: de laatste drie dagen, zodat een gemiste run geen gat laat
  const t = await opslag.sql(`select to_char(dag, 'YYYY-MM-DD') as dag, soort, naam, sum(aantal)::int as n from agents.teller where dag between date '${gisteren}' - 2 and date '${gisteren}' group by dag, soort, naam order by n desc`);
  const bezoek = {}, weergave = {}, aantal = {};
  for (const r of t) {
    if (r.soort === 'pagina') weergave[r.dag] = (weergave[r.dag] || 0) + r.n;
    else if (r.soort === 'bron') { bezoek[r.dag] = (bezoek[r.dag] || 0) + r.n; if ((aantal[`b${r.dag}`] = (aantal[`b${r.dag}`] || 0) + 1) <= 15) m.push(meting(r.dag, 'verwijzer', r.n, 'eigen teller', r.naam.slice(0, 80))); }
    else if (r.soort === 'gebeurtenis' && (aantal[`g${r.dag}`] = (aantal[`g${r.dag}`] || 0) + 1) <= 150) m.push(meting(r.dag, 'gebeurtenis', r.n, 'eigen teller', r.naam.slice(0, 80)));
  }
  for (const [dag, n] of Object.entries(weergave)) m.push(meting(dag, 'weergaven', n, 'eigen teller'), meting(dag, 'bezoeken', bezoek[dag] || 0, 'eigen teller'));
  if (!t.length) ontbreekt.push('bezoekcijfers: de teller telde de laatste drie dagen niets');
  // Goedkeuren duurt soms maanden: steeds de laatste 120 dagen opnieuw lezen
  const tt = await tradetracker(iso(nu - 120 * DAG), vandaag);
  if (tt) {
    const per = {};
    for (const t of tt) { const x = (per[t.dag] ||= { som: 0, n: 0, goed: 0 }); if (!/rejected/i.test(t.status)) { x.som += t.commissie; x.n++; } if (/accepted|approved/i.test(t.status)) x.goed += t.commissie; }
    for (const [dag, x] of Object.entries(per)) m.push(meting(dag, 'commissie', Math.round(x.som * 100) / 100, 'TradeTracker', 'tradetracker'), meting(dag, 'conversies', x.n, 'TradeTracker', 'tradetracker'), meting(dag, 'commissie_goed', Math.round(x.goed * 100) / 100, 'TradeTracker', 'tradetracker'));
    m.push(meting(vandaag, 'omzetbron', 1, 'TradeTracker', 'tradetracker'));
  } else ontbreekt.push('TradeTracker');
  // Daisycon schrijft zijn dagtotalen zelf, in de dagelijkse partnerrun (scripts/partners/daisycon.js)
  if (!(await opslag.sql(`select 1 as x from agents.metingen where maat = 'omzetbron' and kanaal = 'daisycon' and dag > date '${vandaag}' - 3 limit 1`)).length) ontbreekt.push('Daisycon');
  await opslag.onthoud('ontbreekt', ontbreekt);
  return { samenvatting: `${m.length} waarden gemeten.${ontbreekt.length ? ` Ontbreekt: ${ontbreekt.join(', ')}.` : ''}`, metingen: m, nieuw: m.length };
}

/** Prognose per maand uit conversies en commissie, met een eerlijke bandbreedte. */
export function voorspel({ dagen, commissie, conversies }) {
  if (dagen < 14 || conversies < 5) return { soort: 'te-weinig', dagen, conversies, nodig: Math.max(0, 5 - conversies) };
  const perMaand = (commissie / dagen) * 30;
  const marge = 1.64 / Math.sqrt(conversies);
  return { soort: 'hypothese', dagen, conversies, laag: Math.max(0, Math.round(perMaand * (1 - marge))), midden: Math.round(perMaand), hoog: Math.round(perMaand * (1 + marge)), deelVanDoel: Math.round(((perMaand * 12) / JAARDOEL) * 100) };
}

/** Vier soorten omzet, nooit bij elkaar opgeteld: gerealiseerd, in afwachting, verwacht en mogelijk. */
export function omzetsoorten({ goed365 = 0, goed30 = 0, commissie120 = 0, goed120 = 0, prognose, kansen = [], hypothese = 0 }) {
  const KANS = { interesse: 0.1, demo: 0.2, pilot: 0.3 };
  return {
    gerealiseerd: { jaar: Math.round(goed365 * 100) / 100, maand: Math.round(goed30 * 100) / 100, soort: 'meting', uitleg: 'goedgekeurde commissies' },
    wacht: { bedrag: Math.max(0, Math.round((commissie120 - goed120) * 100) / 100), soort: 'meting', uitleg: 'geregistreerd, nog niet goedgekeurd; een deel valt af' },
    verwacht: prognose?.soort === 'hypothese' ? { laag: prognose.laag * 12, hoog: prognose.hoog * 12, soort: 'hypothese', uitleg: 'per jaar, als het zo doorgaat' } : { soort: 'te-weinig', uitleg: 'te weinig gegevens' },
    mogelijk: { bedrag: Math.round(kansen.reduce((a, k) => a + k.waarde * (KANS[k.status] || 0), 0)), soort: 'aanname', uitleg: 'organisaties met interesse × kans; betaald kan pas met een KvK-nummer' },
    hypothese: { bedrag: Math.round(hypothese * 0.05), soort: 'hypothese', uitleg: 'als 1 op de 20 gekwalificeerde organisaties klant wordt; nog nergens getoetst' },
  };
}

export async function prognose({ opslag, nu }) {
  const r = (await opslag.sql(`select coalesce(sum(waarde) filter (where maat = 'commissie'), 0)::float as commissie, coalesce(sum(waarde) filter (where maat = 'conversies'), 0)::int as conversies,
    (select count(distinct dag)::int from agents.metingen where maat = 'omzetbron' and dag > current_date - 90) as dagen from agents.metingen where dag > current_date - 90`))[0];
  const klanten = Number((await opslag.sql(`select count(*)::int as n from agents.leads where status = 'klant'`))[0].n);
  const p = { ...voorspel({ dagen: r.dagen, commissie: r.commissie, conversies: r.conversies }), klanten, commissie90: r.commissie };
  await opslag.onthoud('prognose', p);
  const o = (await opslag.sql(`select coalesce(sum(waarde) filter (where maat = 'commissie_goed' and dag > current_date - 365), 0)::float as goed365, coalesce(sum(waarde) filter (where maat = 'commissie_goed' and dag > current_date - 30), 0)::float as goed30, coalesce(sum(waarde) filter (where maat = 'commissie' and dag > current_date - 120), 0)::float as commissie120, coalesce(sum(waarde) filter (where maat = 'commissie_goed' and dag > current_date - 120), 0)::float as goed120,
    (select coalesce(sum(waarde_per_jaar), 0)::float from agents.leads where soort = 'klant' and status = 'gekwalificeerd') as hypothese from agents.metingen`))[0];
  const kansen = (await opslag.sql(`select status, coalesce(waarde_per_jaar, 0)::float as waarde from agents.leads where soort = 'klant' and status in ('interesse', 'demo', 'pilot')`));
  await opslag.onthoud('omzet', { op: iso(nu), ...omzetsoorten({ ...o, prognose: p, kansen }) });
  return { samenvatting: p.soort === 'te-weinig' ? `Nog te weinig gegevens voor een prognose: ${p.conversies} conversies in ${p.dagen} gemeten dagen (nodig: 5 conversies in 14 dagen).` : `Prognose € ${p.laag}–€ ${p.hoog} per maand op grond van ${p.conversies} conversies in ${p.dagen} dagen.`, nieuw: 1 };
}

export async function leren({ opslag }) {
  // Doelgroepen: wie reageert er op contact?
  const seg = await opslag.sql(`select l.segment, count(distinct l.id) filter (where g.naar = 'benaderd')::int as geprobeerd, count(distinct l.id) filter (where g.naar in ('interesse', 'demo', 'pilot', 'klant'))::int as gelukt
    from agents.leads l join agents.lead_log g on g.lead = l.id group by l.segment`);
  const bezwaren = await opslag.sql(`select bezwaar, count(*)::int as n from agents.leads where bezwaar is not null group by bezwaar order by n desc limit 5`);
  // Agents: welk werk levert vaker iets op? Bijsturen binnen 0,7–1,3, zodat niets ooit stilvalt
  const werk = await opslag.sql(`select agent, count(*)::int as n, count(*) filter (where coalesce((resultaat->>'nieuw')::numeric, 0) > 0)::int as raak from agents.taken where status = 'klaar' and afgerond > now() - interval '60 days' group by agent`);
  const doelgroepen = Object.fromEntries(seg.map((s) => [s.segment, geleerd(s.gelukt, s.geprobeerd)]));
  const gewichten = Object.fromEntries(werk.filter((w) => w.n >= 10).map((w) => [w.agent, Math.round((0.7 + 0.6 * (w.raak / w.n)) * 100) / 100]));
  await opslag.onthoud('geleerd', { doelgroepen, bezwaren, gewichten });
  const gemeten = Object.entries(doelgroepen).filter(([, g]) => g.soort === 'meting');
  return { samenvatting: gemeten.length ? `Gemeten reactie: ${gemeten.map(([k, g]) => `${k} ${Math.round(g.kans * 100)}%`).join(', ')}.` : `Nog geen doelgroep met tien of meer contacten; de kansen blijven hypotheses.`, nieuw: gemeten.length };
}
