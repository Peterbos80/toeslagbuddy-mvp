// Supabase in één keer instellen vanuit GitHub Actions (workflow "Supabase installeren"),
// zodat de eigenaar geen terminal nodig heeft. Gebruikt de Management API van Supabase.
//
// Nodig als GitHub-secrets (nooit in de repo):
//   SUPABASE_ACCESS_TOKEN  – persoonlijk toegangstoken (supabase.com → Account → Access Tokens)
//   SUPABASE_PROJECT_REF   – de projectcode (de letters in https://<ref>.supabase.co)
//   BREVO_API_KEY          – Brevo API-sleutel (doorsturen van berichten, bewijsmails, herinneringen)
//   BREVO_SMTP_USER, BREVO_SMTP_KEY – Brevo SMTP-login en -sleutel (inlogcodes)
//   DOORSTUUR_EMAIL        – waar formulierberichten heen gaan (bijv. info@toeslagbuddy.nl)
// Optioneel: TRAVELPAYOUTS_TOKEN (live zoeken naar vluchten).
//
// Wat het doet (veilig om opnieuw te draaien):
//  1. pg_cron en pg_net aanzetten;
//  2. de migraties uit supabase/migrations één keer uitvoeren (bijgehouden in een eigen schema);
//  3. inloggen met een code per mail instellen (Brevo-SMTP, site-url, sjablonen);
//  4. geheimen voor de Edge Functions zetten en de database laten weten waar de doorstuurfunctie staat;
//  5. de openbare url en anon key in site.config.js zetten (nooit de service_role key).
// De Edge Functions zelf zet de workflow daarna live met de Supabase CLI.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { maakBrevo, zorgVoorLijsten, zorgVoorSjabloon } from './brevo.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const API = 'https://api.supabase.com/v1';

