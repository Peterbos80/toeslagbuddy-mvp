// De cliënt vult zelf in: van de knop in het CRM tot overgenomen antwoorden. In de demo tussen twee tabbladen, met dezelfde versleuteling.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { axeBron, start } from './helpers.js';
import { nieuweDb } from '../db/helpers.js';
import { VERSIE, afdruk, tekst } from '../../src/calc/overeenkomst.js';
import { afdrukVan, linkVoor, nieuwVerzoek, openAntwoord } from '../../src/calc/invullen.js';

let s; const fouten = [], buiten = [];
before(async () => { s = await start(); });
after(async () => { await s.stop(); assert.deepEqual(fouten, []); assert.deepEqual(buiten, [], 'niets gaat naar een ander'); });
const let_op = (p) => { p.on('pageerror', (e) => fouten.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fouten.push(m.text()); }); p.on('request', (r) => { if (!r.url().startsWith(s.basis) && !/^(data|blob):/.test(r.url())) buiten.push(r.url()); }); };
async function axe(p, waar) {
  await p.waitForTimeout(400); if (!(await p.evaluate(() => !!window.axe))) await p.evaluate(axeBron);
  const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21aa'] })); assert.deepEqual(r.violations.map((v) => `${v.id}: ${v.nodes[0].html.slice(0, 160)}`), [], waar);
}
const keuze = (p, veld, antwoord) => p.locator(`[data-veld=${veld}] .bh-keuze`, { hasText: antwoord }).click();
async function vulIn(p) {
  await p.fill('#iv-leeftijd', '41'); await keuze(p, 'partner', 'Nee'); await keuze(p, 'heeft_kinderen', 'Ja'); await p.fill('#iv-kinderen', '6 en 9'); await p.fill('#iv-anderen', '0');
  await keuze(p, 'wonen', 'Ik huur'); await p.fill('#iv-kale_huur', '690'); await p.fill('#iv-gemeente', 'Utrecht'); await p.fill('#iv-netto_maand', '1.520'); await p.fill('#iv-vermogen', '0'); await keuze(p, 'toeslagen', 'Nee');
}
const verstuur = (p) => p.getByRole('button', { name: 'Verstuur naar mijn hulpverlener' }).click();

test('demo: link maken, invullen op de telefoon, overnemen, en de controle rekent opnieuw', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1360, height: 900 } }), p = await ctx.newPage(); let_op(p);
  await p.goto(`${s.basis}/crm/#/contacts/2/show`); await p.fill('#naam', 'test'); await p.fill('#wachtwoord', 'test'); await p.getByRole('button', { name: 'Inloggen' }).click();
  await p.getByRole('button', { name: 'Laat Maria het invullen' }).click(); await p.locator('[data-verzoek]').waitFor(); await axe(p, 'link klaar');
  assert.match(decodeURIComponent(await p.getByRole('link', { name: 'Mail', exact: true }).getAttribute('href')), /^mailto:.*Beste Maria[\s\S]*\/invullen\/#[\s\S]*BSN is niet nodig|^mailto:[\s\S]*BSN is niet nodig[\s\S]*\/invullen\/#/);
  const [q] = await Promise.all([ctx.waitForEvent('page'), p.getByRole('link', { name: 'Vul zelf in als cliënt' }).click()]); let_op(q);
  // Eerst laden, dan verkleinen: in Firefox blijft setViewportSize hangen op een nieuw tabblad dat nog laadt (gemeten 30-12-2026)
  await q.locator('[data-invullen] form').waitFor(); await q.waitForLoadState('networkidle'); await q.setViewportSize({ width: 390, height: 844 }); assert.match(await q.locator('.iv-wie').innerText(), /Kantoor Voorbeeld \(demo\)/); await axe(q, 'invullen');
  assert.equal(await q.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, 'past op de telefoon');
  await verstuur(q); assert.match(await q.locator('[data-iv-fout]').innerText(), /Vul je leeftijd in\. Kies of je een partner hebt\./); assert.equal(await q.evaluate(() => document.activeElement.name), 'leeftijd');
  await vulIn(q); await q.fill('#iv-opmerking', 'Mijn nummer is 111222333'); await verstuur(q); assert.match(await q.locator('[data-iv-fout]').innerText(), /burgerservicenummer/);
  await q.fill('#iv-opmerking', 'Ik heb een nieuwe baan.'); await verstuur(q); await q.getByRole('heading', { name: 'Klaar. Je antwoorden zijn verstuurd' }).waitFor(); await axe(q, 'verstuurd');
  assert.ok(!q.url().includes('#'), 'de link blijft niet staan'); assert.equal(await q.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }).includes('nieuwe baan')), false);
  await p.bringToFront(); const vak = p.locator('[data-ingevuld]'); await vak.waitFor(); const t = (await vak.innerText()).replace(/\s+/g, ' '); await axe(p, 'ingevuld');
  assert.match(t, /Maria heeft de vragen ingevuld/); assert.match(t, /Leeftijd 71 41/); assert.match(t, /Bruto inkomen per jaar \d+ vervalt/); assert.match(t, /Opmerking: Ik heb een nieuwe baan/);
  await vak.getByRole('button', { name: 'Neem over' }).click(); await vak.waitFor({ state: 'detached' });
  await p.getByRole('button', { name: 'Laat Maria het invullen' }).waitFor(); await p.getByRole('rowheader', { name: 'Kindgebonden budget' }).or(p.locator('td,th', { hasText: 'Kindgebonden budget' })).first().waitFor();
  await ctx.close();
});

