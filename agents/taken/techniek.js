// Automation & Technical: automatiseringen, gratis limieten, gegevenskwaliteit en vastgelopen taken.
import { persoonsgegevens } from '../kern.js';

export async function workflows({ github, nu }) {
  const d = await github(`actions/runs?per_page=100&created=>=${new Date(nu - 2 * 86400000).toISOString().slice(0, 10)}`);
  if (!d) return { samenvatting: 'GitHub is niet gelezen.', nieuw: 0, let_op: 'Geen toegang tot de lijst met automatiseringen.' };
  const laatste = new Map();
  for (const r of d.workflow_runs || []) if (r.status === 'completed' && !['cancelled', 'skipped'].includes(r.conclusion) && !laatste.has(r.path)) laatste.set(r.path, r);
  const stuk = [...laatste.values()].filter((r) => r.conclusion !== 'success' && !/agents\.yml/.test(r.path));
  return {
    samenvatting: stuk.length ? `Mislukt: ${stuk.map((r) => r.name).join(', ')}.` : `Alle ${laatste.size} automatiseringen van de laatste dagen zijn geslaagd.`, nieuw: stuk.length, bronnen: stuk.map((r) => r.html_url),
    vervolg: stuk.map((r) => ({ sleutel: `workflow:${r.path.split('/').pop()}`, soort: 'techniek.workflows', agent: 'techniek', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: `Herstel de automatisering “${r.name}”`, reden: 'laatste run mislukt', link: r.html_url } })),
  };
}

export const GRENS_MB = 500, STOP_BIJ = 0.8, MAIL_PER_DAG = 300;
export async function limieten({ opslag }) {
  const r = (await opslag.sql(`select (pg_database_size(current_database()) / 1048576.0)::float as mb, (select count(*)::int from public.berichten where aangemaakt > now() - interval '1 day') as mail`))[0];
  const vol = r.mb / GRENS_MB, mail = r.mail / MAIL_PER_DAG;
  const pauze = vol >= STOP_BIJ;
  await opslag.onthoud('pauze', { verzamelen: pauze, mb: Math.round(r.mb), mail: r.mail });
  return {
    samenvatting: `Database ${Math.round(r.mb)} van ${GRENS_MB} MB, ${r.mail} van ${MAIL_PER_DAG} mails vandaag.${pauze ? ' Verzamelen is gestopt.' : ''}`, nieuw: pauze || mail >= STOP_BIJ ? 1 : 0,
    let_op: pauze ? 'De gratis database is bijna vol: er worden geen nieuwe leads meer verzameld. Er wordt niets betaald geactiveerd.' : mail >= STOP_BIJ ? 'Bijna aan het gratis aantal mails per dag.' : '',
    metingen: [{ dag: new Date().toISOString().slice(0, 10), maat: 'database_mb', waarde: Math.round(r.mb), bron: 'Postgres' }],
  };
}

export async function gegevens({ opslag }) {
  const rijen = await opslag.sql(`select id, behoefte, contactroute, vervolgactie, kenmerken::text as kenmerken from agents.leads where kanaal <> 'site' and concat(behoefte, contactroute, vervolgactie, kenmerken::text) ~ '@|06[ -]?[0-9]|dhr|mevr|mevrouw|de heer'`);
  const fout = rijen.filter((r) => persoonsgegevens([r.behoefte, r.contactroute, r.vervolgactie, r.kenmerken].join(' ')));
  for (const r of fout) await opslag.sql(`update agents.leads set contactroute = null, vervolgactie = null, kenmerken = '{}' where id = ${Number(r.id)}`);
  const dubbel = (await opslag.sql(`select count(*)::int as n from (select lower(organisatie) from agents.leads where kanaal <> 'site' group by lower(organisatie) having count(*) > 1) x`))[0].n;
  return { samenvatting: `Gegevens gecontroleerd: ${fout.length} leads opgeschoond, ${dubbel} mogelijk dubbele namen.`, nieuw: fout.length, let_op: fout.length ? 'Er stonden persoonsgegevens in leads; die zijn gewist.' : '' };
}

export async function agents({ opslag }) {
  const vrij = await opslag.vrijgeven();
  const mis = await opslag.sql(`select soort, count(*)::int as n, max(fout) as fout from agents.taken where status = 'mislukt' and afgerond > now() - interval '7 days' group by soort`);
  return {
    samenvatting: `${vrij} vastgelopen taken vrijgegeven, ${mis.length} soorten werk mislukt in de laatste week.`, nieuw: vrij + mis.length, let_op: mis.map((m) => `${m.soort}: ${m.fout}`).join('; ').slice(0, 500),
    vervolg: mis.map((m) => ({ sleutel: `herstel:${m.soort}`, soort: 'techniek.agents', agent: 'techniek', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: `Herstel de agenttaak ${m.soort}`, reden: 'drie keer mislukt' } })),
  };
}