export function maakApi({ token, ref, haal = fetch }) {
  const roep = async (methode, pad, body) => {
    const r = await haal(`${API}${pad}`, {
      method: methode,
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    const tekst = await r.text();
    if (!r.ok) throw new Error(`${methode} ${pad}: ${r.status} ${tekst.slice(0, 300)}`);
    try {
      return JSON.parse(tekst);
    } catch {
      return tekst;
    }
  };
  return {
    sql: (query) => roep('POST', `/projects/${ref}/database/query`, { query }),
    auth: (instellingen) => roep('PATCH', `/projects/${ref}/config/auth`, instellingen),
    sleutels: () => roep('GET', `/projects/${ref}/api-keys`),
    geheimen: (lijst) => roep('POST', `/projects/${ref}/secrets`, lijst),
  };
}

const sqlTekst = (s) => `'${String(s).replace(/'/g, "''")}'`;

export const VOORBEREIDING = `create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create schema if not exists toeslagbuddy_installatie;
revoke all on schema toeslagbuddy_installatie from public;
create table if not exists toeslagbuddy_installatie.migraties (naam text primary key, uitgevoerd timestamptz not null default now());`;

export async function migreer(api, bestanden) {
  await api.sql(VOORBEREIDING);
  // Heeft de GitHub-koppeling van Supabase een migratie al uitgevoerd? Dan staat
  // die in supabase_migrations.schema_migrations (versie = het getal vóór '_').
  let doorSupabase = [];
  try {
    const r = await api.sql(`select version from supabase_migrations.schema_migrations`);
    doorSupabase = (Array.isArray(r) ? r : []).map((x) => String(x.version));
  } catch {
    /* geen GitHub-koppeling gebruikt */
  }
  const gedaan = [];
  for (const { naam, sql } of bestanden) {
    if (doorSupabase.includes(naam.split('_')[0])) continue;
    const al = await api.sql(`select 1 from toeslagbuddy_installatie.migraties where naam = ${sqlTekst(naam)}`);
    if (Array.isArray(al) && al.length) continue;
    await api.sql(sql);
    await api.sql(`insert into toeslagbuddy_installatie.migraties (naam) values (${sqlTekst(naam)})`);
    gedaan.push(naam);
  }
  return gedaan;
}

export function authInstellingen({ site, smtpUser, smtpKey, afzender }) {
  const mail = `<h2>Je inlogcode</h2>
<p>Vul deze code in op de website:</p>
<p style="font-size:28px;font-weight:bold;letter-spacing:6px">{{ .Token }}</p>
<p>De code is 1 uur geldig. Je kunt ook op deze link klikken: <a href="{{ .ConfirmationURL }}">inloggen</a>.</p>
<p>Heb je dit niet aangevraagd? Dan kun je deze mail negeren.</p>
<p>ToeslagBuddy · ${afzender}</p>`;
  return {
    site_url: site,
    uri_allow_list: [`${site}/pro/app/`, `${site}/familie/app/`, `${site}/deals/jagers/`, `${site}/crm/kantoor/`].join(','),
    external_email_enabled: true,
    mailer_otp_length: 6,
    mailer_otp_exp: 3600,
    smtp_host: 'smtp-relay.brevo.com',
    smtp_port: '587',
    smtp_user: smtpUser,
    smtp_pass: smtpKey,
    smtp_admin_email: afzender,
    smtp_sender_name: 'ToeslagBuddy',
    mailer_subjects_magic_link: 'Je inlogcode voor ToeslagBuddy',
    mailer_templates_magic_link_content: mail,
    mailer_subjects_confirmation: 'Je inlogcode voor ToeslagBuddy',
    mailer_templates_confirmation_content: mail,
    rate_limit_email_sent: 30,
  };
}

// Alleen de openbare anon key; de service_role key komt nooit in de site
export function zetInConfig(tekst, { url, anon, ai }) {
  if (!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url)) throw new Error(`Onverwachte Supabase-url: ${url}`);
  if (!anon || /service_role/.test(Buffer.from(anon.split('.')[1] || '', 'base64').toString())) throw new Error('Geen geldige anon key');
  return tekst.replace(/supabaseUrl: '[^']*'/, `supabaseUrl: '${url}'`).replace(/supabaseAnonKey: '[^']*'/, `supabaseAnonKey: '${anon}'`).replace(/briefAi: (true|false)/, (was) => (ai === undefined ? was : `briefAi: ${Boolean(ai)}`));
}

// Alleen controleren welke onderdelen van de Management API dit token mag gebruiken (verandert niets)
async function test(e) {
  const ref = e.SUPABASE_PROJECT_REF.trim();
  const kop = { Authorization: `Bearer ${e.SUPABASE_ACCESS_TOKEN}`, 'Content-Type': 'application/json' };
  const proef = async (naam, methode, pad, body) => {
    try {
      const r = await fetch(`${API}${pad}`, { method: methode, headers: kop, body: body ? JSON.stringify(body) : undefined });
      const t = await r.text();
      console.log(`${r.ok ? '✓' : '✗'} ${naam}: HTTP ${r.status}${r.ok ? '' : ` ${t.slice(0, 160)}`}`);
      return r.ok ? t : null;
    } catch (x) {
      console.log(`✗ ${naam}: ${x.message}`);
      return null;
    }
  };
  await proef('organisaties', 'GET', '/organizations');
  const project = await proef('project', 'GET', `/projects/${ref}`);
  if (project) {
    try {
      const p = JSON.parse(project);
      console.log(`  project: status ${p.status}, regio ${p.region}, organisatie ${p.organization_id ? 'ja' : '?'}`);
    } catch {
      /* geen json */
    }
  }
  await proef('sleutels (api-keys)', 'GET', `/projects/${ref}/api-keys`);
  await proef('inloginstellingen lezen', 'GET', `/projects/${ref}/config/auth`);
  await proef('pooler (databaseverbinding)', 'GET', `/projects/${ref}/config/database/pooler`);
  await proef('database-query (select 1)', 'POST', `/projects/${ref}/database/query`, { query: 'select 1 as een' });
  await proef('database-query alleen lezen', 'POST', `/projects/${ref}/database/query/read-only`, { query: 'select 1 as een' });
  await proef('geheimen lezen', 'GET', `/projects/${ref}/secrets`);
  await diagnose(maakApi({ token: e.SUPABASE_ACCESS_TOKEN, ref }));
}

// Waarom komt een formulierbericht niet aan? Alleen aantallen, statussen en
// foutcodes: nooit de inhoud, namen of e-mailadressen van berichten.
export const DIAGNOSE = [
  ['berichten', `select count(*)::int as totaal, count(*) filter (where doorgestuurd)::int as doorgestuurd, coalesce(max(pogingen), 0)::int as max_pogingen, to_char(max(aangemaakt) at time zone 'Europe/Amsterdam', 'DD-MM HH24:MI') as laatste from public.berichten`],
  ['instellingen', `select string_agg(sleutel, ', ' order by sleutel) as aanwezig from private.instellingen where sleutel in ('doorstuur_url', 'webhook_geheim')`],
  ['pg_net', `select count(*)::int as geinstalleerd from pg_extension where extname = 'pg_net'`],
  ['geplande taken', `select string_agg(jobname || (case when active then '' else ' (uit)' end), ', ') as taken from cron.job where jobname like 'toeslagbuddy-%'`],
  ['doorstuurpogingen', `select status_code, left(regexp_replace(coalesce(content::text, ''), '[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+', '[adres]', 'g'), 200) as antwoord, left(coalesce(error_msg, ''), 160) as fout, to_char(created at time zone 'Europe/Amsterdam', 'DD-MM HH24:MI') as tijd from net._http_response order by created desc limit 5`],
];
async function diagnose(api) {
  for (const [naam, query] of DIAGNOSE) {
    try {
      console.log(`• ${naam}: ${JSON.stringify(await api.sql(query))}`);
    } catch (x) {
      console.log(`• ${naam}: ${String(x.message).slice(0, 200)}`);
    }
  }
}

// Rooktest van de aanmelding voor herinneringen, zonder echte mail: een
// ongeldig adres moet geweigerd worden, het robotveld stil slagen, en CORS
// alleen voor de eigen site gelden.
export async function rooktestHerinneringen(ref, { haal = fetch, site = 'https://www.toeslagbuddy.nl' } = {}) {
  const url = `https://${ref}.supabase.co/functions/v1/herinnering-aanmelden`;
  const post = (body) => haal(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site }, body: JSON.stringify(body) });
  const uit = [];
  const voorvlucht = await haal(url, { method: 'OPTIONS', headers: { Origin: site, 'Access-Control-Request-Method': 'POST' } });
  uit.push([voorvlucht.status === 204 && voorvlucht.headers.get('access-control-allow-origin') === site, `CORS voor ${site}`]);
  const vreemd = await haal(url, { method: 'OPTIONS', headers: { Origin: 'https://example.com', 'Access-Control-Request-Method': 'POST' } });
  uit.push([!vreemd.headers.get('access-control-allow-origin'), 'geen CORS voor andere sites']);
  const fout = await post({ email: 'geen-adres', onderwerpen: ['zorg'], gestart_op: Date.now() - 10000, website: '' });
  const foutJson = await fout.json().catch(() => ({}));
  uit.push([fout.status === 400 && foutJson.fout === 'email', `ongeldig adres geweigerd (HTTP ${fout.status} ${foutJson.fout ?? ''})`]);
  const robot = await post({ email: 'robot@example.com', onderwerpen: ['zorg'], gestart_op: Date.now() - 10000, website: 'http://spam' });
  uit.push([robot.status === 200, `robotveld stil afgehandeld (HTTP ${robot.status})`]);
  for (const [ok, tekst] of uit) console.log(`${ok ? '✓' : '✗'} Herinneringen: ${tekst}`);
  return uit.every(([ok]) => ok);
}