test('zonder link of met een kapotte link: uitleg en geen formulier', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
  for (const h of ['', '#kapot']) { const p = await ctx.newPage(); let_op(p); await p.goto(`${s.basis}/invullen/${h}`); await p.getByRole('heading', { name: 'Je hebt een link van je hulpverlener nodig' }).waitFor(); assert.equal(await p.locator('[data-invullen] form').isVisible(), false); await axe(p, 'geen link'); await p.close(); }
  await ctx.close();
});

test('echt kantoor: de naam komt van de server, het antwoord gaat onleesbaar en één keer', async () => {
  const db = await nieuweDb(), mfa = (u) => db.sql(`insert into auth.mfa_factors (user_id, status) values ($1, 'verified')`, [u.id]).then(() => ({ ...u, aal: 'aal2' }));
  const baas = await mfa(await db.gebruiker('baas@toeslagbuddy.nl')); await db.sql('insert into public.beheerders (user_id) values ($1)', [baas.id]); await db.rpc(baas, 'beheer_overeenkomst_tekenen', { p_versie: VERSIE, p_tekst: tekst(), p_naam: 'Peter Bos' });
  const k = await mfa(await db.eigenaar('a@kantoor.nl', 'Bewind & Co')); await db.rpc(k, 'overeenkomst_aangaan', { p_afdruk: await afdruk(), p_kantoor: 'Bewind & Co', p_naam: 'Sam Voorbeeld', p_functie: 'eigenaar' });
  const v = await nieuwVerzoek(); await db.rpc(k, 'crm_formulier_maken', { p_id: v.id, p_afdruk: await afdrukVan(v.code) });
  const ctx = await s.browser.newContext({ viewport: { width: 390, height: 844 } }), verzonden = [];
  await ctx.route(/\/invullen\/$/, async (r) => { const a = await r.fetch(); await r.fulfill({ response: a, body: (await a.text()).replace(/(id="tb-config">)(\{.*?\})(<)/, (_, a1, c, b) => a1 + JSON.stringify({ ...JSON.parse(c), supabaseUrl: s.basis, supabaseAnonKey: 'nep' }) + b) }); });
  await ctx.route('**/rest/v1/rpc/*', async (r) => {
    const naam = r.request().url().split('/').pop(), a = r.request().postDataJSON(); if (naam === 'tel_bezoek') return r.fulfill({ status: 204, body: '' }); verzonden.push(r.request().postData());
    try { await r.fulfill({ json: await db.rpc(null, naam, Object.fromEntries(Object.entries(a).map(([n, w]) => [n, w && typeof w === 'object' ? JSON.stringify(w) : w]))) }); } catch (e) { await r.fulfill({ status: 400, json: { message: e.message } }); }
  });
  const p = await ctx.newPage(); p.on('pageerror', (e) => fouten.push(e.message)); await p.goto(linkVoor(v, s.basis)); await p.locator('[data-invullen] form').waitFor(); assert.match(await p.locator('.iv-wie').innerText(), /Bewind & Co/);
  await vulIn(p); await p.fill('#iv-opmerking', 'Zonneveld'); await verstuur(p); await p.getByRole('heading', { name: 'Klaar. Je antwoorden zijn verstuurd' }).waitFor();
  assert.ok(!verzonden.join().includes('Zonneveld') && !verzonden.join().includes('Utrecht'), 'alleen onleesbare tekst over de lijn');
  const [r] = await db.rpc(k, 'crm_formulieren_binnen'), open = await openAntwoord(v, r.inhoud); assert.equal(open.opmerking, 'Zonneveld'); assert.equal(open.situatie.kinderen, '6, 9');
  const p2 = await ctx.newPage(); p2.on('pageerror', (e) => fouten.push(e.message)); await p2.goto(linkVoor(v, s.basis)); await p2.getByRole('heading', { name: 'Deze link werkt niet meer' }).waitFor();
  await ctx.close();
});
