// Het CRM van een echt kantoor (/crm/kantoor/): de echte schermen tegen een echte Postgres (PGlite) met onze migraties.
// Alleen het versturen van de inlogcode en de app op de telefoon zijn nagedaan.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { axeBron, start } from './helpers.js';
import { nieuweDb } from '../db/helpers.js';
import { VERSIE, tekst } from '../../src/calc/overeenkomst.js';

let s, db, baas; const fouten = [], buiten = [], namen = new Map();
const WW = 'vier rode fietsen buiten', CLIENT = 'Zonneveld';
before(async () => {
  [s, db] = await Promise.all([start(), nieuweDb()]);
  baas = await db.gebruiker('baas@toeslagbuddy.nl'); baas.aal = 'aal2';
  await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [baas.id]); await db.sql('insert into public.beheerders (user_id) values ($1)', [baas.id]);
});
after(async () => { await s?.stop(); assert.deepEqual(fouten, []); assert.deepEqual(buiten, [], 'praat alleen met deze site en onze database'); });

// Nagedaan: het deel van de Supabase-bibliotheek dat het CRM gebruikt. De databasefuncties zelf zijn echt.
const NEP = `window.supabase = { createClient: () => {
  const S = 'nep-sessie', lees = () => JSON.parse(localStorage.getItem(S) || 'null'), zet = (x) => localStorage.setItem(S, JSON.stringify(x)), ok = (data) => ({ data, error: null }), mis = (message) => ({ data: null, error: { message } });
  return { rpc: async (naam, args) => { const r = await window.nepRpc(lees(), naam, args); return r.fout ? mis(r.fout) : ok(r.uit); }, auth: {
    getSession: async () => ok({ session: lees() ? { user: lees() } : null }), signOut: async () => { localStorage.removeItem(S); return ok(null); }, refreshSession: async () => ok(null),
    signInWithOtp: async ({ email }) => ok({ email }), verifyOtp: async ({ email, token }) => { if (token !== '123456') return mis('Token has expired or is invalid'); const u = await window.nepGebruiker(email); zet(u); return ok({ user: u }); },
    mfa: { getAuthenticatorAssuranceLevel: async () => ok({ currentLevel: lees().aal || 'aal1', nextLevel: (await window.nepFactor(lees().id)) ? 'aal2' : 'aal1' }), listFactors: async () => ok({ all: [], totp: (await window.nepFactor(lees().id)) ? [{ id: 'f' }] : [] }),
      enroll: async () => ok({ id: 'f', totp: { qr_code: 'data:image/svg+xml;utf-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><rect width="9" height="9"/></svg>'), secret: 'ABCDEF' } }), unenroll: async () => ok(null),
      challengeAndVerify: async ({ code }) => { if (code !== '654321') return mis('Invalid TOTP code entered'); await window.nepFactor(lees().id, true); zet({ ...lees(), aal: 'aal2' }); return ok(null); } } } }; } };`;