// Rooktest van de beoordelingen: filter, limiet en database, zonder iets op te
// slaan (het onderdeel 'rooktest' komt nooit in de tabel).
export async function rooktestBeoordelingen(ref, { haal = fetch, site = 'https://www.toeslagbuddy.nl', anon = '' } = {}) {
  const basis = `https://${ref}.supabase.co`;
  const url = `${basis}/functions/v1/beoordeling`;
  const post = async (x) => {
    const r = await haal(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site }, body: JSON.stringify({ onderdeel: 'rooktest', sterren: 3, tekst: '', voornaam: '', website: '', gestart_op: Date.now() - 10000, ...x }) });
    return [r.status, await r.json().catch(() => ({}))];
  };
  const uit = [];
  const voorvlucht = await haal(url, { method: 'OPTIONS', headers: { Origin: site, 'Access-Control-Request-Method': 'POST' } });
  uit.push([voorvlucht.status === 204 && voorvlucht.headers.get('access-control-allow-origin') === site, `CORS voor ${site}`]);
  const [s1, d1] = await post({ sterren: 9 });
  uit.push([s1 === 400 && d1.fout === 'sterren', `ongeldige score geweigerd (HTTP ${s1})`]);
  const [s2, d2] = await post({ tekst: 'Mail mij op test@example.com' });
  uit.push([s2 === 400 && d2.fout === 'persoonsgegevens', `persoonsgegevens geweigerd (HTTP ${s2})`]);
  const [s3, d3] = await post({ tekst: 'Rooktest' });
  uit.push([s3 === 200 && d3.ok === true, `hele keten tot en met de database (HTTP ${s3} ${d3.fout ?? ''})`]);
  const open = await haal(`${basis}/rest/v1/rpc/beoordelingen_openbaar`, { method: 'POST', headers: { apikey: anon, Authorization: `Bearer ${anon}`, 'Content-Type': 'application/json' }, body: '{}' });
  const d = await open.json().catch(() => ({}));
  uit.push([open.status === 200 && Array.isArray(d.teksten), `openbare cijfers leesbaar (HTTP ${open.status})`]);
  for (const [ok, tekst] of uit) console.log(`${ok ? '✓' : '✗'} Beoordelingen: ${tekst}`);
  return uit.every(([ok]) => ok);
}

