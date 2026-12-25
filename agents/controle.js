// Bewijst wat er echt werkt: leest de database (alleen lezen) en laat zien óf iets er is en wanneer het liep.
//   node agents/controle.js            staat van de organisatie
//   node agents/controle.js --bronnen  ook: zijn de openbare bronnen bereikbaar?
// De log is openbaar: geen namen en geen aantallen van leads, mails, berichten, omzet of bezoek
// (test/agents-openbaar.test.js bewaakt dat). De echte cijfers staan in /beheer/.
import { maakApi } from '../scripts/supabase-installeren.js';
import { maakOpslag } from './opslag.js';
import { haal } from './net.js';

export const VRAGEN = {
  'leads per soort en status': `select distinct soort || '/' || status as wat from agents.leads order by 1`,
  'leads per doelgroep': `select segment as wat, bool_or(onderzocht is not null) as onderzocht, bool_or(contactroute is not null) as route, to_char(max(onderzocht), 'MM-DD') as laatst from agents.leads group by 1 order by 1`,
  'toestemming': `select distinct toestemming as wat from agents.leads order by 1`,
  'mails': `select distinct status as wat from agents.mails order by 1`,
  'overgangen in de trechter': `select distinct coalesce(van, '-') || ' → ' || naar as wat from agents.lead_log order by 1`,
  'taken': `select uitvoerder || '/' || status as wat, count(*)::int as n from agents.taken group by 1 order by 2 desc`,
  'laatste uitvoering per taaksoort': `select soort as wat, count(*)::int as n, to_char(max(afgerond), 'MM-DD HH24:MI') as laatst, sum(coalesce((resultaat->>'nieuw')::numeric, 0)) > 0 as iets_nieuws from agents.taken where status = 'klaar' and uitvoerder = 'automaat' group by 1 order by 1`,
  'mislukt': `select soort as wat, left(regexp_replace(fout, '["''].*', ''), 60) as fout, pogingen as n from agents.taken where fout is not null order by id desc limit 10`,
  'besluiten': `select soort || '/' || coalesce(antwoord, 'open') as wat, count(*)::int as n from agents.besluiten group by 1`,
  'weekrapporten': `select r.week as wat, r.gemaild, (select bool_or(b.doorgestuurd) from public.berichten b where b.soort = 'weekrapport') as doorgestuurd from agents.rapporten r order by 1`,
  'berichten per soort': `select soort as wat, bool_and(doorgestuurd) as alles_doorgestuurd from public.berichten group by 1`,
  'metingen (alleen of ze er zijn)': `select maat as wat, count(distinct dag)::int as dagen, to_char(max(dag), 'MM-DD') as laatst from agents.metingen group by 1 order by 1`,
  'teller (alleen of hij telt)': `select soort as wat, count(distinct dag)::int as dagen, to_char(max(dag), 'MM-DD') as laatst from agents.teller group by 1`,
  'geheugen': `select sleutel as wat, to_char(bijgewerkt, 'MM-DD HH24:MI') as laatst, length(waarde::text) as tekens from agents.geheugen order by 1`,
  'vaste klokken in de database': `select j.jobname as wat, j.schedule as ritme, (select d.status from cron.job_run_details d where d.jobid = j.jobid order by d.runid desc limit 1) as laatst from cron.job j order by 1`,
  'hartslag': `select e.key as wat, to_char((e.value #>> '{}')::timestamptz, 'MM-DD HH24:MI') as laatst from agents.geheugen g, jsonb_each(g.waarde) e where g.sleutel = 'hartslag'`,
  'uitval': `select case when sinds is null then 'geen' else waarom end as wat, sinds from private.agents_storing`,
  'versie in Supabase': `select waarde ->> 'versie' as wat, to_char(bijgewerkt, 'MM-DD HH24:MI') as laatst from agents.geheugen where sleutel = 'code'`,
  'reservekopie': `select 'kopieën' as wat, count(*)::int as n, to_char(max(gemaakt), 'MM-DD HH24:MI') as laatst, coalesce(max(jsonb_array_length(inhoud -> 'leads')), 0) > 0 as met_leads from agents.kopieen`,
  'versies van het geheugen': `select door as wat, count(*)::int as n from agents.geheugen_versies group by 1 order by 2 desc`,
  'kansenlijst': `select soort as wat, bool_or((kenmerken ->> 'open')::boolean) as nog_open, to_char(max(gevonden), 'MM-DD') as laatst from agents.kansen group by 1`,
  'koopintentie': `select 'gemeten' as wat, bool_or(koopintentie > 0) as er_is_interesse from agents.leads`,
  'koers': `select waarde ->> 'fase' as wat, waarde ->> 'koers' as koers, waarde -> 'gewichten' as gewichten from agents.geheugen where sleutel = 'strategie'`,
  'twee cijfers': `select waarde ->> 'op' as op, waarde ->> 'organisatie' as organisatie, waarde ->> 'commercieel' as commercieel from agents.geheugen where sleutel = 'kwaliteit'`,
  'sturen op geld': `select (select jsonb_array_length(waarde -> 'scenarios') from agents.geheugen where sleutel = 'economie') as scenarios, (select waarde ->> 'aannames' from agents.geheugen where sleutel = 'economie') as aannames,
    (select string_agg(x.o || ' ' || x.n, ', ' order by x.o) from (select k ->> 'oordeel' as o, count(*) as n from agents.geheugen, jsonb_array_elements(waarde) k where sleutel = 'kanalen' group by 1) x) as kanalen,
    (select string_agg(x.t || ' ' || x.n, ', ' order by x.t) from (select b ->> 'trede' as t, count(*) as n from agents.geheugen, jsonb_array_elements(waarde) b where sleutel = 'betalen' group by 1) x) as betalen`,
  'kwaliteit per thema': `select t.x ->> 'naam' as wat, t.x ->> 'score' as score, (select string_agg((c ->> 'wat') || case when c ->> 'ok' = 'false' then ' ✗' else ' –' end, '; ') from jsonb_array_elements(t.x -> 'controles') c where c ->> 'ok' is distinct from 'true') as nog_niet from agents.geheugen g, jsonb_array_elements(g.waarde -> 'themas') t(x) where g.sleutel = 'kwaliteit'`,
  'live site voor zoekmachines': `select c ->> 'wat' as wat, c ->> 'ok' as goed, c ->> 'bewijs' as bewijs from agents.geheugen, jsonb_array_elements(waarde -> 'controles') c where sleutel = 'vindbaar'`,
  'zoekcijfers (alleen of ze er zijn)': `select b as wat, coalesce(waarde -> b, 'null'::jsonb) <> 'null'::jsonb as gekoppeld from agents.geheugen, unnest(array['google', 'bing', 'index']) b where sleutel = 'zoekdata'`,
  'groeidashboard': `select 'bereik' as wat, waarde ->> 'op' as op, waarde ->> 'dagen' as dagen_geteld, jsonb_array_length(waarde -> 'groepen') as soorten_herkomst from agents.geheugen where sleutel = 'bereik'`,
  'grootte': `select 'database' as wat, round(pg_database_size(current_database()) / 1048576.0)::int as mb`,
};
const regel = (r) => Object.entries(r).map(([k, v]) => (k === 'wat' ? v : `${k}=${v && typeof v === 'object' ? JSON.stringify(v) : v}`)).join('  ');

if (import.meta.url === `file://${process.argv[1]}`) {
  const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
  const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
  for (const [kop, sql] of Object.entries(VRAGEN)) {
    console.log(`\n■ ${kop}`);
    try { const r = await opslag.sql(sql); console.log(r.map((x) => `  ${regel(x)}`).join('\n') || '  (leeg)'); } catch (e) { console.log(`  ✗ ${e.message.slice(0, 120)}`); }
  }
  if (process.argv.includes('--bronnen')) {
    console.log('\n■ Openbare bronnen');
    for (const [naam, url] of [['TenderNed', 'https://www.tenderned.nl/papi/tenderned-rs-tns/v2/publicaties?page=0&size=1'], ['Overheidsorganisaties', 'https://organisaties.overheid.nl/archive/exportOO_gemeenschappelijke_regelingen.xml']]) {
      const a = await haal(url, { ms: 25000, max: 3e7 });
      console.log(`  ${naam}: ${a.status || a.fout}`);
    }
  }
}