async function apparaat(opties = {}) {
  const ctx = await s.browser.newContext({ viewport: { width: 1360, height: 900 }, acceptDownloads: true, ...opties }), p = await ctx.newPage();
  p.on('pageerror', (e) => fouten.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); });
  p.on('request', (r) => { if (!r.url().startsWith(s.basis) && !/^(data|blob):/.test(r.url())) buiten.push(r.url()); });
  await ctx.exposeFunction('nepRpc', async (u, naam, args) => {
    const a = Object.fromEntries(Object.entries(args || {}).map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v]));
    try { return { uit: await db.rpc(u, naam, a) }; } catch (e) { return { fout: e.message }; }
  });
  await ctx.exposeFunction('nepGebruiker', async (email) => { if (!namen.has(email)) namen.set(email, await db.gebruiker(email)); const { id } = namen.get(email); return { id, email }; });
  await ctx.exposeFunction('nepFactor', async (id, zet) => { if (zet) await db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [id]); return (await db.sql(`select 1 from auth.mfa_factors where user_id = $1`, [id])).length > 0; });
  await ctx.route('**/js/vendor/supabase.js', (r) => r.fulfill({ contentType: 'text/javascript', body: NEP }));
  await ctx.route(/\/crm\/kantoor\/(\?.*)?$/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace('id="tb-config">{}<', `id="tb-config">{"supabaseUrl":"${s.basis}","supabaseAnonKey":"x"}<`) }); });
  return { ctx, p };
}
const kop = (p, t) => p.getByRole('heading', { level: 1, name: t }).waitFor({ timeout: 15000 });
const klik = (p, naam) => p.getByRole('button', { name: naam, exact: true }).click();
async function tot(p, email, app = 'Aanzetten') {
  await kop(p, 'Inloggen bij je kantoor'); await p.fill('#email', email); await klik(p, 'Stuur mij een code');
  await kop(p, 'Vul de code in'); await p.fill('#code', '123456'); await klik(p, 'Verder');
  await p.locator('#app').waitFor(); await p.fill('#app', '654321'); await klik(p, app);
}
async function axe(p, waar) {
  await p.waitForTimeout(300);
  if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axeBron);
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] }));
  assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`), [], waar);
}
const opgeslagen = (soort) => db.sql('select id, versie, data from public.crm_regels where soort = $1 and data is not null', [soort]);
const wacht = async (f, wat) => { for (let i = 0; i < 50; i++) { if (await f()) return; await new Promise((r) => setTimeout(r, 100)); } assert.fail(wat); };

test('nieuw kantoor: account, tweede stap, wachten op de overeenkomst, inrichten, cliënt bewaren', async () => {
  const { ctx, p } = await apparaat();
  await p.goto(`${s.basis}/crm/kantoor/`); await kop(p, 'Inloggen bij je kantoor'); await axe(p, 'inloggen');
  await p.fill('#email', 'eigenaar@kantoor.nl'); await klik(p, 'Stuur mij een code'); await kop(p, 'Vul de code in');
  await p.fill('#code', '000000'); await klik(p, 'Verder'); await p.getByRole('alert').filter({ hasText: 'klopt niet' }).waitFor();
  await p.fill('#code', '123456'); await klik(p, 'Verder');
  await kop(p, 'Zet de tweede stap aan'); await axe(p, 'tweede stap'); await p.fill('#app', '654321'); await klik(p, 'Aanzetten');
  await kop(p, 'Hoe heet je kantoor?'); await p.fill('#kantoor', 'Bewind Voorbeeld'); await klik(p, 'Kantoor aanmaken');
  // Zolang de eigenaar van ToeslagBuddy niet tekende: wachten. Daarna tekent het kantoor zelf.
  await kop(p, 'Nog één stap: de overeenkomst'); await axe(p, 'wachten'); assert.match(await p.locator('main').innerText(), /eigenaar@kantoor\.nl/);
  await db.rpc(baas, 'beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: 'Peter Bos' });
  await klik(p, 'Kijk of het al kan'); await kop(p, 'Lees en teken de overeenkomst'); await axe(p, 'tekenen');
  assert.match(await p.locator('[data-overeenkomst]').innerText(), /8\. Als er iets misgaat[\s\S]*Supabase/); assert.equal(await p.inputValue('#kantoornaam'), 'Bewind Voorbeeld');
  await p.fill('#naam', 'Anna Voorbeeld'); await p.fill('#functie', 'eigenaar'); await klik(p, 'Ik teken namens mijn kantoor'); await p.getByRole('alert').filter({ hasText: 'vinkje' }).waitFor();
  await p.getByRole('checkbox').check(); await klik(p, 'Ik teken namens mijn kantoor'); await kop(p, 'Kies een kantoorwachtwoord'); await axe(p, 'inrichten');
  await p.fill('#nieuw', 'kort'); await p.fill('#nogmaals', 'kort'); await klik(p, 'Op slot zetten'); await p.getByRole('alert').filter({ hasText: '14 tekens' }).waitFor();
  await p.fill('#nieuw', WW); await p.fill('#nogmaals', WW); await klik(p, 'Op slot zetten'); await kop(p, 'Bewaar je herstelcode'); await axe(p, 'herstelcode');
  const code = await p.locator('[data-herstelcode]').innerText(); assert.match(code, /^([A-Z2-9]{4}-){5}[A-Z2-9]{4}$/);
  assert.ok(await p.getByRole('button', { name: 'Verder' }).isDisabled()); await p.getByRole('checkbox').check(); await klik(p, 'Verder');
  await p.goto(`${s.basis}/crm/kantoor/#/contacts/create`).catch(() => {}); await p.locator('input[name=last_name]').waitFor({ timeout: 15000 });
  await p.fill('input[name=first_name]', 'Anna'); await p.fill('input[name=last_name]', CLIENT); await p.fill('input[name=title]', 'K-1'); await p.getByRole('button', { name: /^(Opslaan|Cliënt toevoegen|Aanmaken)/ }).first().click();
  await wacht(async () => (await opgeslagen('contacts')).length === 1, 'cliënt staat op de server');
  const server = JSON.stringify([await db.sql('select * from public.crm_regels'), await db.sql('select * from public.crm_sleutels')]); assert.ok(!server.includes(CLIENT) && !server.includes(WW) && !server.includes(code), 'de server ziet niets leesbaars');
  const inBrowser = await p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage })); assert.ok(!inBrowser.includes(CLIENT) && !inBrowser.includes(WW), 'niets leesbaars achtergelaten in de browser');
  await ctx.close();
});