// Rooktest van BriefBuddy met AI: persoonsgegevens worden geweigerd en, als de sleutel er
// is, schrijft het model één verzonnen verhaal op.
export async function rooktestBriefAi(ref, { haal = fetch, site = 'https://www.toeslagbuddy.nl' } = {}) {
  const url = `https://${ref}.supabase.co/functions/v1/brief-ai`;
  const post = async (verhaal) => {
    const r = await haal(url, { method: 'POST', headers: { 'Content-Type': 'application/json', Origin: site }, body: JSON.stringify({ verhaal, van: 'energie', doel: 'betalen', gestart_op: Date.now() - 10000, website: '' }) });
    return [r.status, await r.json().catch(() => ({}))];
  };
  const uit = [];
  const stand = await haal(url, { headers: { Origin: site } });
  const { ai } = await stand.json().catch(() => ({}));
  uit.push([stand.status === 200 && typeof ai === 'boolean' && stand.headers.get('access-control-allow-origin') === site, `bereikbaar, AI-model ${ai ? 'gekoppeld' : 'nog niet gekoppeld'}`]);
  if (ai) {
    const [s1, d1] = await post('Mijn burgerservicenummer is 123456782 en ik kan dit niet betalen.');
    uit.push([s1 === 400 && d1.fout === 'persoonsgegevens', `persoonsgegevens geweigerd (HTTP ${s1})`]);
    const [s2, d2] = await post('ik kan die 780 euro niet betalen in 1x. ik heb een uitkering en houd per maand 60 euro over. in delen lukt wel');
    uit.push([s2 === 200 && /780/.test(d2.tekst || ''), `verhaal opgeschreven (HTTP ${s2} ${d2.fout ?? ''})`]);
  }
  for (const [ok, tekst] of uit) console.log(`${ok ? '✓' : '✗'} BriefBuddy: ${tekst}`);
  return uit.every(([ok]) => ok);
}

// Rooktest van de agents: wekt de database ze echt, en laten ze een hartslag achter?
export async function rooktestAgents(api, { wacht = 5000, keren = 30 } = {}) {
  const uit = [];
  const [w] = await api.sql(`select private.agents_wekken('test') as ok, now() as sinds`);
  uit.push([w?.ok === true, 'de database kan de agents starten']);
  let slag = null;
  for (let i = 0; w?.ok && i < keren && !slag; i++) {
    await new Promise((klaar) => setTimeout(klaar, wacht));
    slag = (await api.sql(`select waarde ->> 'database' as d from agents.geheugen where sleutel = 'hartslag' and (waarde ->> 'database')::timestamptz > ${sqlTekst(w.sinds)}::timestamptz`))[0]?.d || null;
  }
  uit.push([Boolean(slag), 'de agents draaien in Supabase']);
  if (!slag) {
    const [a] = await api.sql(`select status_code, left(coalesce(error_msg, content::text, ''), 120) as uitleg from net._http_response order by created desc limit 1`).catch(() => []);
    console.log(`  laatste antwoord: ${a ? `HTTP ${a.status_code} ${a.uitleg}` : 'geen'}`);
  }
  for (const [ok, tekst] of uit) console.log(`${ok ? '✓' : '✗'} Agents: ${tekst}`);
  return uit.every(([ok]) => ok);
}

