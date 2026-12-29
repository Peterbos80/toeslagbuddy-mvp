// Wat een bezoeker typt, plakt, inleest of via een link meekrijgt, blijft tekst.
// Elke proef zet hetzelfde stukje HTML in een veld, het adres, een bestand of de opslag en
// kijkt of het als element op de pagina belandt. Dat mag nooit, ook niet als de
// Content Security Policy het uitvoeren al tegenhoudt.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start } from './helpers.js';

const PROEF = `"'><b data-xss onmouseover="window.__xss=1">x</b><img data-xss src="/niet" onerror="window.__xss=1">`;
let s, ctx;
before(async () => { s = await start(); ctx = await s.browser.newContext({ viewport: { width: 1200, height: 900 } }); });
after(async () => { await s.stop(); });

async function pagina(pad, { vooraf } = {}) {
  const p = await ctx.newPage();
  p.fouten = [];
  p.on('pageerror', (e) => p.fouten.push(e.message));
  p.on('dialog', (d) => d.accept());
  if (vooraf) await p.addInitScript(vooraf[0], vooraf[1]);
  await p.goto(s.basis + pad);
  return p;
}
async function schoon(p, waar) {
  await p.waitForTimeout(150);
  assert.equal(await p.locator('[data-xss]').count(), 0, `${waar}: invoer staat als HTML op de pagina`);
  assert.equal(await p.evaluate(() => window.__xss), undefined, waar);
  assert.deepEqual(p.fouten, [], waar);
  await p.close();
}
// Alle tekstvelden vullen; velden voor een getal, datum of e-mail krijgen een gewone waarde
const vul = (p, waarde) => p.evaluate((w) => {
  for (const el of document.querySelectorAll('main input, main textarea')) {
    if (el.type === 'number') el.value = el.max && Number(el.max) < 25000 ? el.max : '25000';
    else if (el.type === 'date') el.value = '2026-12-01';
    else if (el.type === 'month') el.value = '2020-05';
    else if (el.type === 'radio' || el.type === 'checkbox') { if (!el.checked && el.type === 'radio') el.click(); continue; } else if (['text', 'search', 'tel', ''].includes(el.type) || el.tagName === 'TEXTAREA') el.value = w;
    else continue;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
}, waarde);

test('velden: gewone knoppen op elke pagina waar je iets invult', async () => {
  for (const pad of ['/', '/toeslagenradar/', '/zorgtoeslag-berekenen/', '/regelingen-gemeente/', '/individuele-inkomenstoeslag/', '/abonnementen-overzicht/', '/hulpverleners/', '/eigen-risico-berekenen/', '/einde-salderen-thuisbatterij/', '/verhuizen-checklist/', '/vermogensgrens-toeslagen/', '/brief-incassobureau/', '/samenwonen-toeslagen/', '/noodfonds-energie/']) {
    const p = await pagina(pad);
    assert.ok(await p.locator('main form').count(), `${pad} heeft een formulier`);
    await vul(p, PROEF);
    for (const knop of await p.locator('main form button[type=submit]:visible').all()) await knop.click({ timeout: 2000, noWaitAfter: true }).catch(() => {});
    await schoon(p, pad);
  }
});

test('brief maken: naam, kenmerk en verhaal', async () => {
  for (const vraag of ['?wat=klopt&brief=terugbetalen&datum=2026-12-01', '?van=incasso&wat=klopt', '?van=cjib&wat=betalen']) {
    const p = await pagina(`/brief-maken/${vraag}`);
    await vul(p, PROEF);
    await schoon(p, vraag);
  }
});

test('brief uitleggen: geplakte tekst', async () => {
  const p = await pagina('/brief-uitleggen/');
  await p.locator('main textarea').first().fill(`Gemeente ${PROEF}\nDatum 1 december 2026\nKenmerk ${PROEF}\nBeschikking bijstand\nU moet € 120 betalen vóór 20 januari 2027. ${PROEF}`);
  await p.locator('main form button[type=submit]').first().click();
  await p.waitForTimeout(400);
  await schoon(p, 'brief uitleggen');
});

test('Helder: een vraag met HTML', async () => {
  const p = await pagina('/vraag/');
  for (const q of [`Ik verdien 2000 per maand ${PROEF}`, `Ik woon in ${PROEF} en krijg een uitkering`, PROEF]) {
    const veld = p.locator('main .hb-form textarea, main .hb-form input, main form textarea').first();
    await veld.fill(q);
    await veld.press('Enter');
    await p.waitForTimeout(500);
  }
  await schoon(p, 'Helder');
});

test('adres: # en ? komen nergens als HTML op de pagina', async () => {
  const w = encodeURIComponent(PROEF);
  for (const pad of [`/kansen/#${w}`, '/kansen/#%', `/regelingen-gemeente/#${w}`, `/toeslagenradar/#gemeente=${w}&speelt=${w}&kinderen=${w}`, `/brief-maken/?van=${w}&wat=${w}&brief=${w}&datum=${w}`, `/zorgtoeslag-berekenen/?inkomen=${w}`, `/afmelden/#${w}`, `/vraag/#helder-${w}`, `/widget/snelcheck/?kleur=${w}&via=${w}`, `/hulpverleners/?x=${w}#${w}`]) {
    await schoon(await pagina(pad), pad);
  }
});

test('bestanden: Mijn Buddy, zzp-checks en de kluis nemen alleen eigen gegevens over', async () => {
  const bestand = (naam, d) => ({ name: naam, mimeType: 'application/json', buffer: Buffer.from(typeof d === 'string' ? d : JSON.stringify(d)) });
  let p = await pagina('/mijn-buddy/');
  await p.locator('[data-mb-import]').setInputFiles(bestand('b.json', { profiel: { huurt: true, kinderen: [{ naam: PROEF, geboren: '2015-05' }], contracten: { energie: PROEF } }, gedaan: [PROEF], eigen: [{ id: PROEF, datum: '2027-01-20', titel: PROEF, tekst: PROEF, url: `javascript:${PROEF}`, knop: PROEF, stap: PROEF }] }));
  await p.waitForTimeout(300);
  assert.equal(await p.locator('a[href^="javascript:"]').count(), 0);
  assert.ok((await p.locator('.mb').innerText()).includes('data-xss'), 'de eigen datum staat er als tekst');
  await schoon(p, 'Mijn Buddy');

  p = await pagina('/zzp-toeslagen/');
  await p.locator('[data-import]').setInputFiles(bestand('z.json', [{ datum: '2026-06-01T10:00:00.000Z', maand: PROEF, winstTotNu: PROEF, verwachtInkomen: 1, opgegeven: 2, verschil: PROEF }]));
  await p.locator('[data-overzicht] tbody tr').first().waitFor();
  await schoon(p, 'zzp');

  p = await pagina('/documentenkluis/');
  await p.locator('[data-kl-terug]').first().waitFor({ state: 'attached' });
  await p.locator('[data-kl-terug]').first().setInputFiles(bestand('k.json', { soort: 'toeslagbuddy-kluis', versie: 1, meta: PROEF, docs: [PROEF] }));
  await schoon(p, 'kluis');
});

test('opslag van een oudere versie: abonnementen, Radar en zzp', async () => {
  const kwaad = (x) => {
    const d = { id: x, naam: x, bedrag: 12, per: x, tot: x, termijn: x };
    localStorage.setItem('tb-abonnementen-v1', JSON.stringify([d]));
    localStorage.setItem('toeslagbuddy-zzp-v1', JSON.stringify([{ datum: '2026-06-01', maand: x, winstTotNu: x }]));
    localStorage.setItem('toeslagbuddy-radar-v1', JSON.stringify({ antwoorden: { gemeente: x, wonen: x, inkomen: x, kinderen: [x], krijgt: [x], speelt: [x] }, gedaan: [x], ids: [x], datum: `2026-12-01${x}`, jaar: x, perMaand: x }));
  };
  for (const pad of ['/abonnementen-overzicht/', '/zzp-toeslagen/', '/toeslagenradar/', '/mijn-buddy/']) await schoon(await pagina(pad, { vooraf: [kwaad, PROEF] }), pad);
});