test('ander apparaat: wachtwoord nodig, gegevens terug, collega uitnodigen, samen werken, downloaden en weghalen', async () => {
  const { ctx, p } = await apparaat(); p.on('dialog', (d) => d.accept());
  await p.goto(`${s.basis}/crm/kantoor/`); await tot(p, 'eigenaar@kantoor.nl', 'Verder');
  await kop(p, 'Open Bewind Voorbeeld'); await p.fill('#slot', 'fout wachtwoord hier'); await klik(p, 'Openen'); await p.getByRole('alert').filter({ hasText: 'klopt niet' }).waitFor(); await axe(p, 'openen');
  await p.fill('#slot', WW); await klik(p, 'Openen'); await p.getByRole('button', { name: 'Mijn account' }).click(); await p.getByText('Kantoor beheren').click();
  await kop(p, 'Bewind Voorbeeld'); assert.match(await p.locator('[data-beheren]').innerText(), /Gratis tot en met/); await axe(p, 'beheren');
  await p.fill('#collega', 'collega@kantoor.nl'); await klik(p, 'Nodig uit'); await p.getByText('collega@kantoor.nl krijgt zo een mail').waitFor(); const link = await p.locator('[data-uitnodiging]').innerText(); assert.match(link, /\/crm\/kantoor\/\?uitnodiging=[0-9a-f]{64}$/);
  const [bestand] = await Promise.all([p.waitForEvent('download'), klik(p, 'Download alles')]); const { readFile } = await import('node:fs/promises'); assert.ok((await readFile(await bestand.path(), 'utf8')).includes(CLIENT));
  const [ov] = await Promise.all([p.waitForEvent('download'), klik(p, 'Download de overeenkomst')]); assert.match(await readFile(await ov.path(), 'utf8'), /Door: Anna Voorbeeld, eigenaar[\s\S]*Namens ToeslagBuddy: Peter Bos/);
  await klik(p, 'Bekijk het logboek'); await p.getByText('richtte het kantoor in').waitFor();
  // De collega, op een telefoon
  const c = await apparaat({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await c.p.goto(link); await tot(c.p, 'collega@kantoor.nl'); await kop(c.p, 'Open Bewind Voorbeeld'); assert.ok(!c.p.url().includes('uitnodiging'), 'de link blijft niet in de adresbalk staan');
  await c.p.fill('#slot', WW); await klik(c.p, 'Openen'); await c.p.goto(`${s.basis}/crm/kantoor/#/contacts`).catch(() => {}); await c.p.getByText(CLIENT).first().waitFor({ timeout: 15000 });
  await c.p.waitForTimeout(1500); assert.ok(!(await c.p.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }))).includes(CLIENT), 'op de telefoon blijft niets leesbaars achter');
  // De eigenaar wijzigt; de collega ziet het zonder te vernieuwen
  await klik(p, 'Terug naar je cliënten'); await p.evaluate(() => { location.hash = '#/contacts'; }); await p.getByText(CLIENT).first().click(); await p.getByRole('link', { name: 'Cliënt aanpassen' }).first().click({ timeout: 5000 });
  await p.fill('input[name=last_name]', 'Zonneveld-Smit'); await p.getByRole('button', { name: /^Opslaan/ }).click(); await wacht(async () => (await opgeslagen('contacts'))[0].versie >= 2, 'wijziging opgeslagen');
  await c.p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await c.p.getByText('Zonneveld-Smit').first().waitFor({ timeout: 8000 });
  await c.ctx.close();
  await p.getByRole('button', { name: 'Mijn account' }).click(); await p.getByText('Kantoor beheren').click(); await klik(p, 'Weghalen'); await p.getByText('collega@kantoor.nl').waitFor({ state: 'detached' });
  await ctx.close();
});