async function main() {
  const e = process.env;
  if (process.argv.includes('--rooktest')) {
    if (!e.SUPABASE_PROJECT_REF) return console.log('SUPABASE_PROJECT_REF ontbreekt.');
    const { default: cfg } = await import('../site.config.js');
    const ref = e.SUPABASE_PROJECT_REF.trim();
    const goed = [await rooktestHerinneringen(ref, { site: cfg.url }), await rooktestBeoordelingen(ref, { site: cfg.url, anon: cfg.pro.supabaseAnonKey }), await rooktestBriefAi(ref, { site: cfg.url })];
    // Zonder Brevo is er geen webhookgeheim en starten de agents alleen via GitHub
    if (e.SUPABASE_ACCESS_TOKEN && e.BREVO_API_KEY && e.DOORSTUUR_EMAIL) goed.push(await rooktestAgents(maakApi({ token: e.SUPABASE_ACCESS_TOKEN, ref })));
    if (!goed.every(Boolean)) process.exitCode = 1;
    return;
  }
  if (process.argv.includes('--opnieuw')) {
    // Berichten die nog niet zijn doorgestuurd meteen opnieuw proberen, daarna laten zien hoe het ging
    if (!e.SUPABASE_ACCESS_TOKEN || !e.SUPABASE_PROJECT_REF) return console.log('SUPABASE_ACCESS_TOKEN of SUPABASE_PROJECT_REF ontbreekt.');
    const api = maakApi({ token: e.SUPABASE_ACCESS_TOKEN, ref: e.SUPABASE_PROJECT_REF.trim() });
    const [r] = await api.sql(`select count(private.bericht_doorsturen(b.id))::int as opnieuw from public.berichten b where not b.doorgestuurd and b.pogingen < 10`);
    console.log(`Opnieuw geprobeerd: ${r?.opnieuw ?? 0} bericht(en)`);
    await new Promise((klaar) => setTimeout(klaar, 20000));
    return diagnose(api);
  }
  if (process.argv.includes('--test')) {
    if (!e.SUPABASE_ACCESS_TOKEN || !e.SUPABASE_PROJECT_REF) return console.log('SUPABASE_ACCESS_TOKEN of SUPABASE_PROJECT_REF ontbreekt.');
    return test(e);
  }
  const nodig = ['SUPABASE_ACCESS_TOKEN', 'SUPABASE_PROJECT_REF'].filter((k) => !e[k]);
  if (nodig.length) {
    console.log(`Ontbrekende GitHub-secrets: ${nodig.join(', ')}. Zie docs/alles-activeren-voor-0-euro.md, stap 8.`);
    process.exitCode = 1;
    return;
  }
  // Brevo (mail) is optioneel: zonder Brevo komen database, live zoeken en de sleutels al
  // klaar; inloggen per mail en het doorsturen van berichten volgen bij een volgende run.
  const brevoMist = ['BREVO_API_KEY', 'BREVO_SMTP_USER', 'BREVO_SMTP_KEY', 'DOORSTUUR_EMAIL'].filter((k) => !e[k]);
  const metBrevo = brevoMist.length === 0;
  const { default: config } = await import('../site.config.js');
  const ref = e.SUPABASE_PROJECT_REF.trim();
  const url = `https://${ref}.supabase.co`;
  const api = maakApi({ token: e.SUPABASE_ACCESS_TOKEN, ref });

  const map = join(ROOT, 'supabase/migrations');
  const bestanden = readdirSync(map).filter((f) => f.endsWith('.sql')).sort().map((naam) => ({ naam, sql: readFileSync(join(map, naam), 'utf8') }));
  const gedaan = await migreer(api, bestanden);
  console.log(gedaan.length ? `✓ Migraties uitgevoerd: ${gedaan.join(', ')}` : '✓ Database was al bijgewerkt');

  if (metBrevo) {
    await api.auth(authInstellingen({ site: config.url, smtpUser: e.BREVO_SMTP_USER, smtpKey: e.BREVO_SMTP_KEY, afzender: config.contactEmail }));
    console.log('✓ Inloggen met een code per mail ingesteld (via Brevo)');
  } else {
    const a = authInstellingen({ site: config.url, smtpUser: '', smtpKey: '', afzender: config.contactEmail });
    await api.auth({ site_url: a.site_url, uri_allow_list: a.uri_allow_list, external_email_enabled: true, mailer_otp_length: a.mailer_otp_length, mailer_otp_exp: a.mailer_otp_exp });
    console.log(`– Inloggen per mail nog zonder Brevo (ontbreekt: ${brevoMist.join(', ')}). Draai deze workflow opnieuw zodra die secrets er zijn.`);
  }

  const geheimen = [{ name: 'DEALS_SITE_URL', value: config.url }];
  let webhook = null;
  if (metBrevo) {
    webhook = randomBytes(32).toString('hex');
    geheimen.push({ name: 'BREVO_API_KEY', value: e.BREVO_API_KEY }, { name: 'DOORSTUUR_EMAIL', value: e.DOORSTUUR_EMAIL }, { name: 'WEBHOOK_SECRET', value: webhook });
  }
  // Herinneringen per e-mail: lijsten en bevestigingssjabloon in Brevo (idempotent)
  if (e.BREVO_API_KEY) {
    try {
      const roep = maakBrevo({ sleutel: e.BREVO_API_KEY });
      const lijsten = await zorgVoorLijsten(roep);
      const sjabloon = await zorgVoorSjabloon(roep, { afzender: { email: config.contactEmail, name: config.naam }, basis: config.url });
      geheimen.push({ name: 'BREVO_LIJSTEN', value: JSON.stringify(lijsten) }, { name: 'BREVO_DOI_SJABLOON', value: String(sjabloon) });
      if (!metBrevo) geheimen.push({ name: 'BREVO_API_KEY', value: e.BREVO_API_KEY });
      console.log(`✓ Herinneringen per mail ingericht in Brevo (${Object.keys(lijsten).length} lijsten, bevestigingssjabloon ${sjabloon})`);
    } catch (err) {
      console.log(`– Herinneringen per mail nog niet ingericht: ${err.message}`);
    }
  }
  // BriefBuddy met AI (gratis pakket van Cloudflare Workers AI); zonder sleutel blijft de knop weg
  if (e.CLOUDFLARE_ACCOUNT_ID && e.CLOUDFLARE_AI_TOKEN) {
    geheimen.push({ name: 'CLOUDFLARE_ACCOUNT_ID', value: e.CLOUDFLARE_ACCOUNT_ID.trim() }, { name: 'CLOUDFLARE_AI_TOKEN', value: e.CLOUDFLARE_AI_TOKEN.trim() });
    console.log('✓ AI-model voor BriefBuddy gekoppeld');
  } else console.log('– BriefBuddy nog zonder AI-model (CLOUDFLARE_ACCOUNT_ID en CLOUDFLARE_AI_TOKEN ontbreken, zie docs/briefbuddy.md)');
  if (e.TRAVELPAYOUTS_TOKEN) geheimen.push({ name: 'TRAVELPAYOUTS_TOKEN', value: e.TRAVELPAYOUTS_TOKEN });
  if (e.BOL_CLIENT_ID && e.BOL_CLIENT_SECRET) geheimen.push({ name: 'BOL_CLIENT_ID', value: e.BOL_CLIENT_ID }, { name: 'BOL_CLIENT_SECRET', value: e.BOL_CLIENT_SECRET });
  await api.geheimen(geheimen);
  if (webhook) {
    await api.sql(`insert into private.instellingen (sleutel, waarde) values
  ('doorstuur_url', ${sqlTekst(`${url}/functions/v1/bericht-doorsturen`)}),
  ('agents_url', ${sqlTekst(`${url}/functions/v1/agents`)}),
  ('webhook_geheim', ${sqlTekst(webhook)})
on conflict (sleutel) do update set waarde = excluded.waarde;`);
  }
  console.log(`✓ Geheimen voor de Edge Functions gezet${metBrevo ? '' : ' (zonder mail)'}`);

  const sleutels = await api.sleutels();
  const anon = (Array.isArray(sleutels) ? sleutels : []).find((k) => k.name === 'anon')?.api_key;
  const pad = join(ROOT, 'site.config.js');
  writeFileSync(pad, zetInConfig(readFileSync(pad, 'utf8'), { url, anon, ai: Boolean(e.CLOUDFLARE_ACCOUNT_ID && e.CLOUDFLARE_AI_TOKEN) }));
  console.log('✓ Openbare url en anon key in site.config.js gezet');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
