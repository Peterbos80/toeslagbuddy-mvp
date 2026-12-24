// Bewijst wat er echt werkt: leest de database (alleen lezen) en laat aantallen zien.
//   node agents/controle.js            staat van de organisatie
//   node agents/controle.js --bronnen  ook: zijn de openbare bronnen bereikbaar?
// De log is openbaar: geen namen, geen omzet, geen bezoekersaantallen.
import { maakApi } from '../scripts/supabase-installeren.js';
import { maakOpslag } from './opslag.js';
import { haal } from './draai.js';

const VRAGEN = {
  'leads per soort en status': `select soort || '/' || status as wat, count(*)::int as n from agents.leads group by 1 order by 2 desc`,
  'leads per doelgroep': `select segment as wat, count(*)::int as n, count(*) filter (where onderzocht is not null)::int as onderzocht, count(*) filter (where contactroute is not null)::int as route from agents.leads group by 1 order by 2 desc`,
  'toestemming': `select toestemming as wat, count(*)::int as n from agents.leads group by 1`,
  'mails': `select status as wat, count(*)::int as n from agents.mails group by 1`,
  'overgangen in de trechter': `select coalesce(van, '-') || ' → ' || naar as wat, count(*)::int as n from agents.lead_log group by 1`,
  'taken': `select uitvoerder || '/' || status as wat, count(*)::int as n from agents.taken group by 1 order by 2 desc`,
  'laatste uitvoering per taaksoort': `select soort as wat, count(*)::int as n, to_char(max(afgerond), 'MM-DD HH24:MI') as laatst, sum(coalesce((resultaat->>'nieuw')::numeric, 0))::int as nieuw from agents.taken where status = 'klaar' and uitvoerder = 'automaat' group by 1 order by 1`,
  'mislukt': `select soort as wat, left(regexp_replace(fout, '["''].*', ''), 60) as fout, pogingen as n from agents.taken where fout is not null order by id desc limit 10`,
  'besluiten': `select soort || '/' || coalesce(antwoord, 'open') as wat, count(*)::int as n from agents.besluiten group by 1`,
  'weekrapporten': `select r.week as wat, r.gemaild, (select bool_or(b.doorgestuurd) from public.berichten b where b.soort = 'weekrapport') as doorgestuurd from agents.rapporten r order by 1`,
  'berichten per soort': `select soort as wat, count(*)::int as n, count(*) filter (where doorgestuurd)::int as doorgestuurd from public.berichten group by 1`,
  'metingen (alleen of ze er zijn)': `select maat as wat, count(distinct dag)::int as dagen, to_char(max(dag), 'MM-DD') as laatst from agents.metingen group by 1 order by 1`,
  'teller (alleen of hij telt)': `select soort as wat, count(distinct dag)::int as dagen, to_char(max(dag), 'MM-DD') as laatst from agents.teller group by 1`,
  'geheugen': `select sleutel as wat, to_char(bijgewerkt, 'MM-DD HH24:MI') as laatst, length(waarde::text) as tekens from agents.geheugen order by 1`,
  'vaste klokken in de database': `select j.jobname as wat, j.schedule as ritme, (select d.status from cron.job_run_details d where d.jobid = j.jobid order by d.runid desc limit 1) as laatst from cron.job j order by 1`,
  'grootte': `select 'database' as wat, round(pg_database_size(current_database()) / 1048576.0)::int as mb`,
};
const regel = (r) => Object.entries(r).map(([k, v]) => (k === 'wat' ? v : `${k}=${v}`)).join('  ');

if (import.meta.url === `file://${process.argv[1]}`) {
  const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
  const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
  for (const [kop, sql] of Object.entries(VRAGEN)) {
    console.log(`\n■ ${kop}`);
    try { const r = await opslag.sql(sql); console.log(r.map((x) => `  ${regel(x)}`).join('\n') || '  (leeg)'); } catch (e) { console.log(`  ✗ ${e.message.slice(0, 120)}`); }
  }
  if (process.argv.includes('--bronnen')) {
    console.log('\n■ TenderNed: wie betaalt voor hulp met geld en regelingen?');
    const B = 'https://www.tenderned.nl/papi/tenderned-rs-tns/v2/publicaties?page=0&size=30';
    for (const z of ['schuldhulpverlening', 'inkomensondersteuning', 'minimaregelingen', 'budgetbeheer', 'financiele zelfredzaamheid', 'armoede', 'vroegsignalering schulden', 'voorzieningen inwoners', 'toeslagen', 'rekentool']) {
      const a = await haal(`${B}&search=${encodeURIComponent(z)}&publicatieDatumVanaf=2025-01-01`, { ms: 25000, max: 5e6 });
      let d = null;
      try { d = JSON.parse(a.tekst); } catch { /* geen JSON */ }
      console.log(`  ${z}: ${a.status || a.fout}, ${d?.totalElements ?? '?'} gevonden, velden ${Object.keys(d || {}).join(',').slice(0, 160)}`);
      for (const p of (d?.content || []).slice(0, 9)) console.log(`    ${p.publicatieDatum} ${p.typePublicatie?.code} ${p.typeOpdracht?.code} ${p.opdrachtgeverNaam?.slice(0, 40)} | ${p.aanbestedingNaam?.slice(0, 90)} | sluit ${p.sluitingsDatum || '-'} | ${p.link?.href || p.publicatieId}`);
    }
  }
}