test('uitgenodigde collega zonder link: eigen e-mailadres is genoeg', async () => {
  const eigenaar = namen.get('eigenaar@kantoor.nl'); await db.rpc({ ...eigenaar, aal: 'aal2' }, 'crm_uitnodigen', { p_email: 'tweede@kantoor.nl' });
  const { ctx, p } = await apparaat({ viewport: { width: 390, height: 800 }, isMobile: true, hasTouch: true });
  await p.goto(`${s.basis}/crm/kantoor/`); await tot(p, 'tweede@kantoor.nl'); await kop(p, 'Werk mee bij Bewind Voorbeeld'); await axe(p, 'uitgenodigd'); await klik(p, 'Meedoen'); await kop(p, 'Open Bewind Voorbeeld'); await ctx.close();
});

test('cliënt vult zelf in via een link: het kantoor ziet het en neemt het over, de server leest niets', async () => {
  const { ctx, p } = await apparaat(); await p.goto(`${s.basis}/crm/kantoor/`); await tot(p, 'eigenaar@kantoor.nl', 'Verder'); await p.fill('#slot', WW); await klik(p, 'Openen'); await p.getByRole('button', { name: 'Mijn account' }).waitFor();
  await p.evaluate(() => { location.hash = '#/contacts'; }); await p.getByText('Zonneveld-Smit').first().click({ timeout: 8000 }); await p.getByRole('button', { name: 'Laat Anna het invullen' }).click(); await p.locator('[data-verzoek]').waitFor();
  assert.equal(await p.getByRole('link', { name: 'Vul zelf in als cliënt' }).count(), 0, 'die knop is alleen voor de demo'); const link = decodeURIComponent(await p.getByRole('link', { name: 'Mail', exact: true }).getAttribute('href')).match(/http\S+\/invullen\/#\S+/)[0];
  // De cliënt, op een eigen telefoon en zonder account
  const c = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  await c.route(/\/invullen\/$/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/(id="tb-config">)(\{.*?\})(<)/, (_, a1, x, b) => a1 + JSON.stringify({ ...JSON.parse(x), supabaseUrl: s.basis, supabaseAnonKey: 'x' }) + b) }); });
  await c.route('**/rest/v1/rpc/*', async (r) => { const naam = r.request().url().split('/').pop(); if (naam === 'tel_bezoek') return r.fulfill({ status: 204, body: '' }); const a = Object.fromEntries(Object.entries(r.request().postDataJSON()).map(([k, v]) => [k, v && typeof v === 'object' ? JSON.stringify(v) : v])); try { await r.fulfill({ json: await db.rpc(null, naam, a) }); } catch (e) { await r.fulfill({ status: 400, json: { message: e.message } }); } });
  const q = await c.newPage(); q.on('pageerror', (e) => fouten.push(e.message)); await q.goto(link); await q.locator('[data-invullen] form').waitFor(); assert.match(await q.locator('.iv-wie').innerText(), /Bewind Voorbeeld/);
  await q.fill('#iv-leeftijd', '52'); await q.locator('[data-veld=partner] .bh-keuze', { hasText: 'Nee' }).click(); await q.locator('[data-veld=wonen] .bh-keuze', { hasText: 'Ik huur' }).click(); await q.fill('#iv-kale_huur', '590'); await q.fill('#iv-inkomen', '18.500'); await q.fill('#iv-opmerking', 'Bel mij na vijf uur');
  await q.getByRole('button', { name: 'Verstuur naar mijn hulpverlener' }).click(); await q.getByRole('heading', { name: 'Klaar. Je antwoorden zijn verstuurd' }).waitFor(); await c.close();
  const rij = JSON.stringify(await db.sql('select * from public.crm_formulieren')); assert.ok(!/Bel mij|18500|590"/.test(rij), 'op de server staat alleen onleesbare tekst');
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); const vak = p.locator('[data-ingevuld]'); await vak.waitFor({ timeout: 25000 }); assert.match(await vak.innerText(), /18500[\s\S]*Bel mij na vijf uur/); await axe(p, 'antwoord binnen');
  await vak.getByRole('button', { name: 'Neem over' }).click(); await vak.waitFor({ state: 'detached' }); await wacht(async () => (await db.sql('select count(*)::int as n from public.crm_formulieren'))[0].n === 0, 'na overnemen is het van de server gewist');
  await p.getByText('Recht op', { exact: true }).waitFor(); await ctx.close();
});

