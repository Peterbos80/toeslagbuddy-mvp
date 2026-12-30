// Browsertests voor /beheer/ in demomodus (?demo=1): de demo-backend in
// pro-demo.js volgt dezelfde regels als de database (test/db/).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron } from './helpers.js';

let s;
const fouten = [];
const tekst = async (loc) => (await loc.innerText()).replace(/\s+/g, ' ').trim();
before(async () => (s = await start()));
after(async () => s.stop());

// bypassCSP: axe wordt als inline script toegevoegd; de strikte CSP zou dat blokkeren
const nieuweContext = () => s.browser.newContext({ reducedMotion: 'reduce', acceptDownloads: true, bypassCSP: true });
const demoDb = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('toeslagbuddy-demo-db')));

async function axe(p, naam) {
  await p.addScriptTag({ content: axeBron });
  const r = await p.evaluate(async () => (await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'] })).violations);
  const ernstig = r.filter((v) => ['serious', 'critical'].includes(v.impact)).map((v) => `${naam}: ${v.id} – ${v.help} ${v.nodes[0]?.target}`);
  assert.deepEqual(ernstig, []);
}

test('Beheer (demo): MFA, XSS wordt als tekst getoond, acties werken', async () => {
  const ctx = await nieuweContext();
  const p = await open(ctx, s.basis + '/beheer/?demo=1', fouten);
  await p.waitForSelector('[data-beheer-scherm=inloggen]:not([hidden])');
  await axe(p, 'beheer-inloggen');
  await p.fill('#bh-mail', 'ik@toeslagbuddy.nl');
  await p.click('form[data-beheer-email] button[type=submit]');
  await p.fill('#bh-code', '123456');
  await p.click('form[data-beheer-code] button[type=submit]');
  // Eerste keer: authenticator-app koppelen
  await p.waitForSelector('[data-beheer-scherm=mfa-inschrijven]:not([hidden])');
  assert.equal(await tekst(p.locator('[data-beheer-geheim]')), 'DEMO DEMO DEMO DEMO');
  await p.fill('#bh-mfa1', '000000');
  await p.click('form[data-beheer-mfa-inschrijven] button[type=submit]');
  assert.match(await tekst(p.locator('[data-beheer-status]')), /klopt niet/);
  await p.fill('#bh-mfa1', '123456');
  await p.click('form[data-beheer-mfa-inschrijven] button[type=submit]');
  await p.waitForSelector('[data-beheer-scherm=dashboard]:not([hidden])');

  // XSS-payload uit de database is tekst, geen HTML
  assert.equal(await p.evaluate(() => window.__xss), undefined);
  assert.equal(await p.locator('[data-beheer-organisaties] img, [data-beheer-berichten] img, [data-beheer-berichten] script').count(), 0);
  assert.match(await tekst(p.locator('[data-beheer-organisaties]')), /<img src=x onerror="window\.__xss=1">/);
  assert.match(await tekst(p.locator('[data-beheer-berichten]')), /<script>window\.__xss=2<\/script>/);
  // Niet doorgestuurde berichten zijn gemarkeerd
  assert.match(await tekst(p.locator('[data-bericht][data-doorgestuurd=false]')), /Niet doorgestuurd \(3 pogingen\)/);
  assert.equal(await tekst(p.locator('[data-beheer-tegel=actief] strong')), '1');
  assert.equal(await tekst(p.locator('[data-beheer-tegel=mrr] strong')), '€ 19');
  assert.equal(await tekst(p.locator('[data-beheer-tegel=niet-doorgestuurd] strong')), '1');
  await axe(p, 'beheer-dashboard');

  // Standaardovereenkomst: één keer tekenen, daarna loopt elke aanmelding vanzelf
  const ov = p.locator('[data-beheer-overeenkomst]'); assert.match(await tekst(ov), /Nog niet getekend.*jurist heeft de tekst niet nagekeken/);
  await ov.locator('#bh-ov-naam').fill('Peter Bos'); await ov.locator('#bh-ov-ja').check(); await ov.getByRole('button', { name: 'Ik teken' }).click();
  await ov.getByText('Getekend door Peter Bos').waitFor(); await axe(p, 'beheer-overeenkomst');

  // Noodstop: vraagt om bevestiging, stopt meteen, en alleen hier weer aan te zetten
  const post = p.locator('[data-beheer-post]');
  assert.match(await tekst(post), /agents en de mail staan aan.*Alles stoppen.*Alleen mail stoppen.*Redacties die zelf om nieuws vragen: 5/);
  p.once('dialog', (d) => d.dismiss());
  await post.getByRole('button', { name: 'Alles stoppen' }).click();
  assert.equal(await post.locator('[data-noodstop]').getAttribute('data-noodstop'), 'open');
  p.once('dialog', (d) => d.accept());
  await post.getByRole('button', { name: 'Alles stoppen' }).click();
  await p.waitForSelector('[data-noodstop=dicht]');
  assert.match(await tekst(post), /Gestopt: alle agents Door jou gestopt/);
  p.once('dialog', (d) => d.accept());
  await post.getByRole('button', { name: 'Agents weer starten' }).click();
  await p.waitForSelector('[data-noodstop=open]');
  await post.locator('summary', { hasText: 'Laatste berichten' }).click();
  assert.match(await tekst(post), /van Krant Voorbeeld <b>, Vraag, de werksessie antwoordt.*naar Krant Voorbeeld <b>, Nieuwsbericht/);
  await axe(p, 'beheer-post');

  // De losse controleur: wat is er mis, wat is opgelost, en welke besluiten namen de agents?
  const controle = p.locator('[data-beheer-controle]');
  assert.match(await tekst(controle), /1 niet in orde.*15 controles.*staat op betaald, maar er is geen betaling gezien.*Vaste inkomsten: € 0 per maand.*doel € 5\.000.*1 keer een tweede ronde/);
  await controle.getByRole('button', { name: /Gelezen:/ }).click();
  await controle.getByText('Gelezen op').waitFor();
  assert.equal(await controle.locator('[data-controle]').getAttribute('data-controle'), 'mis', 'gelezen is niet hetzelfde als opgelost');
  await controle.locator('summary', { hasText: 'Besluiten van de agents' }).click();
  assert.match(await tekst(controle), /Gevonden worden <b> \(tot .*Meer registers lezen \(gelukt\)/);
  await axe(p, 'beheer-controle');

  // Agents: weekrapport, besluit en leads; namen uit de database zijn tekst, geen HTML
  const agents = p.locator('[data-beheer-agents]');
  assert.match(await tekst(agents.locator('[data-beheer-bezoek]')), /Bezoeken vandaag ?12.*Partnerkliks/);
  const org = agents.locator('[data-beheer-organisatie]');
  assert.equal(await org.locator('[data-agents-stand]').getAttribute('data-agents-stand'), 'goed');
  assert.match(await tekst(org), /Klantwerk net, zwaar werk 5 uur geleden.*Gerealiseerd.*€ 12,50.*In afwachting.*€ 27,50.*te vroeg.*8,1 van 10.*5,2 van 10.*Koers: Gevonden worden/);
  const geld = await p.locator('[data-economie]').innerText();
  assert.match(geld, /Wat is er nodig voor € 36\.000 per jaar/);
  assert.match(geld.replace(/\s+/g, ' '), /realistisch.*€ 15,00.*200\.000.*20 organisaties en 166\.667 bezoeken/i);
  assert.match(await p.locator('[data-kanalen]').textContent(), /Verboden zonder toestemming/);
  // Verwacht naast werkelijk: een maand die nog komt heeft geen omzet, ook geen nul
  const pad = p.locator('[data-prognose]');
  assert.match(await tekst(pad), /op weg naar € 3\.000 per maand.*Deze maand: ?werkelijk € 4,00, verwacht € 20\. Bezoeken: 380 van 1\.333 nodig.*Verwacht is een plan, geen voorspelling/);
  assert.match(await tekst(pad.locator('tbody tr').last()), /dec 2027 ?€ 3\.000 ?– ?– ?– ?200\.000 ?– ?Komt nog/);
  // Groei: vier blokken, wat alleen de eigenaar kan, en zoekvragen als tekst
  const groei = await tekst(p.locator('[data-groei]'));
  assert.match(groei, /Dit kun alleen jij.*Koppel Bing Webmaster Tools.*Bereik.*420.*was 150.*Vindbaarheid.*14,2.*38 zoekvragen in de top 10.*61 van 74.*AI-zoekmachines.*6 van 7.*Betrokkenheid.*94%.*ToeslagenRadar.*Uitslag gezien ?45 ?45% van wie begon.*Zag een nieuwe kans ?40 ?89%.*Door naar vaste lasten ?2.*vraag 4 ?43% stopt hier.*Opbrengst.*€ 12,50/);
  assert.match(await p.locator('[data-groei]').textContent(), /zorgtoeslag 2027 <b>.*Beantwoord .*gemeten.*Nog niet in Google: \/voorbeeld\/.*Groeit: \/toeslagpartner\//s);
  assert.match(await p.locator('[data-betalen]').textContent(), /Interesse getoond/);
  for (const d of await org.locator('details').all()) await d.locator('summary').click();
  assert.match(await tekst(org), /Interesse getoond ?1 ?3% ?10% ?meting.*Gemeente Voorbeeld <b>.*Volgende stap: Bied.*Dagelijkse werksessie.*loopt nog.*✓ Weekrapport verstuurd/);
  assert.match(await tekst(agents), /Weekrapport 2026-W53.*WAT JIJ DEZE WEEK KUNT DOEN.*Bureau Voorbeeld <b>/);
  await agents.locator('[data-lead="2"] summary').first().click();
  assert.match(await tekst(agents.locator('[data-lead="2"]')), /Klaar om te bellen.*BELBRIEFJE/);
  await axe(p, 'beheer-agents');
  await agents.locator('[data-besluit="1"] [data-antwoord=nee]').click();
  await p.waitForFunction(() => !document.querySelector('[data-besluit]'));
  await agents.locator('[data-lead="2"] [data-lead-actie=benaderd]').click();
  await p.waitForSelector('[data-lead="2"][data-status=benaderd]');
  await agents.locator('[data-lead="2"] summary', { hasText: 'link per mail' }).click();
  await agents.locator('[data-lead="2"] input[type=email]').fill('info@voorbeeld.nl');
  await agents.locator('[data-lead="2"] form button').click();
  await p.waitForSelector('[data-lead="2"][data-status=interesse]');
  assert.match(await tekst(agents.locator('[data-lead="2"]')), /Mails gaan automatisch: 0 van 3/);
  await agents.locator('[data-lead="2"] [data-lead-actie=uitgeschreven]').click();
  await p.waitForFunction(() => !document.querySelector('[data-lead="2"]'));
  // Wissen vraagt om bevestiging
  p.once('dialog', (d) => d.dismiss());
  await agents.locator('[data-lead="1"] [data-lead-actie=wissen]').click();
  assert.equal(await agents.locator('[data-lead="1"]').count(), 1);
  p.once('dialog', (d) => d.accept());
  await agents.locator('[data-lead="1"] [data-lead-actie=wissen]').click();
  await p.waitForFunction(() => !document.querySelector('[data-lead="1"]'));

  // Acties
  const rij = (naam) => p.locator('[data-beheer-organisaties] tbody tr', { hasText: naam });
  await rij('Bewindvoering De Brug').locator('[data-beheer-actie=actief]').click();
  assert.match(await tekst(p.locator('[data-beheer-status]')), /KvK-nummer verplicht/);
  await rij('Bewindvoering De Brug').locator('[data-beheer-actie=pilot]').click();
  await p.waitForSelector('[data-beheer-organisaties] tr[data-status=pilot]');
  assert.equal(await tekst(p.locator('[data-beheer-tegel=pilots] strong')), '1');
  await rij('Budgetcoach Noord').locator('[data-beheer-actie=actief]').click();
  await p.waitForFunction(() => document.querySelector('[data-beheer-tegel=actief] strong').textContent === '2');
  assert.equal(await tekst(p.locator('[data-beheer-tegel=mrr] strong')), '€ 38');
  await rij('Schuldhulp Oost').locator('[data-beheer-actie=opgezegd]').click();
  await p.waitForSelector('[data-beheer-organisaties] tr[data-status=opgezegd]');
  const acties = (await demoDb(p)).audit.map((a) => a.actie);
  assert.deepEqual(acties.filter((a) => a !== 'organisatie_aangemaakt'), ['pilot_verlengd', 'abonnement_gezet', 'abonnement_gezet']);
  assert.equal(await p.evaluate(() => window.__xss), undefined);

  // Herladen: sessie met MFA blijft; uitloggen vraagt opnieuw om stap 1
  await p.reload();
  await p.waitForSelector('[data-beheer-scherm=dashboard]:not([hidden])');
  await p.locator('[data-beheer-scherm=dashboard] [data-beheer-uitloggen]').click();
  await p.waitForSelector('[data-beheer-scherm=inloggen]:not([hidden])');
  // Opnieuw inloggen: nu alleen de code uit de app (factor bestaat al)
  await p.fill('#bh-mail', 'ik@toeslagbuddy.nl');
  await p.click('form[data-beheer-email] button[type=submit]');
  await p.fill('#bh-code', '123456');
  await p.click('form[data-beheer-code] button[type=submit]');
  await p.waitForSelector('[data-beheer-scherm=mfa]:not([hidden])');
  await p.fill('#bh-mfa2', '123456');
  await p.click('form[data-beheer-mfa] button[type=submit]');
  await p.waitForSelector('[data-beheer-scherm=dashboard]:not([hidden])');
  await ctx.close();
});

test('Beheer zonder Supabase: nette melding', async () => {
  const ctx = await nieuweContext();
  const p = await open(ctx, s.basis + '/beheer/', fouten);
  await p.waitForSelector('[data-beheer-scherm=niet-actief]:not([hidden])');
  const html = await p.content();
  assert.match(html, /<meta name="robots" content="noindex">/);
  await ctx.close();
});

test('geen JavaScript-fouten tijdens de beheertests', () => {
  assert.deepEqual(fouten, []);
});