test('per ongeluk weggegooid: de eigenaar zet zelf een eerdere dag terug', async () => {
  const { ctx, p } = await apparaat(); await p.goto(`${s.basis}/crm/kantoor/`); await tot(p, 'eigenaar@kantoor.nl', 'Verder'); await p.fill('#slot', WW); await klik(p, 'Openen'); await p.getByRole('button', { name: 'Mijn account' }).waitFor();
  await db.sql('delete from private.crm_kopieen'); // de dag begint: alles staat goed
  const rij = (await opgeslagen('contacts')).find((r) => r.data); await db.sql(`update public.crm_regels set versie = versie + 1, iv = null, data = null, gewijzigd = clock_timestamp() where soort = 'contacts' and id = $1`, [rij.id]);
  await p.evaluate(() => { document.dispatchEvent(new Event('visibilitychange')); location.hash = '#/contacts'; }); await p.getByText('Zonneveld-Smit').first().waitFor({ state: 'detached', timeout: 25000 });
  await p.getByRole('button', { name: 'Mijn account' }).click(); await p.getByText('Kantoor beheren').click(); await klik(p, 'Bekijk wat er verandert'); const plan = p.locator('[data-terugplan]'); await plan.waitFor();
  assert.match(await plan.innerText(), /Komt terug: 1 cliënt/); await axe(p, 'terugzetten'); await klik(p, 'Zet terug'); await p.locator('[data-teruggezet]').waitFor();
  await klik(p, 'Terug naar je cliënten'); await p.getByText('Zonneveld-Smit').first().waitFor(); const nu = (await opgeslagen('contacts')).find((r) => r.id === rij.id); assert.ok(nu.data && nu.versie === rij.versie + 2 && !/Zonneveld/.test(nu.data));
  // De cliënt verdween terwijl zijn naam nog in beeld stond: dat meldt het CRM in de console, en dat is hier de bedoeling
  for (let i = fouten.length; i--;) if (fouten[i].includes(`No item with identifier ${rij.id}`)) fouten.splice(i, 1);
  await ctx.close();
});

test('gratis maand voorbij: lezen mag, wijzigen niet, en niets lijkt opgeslagen wat dat niet is', async () => {
  await db.sql(`update public.organisaties set proef_eind = now() - interval '1 day' where naam = 'Bewind Voorbeeld'`);
  const voor = (await opgeslagen('contacts'))[0].versie, { ctx, p } = await apparaat();
  await p.goto(`${s.basis}/crm/kantoor/`); await tot(p, 'eigenaar@kantoor.nl', 'Verder'); await p.fill('#slot', WW); await klik(p, 'Openen');
  await p.getByText('De gratis maand is voorbij').first().waitFor(); await p.evaluate(() => { location.hash = '#/contacts'; }); await p.getByText('Zonneveld-Smit').first().click({ timeout: 8000 }); await p.getByRole('link', { name: 'Cliënt aanpassen' }).first().click({ timeout: 5000 });
  await p.fill('input[name=last_name]', 'Nieuwenaam'); await p.getByRole('button', { name: /^Opslaan/ }).click(); await p.getByText('maar niets meer wijzigen').nth(1).waitFor({ timeout: 8000 });
  assert.equal((await opgeslagen('contacts'))[0].versie, voor); await p.evaluate(() => { location.hash = '#/contacts'; }); await p.getByText('Zonneveld-Smit').first().waitFor();
  // Doorgaan: één klik, het CRM is weer open en de eigenaar van ToeslagBuddy hoort het
  await p.getByRole('button', { name: 'Mijn account' }).click(); await p.getByText('Kantoor beheren').click(); await klik(p, 'Ik wil doorgaan'); await p.getByRole('alert').filter({ hasText: 'Kies eerst' }).waitFor();
  await p.getByLabel(/hele kantoor/).check(); await klik(p, 'Ik wil doorgaan'); await p.locator('[data-door]').waitFor(); await axe(p, 'doorgaan');
  assert.equal((await db.sql(`select count(*)::int as n from public.berichten where soort = 'crm-doorgaan'`))[0].n, 1); await ctx.close();
});
