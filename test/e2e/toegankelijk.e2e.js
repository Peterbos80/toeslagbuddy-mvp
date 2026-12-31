// Toegankelijkheid van de hoofdroutes, verder dan axe: elke route helemaal met het
// toetsenbord, uitslag en fout in beeld en bij het veld, de knop van Helder nooit over
// een vraag of veld, raakvlakken, 320 px met grote letters, hoog contrast.
// Dit bewijst geen volledige WCAG-conformiteit: met een echte schermlezer,
// spraakbediening of vergrootglas is hier niets getest (docs/optimalisatie/toegankelijk.json).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { start, open, axeBron, zetThema } from './helpers.js';

let s;
const fouten = [];
before(async () => (s = await start()));
after(async () => { await s.stop(); assert.deepEqual(fouten, [], 'geen JavaScript-fouten'); });

const ROUTES = ['/samen-regelen/', '/', '/toeslagenradar/', '/brief-uitleggen/', '/brief-maken/', '/mijn-buddy/', '/vraag/', '/huurtoeslag-berekenen/', '/energie-besparen/'];
const TELEFOON = { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', bypassCSP: true };
const ctxVoor = (o = {}) => s.browser.newContext({ ...TELEFOON, ...o });

// Wat heeft de focus, is het te zien, en ligt er niets overheen?
const meet = (p) => p.evaluate(() => {
  const e = document.activeElement;
  if (!e || e === document.body) return null;
  const klein = e.getBoundingClientRect().width < 5 || getComputedStyle(e).opacity === '0';
  const doel = e.matches('[type=radio], [type=checkbox]') && klein ? e.nextElementSibling || e.labels[0] : e;
  const b = doel.getBoundingClientRect();
  const punten = [[.5, .5], [.1, .5], [.9, .5], [.5, .15], [.5, .85]].map(([x, y]) => document.elementFromPoint(b.left + b.width * x, b.top + b.height * y));
  const kring = [e, doel, e.parentElement].some((x) => { const c = getComputedStyle(x); return c.outlineStyle !== 'none' && parseFloat(c.outlineWidth) >= 2; });
  return {
    naam: `${e.tagName.toLowerCase()} ${e.name || e.id || ''} "${(e.innerText || e.getAttribute('aria-label') || '').trim().replace(/\s+/g, ' ').slice(0, 40)}"`,
    zicht: punten.some((t) => t && (doel.contains(t) || t.contains(doel) || t.closest('label')?.contains(doel))), kring, zelfde: window.tbVorige === (window.tbVorige = e), soort: e.type || e.localName,
  };
});
// Safari schuift een veld pas even later in beeld. Wat na een halve seconde nog verstopt is, is echt verstopt
async function focus(p) {
  const eerst = await meet(p);
  let f = eerst;
  for (let i = 0; i < 10 && f && !f.zicht; i++) { await p.waitForTimeout(50); f = await meet(p); }
  return f && { ...f, zelfde: eerst.zelfde };
}
// Tab tot het gezochte onderdeel; onderweg moet alles te zien zijn en een ring hebben
async function tabNaar(p, kies, max = 60) {
  const toets = kies.terug ? 'Shift+Tab' : 'Tab', sel = kies.terug || kies;
  for (let i = 0; i < max; i++) {
    await p.keyboard.press(toets);
    const f = await focus(p);
    if (f && !(f.zicht && (f.kring || f.soort === 'range'))) assert.fail(`${f.naam}: ${f.zicht ? 'geen zichtbare ring' : 'verstopt achter iets anders'}`);
    if (await p.evaluate((q) => !!document.activeElement?.matches(q), sel)) return;
  }
  assert.fail(`${sel} niet bereikt met ${toets} (nu: ${(await focus(p))?.naam})`);
}
const typ = async (p, sel, tekst) => { await tabNaar(p, sel); await p.keyboard.type(tekst); };
const kies = async (p, naam, pijltjes = 0) => { await tabNaar(p, `[name="${naam}"]`); await p.keyboard.press('Space'); for (let i = 0; i < pijltjes; i++) await p.keyboard.press('ArrowRight'); };
const actief = (p, sel) => p.waitForFunction((q) => document.activeElement?.matches(q), sel, { timeout: 4000 }).catch(async () => assert.fail(`focus hoort op ${sel}, staat op ${(await focus(p))?.naam}`));
const inBeeld = async (p) => { await p.waitForTimeout(80); const f = await focus(p); assert.ok(f?.zicht, `${f?.naam} staat in beeld`); };

test('elke hoofdroute: Tab loopt van begin tot eind, alles in beeld, met ring, zonder val', async () => {
  const mis = [];
  let i = 0;
  const werk = ROUTES.flatMap((r) => [[r, 390, 844], [r, 1366, 768]]);
  await Promise.all([1, 2, 3].map(async () => {
    while (i < werk.length) {
      const [pad, width, height] = werk[i++];
      const ctx = await ctxVoor({ viewport: { width, height } });
      const p = await open(ctx, s.basis + pad, fouten);
      await p.waitForTimeout(250);
      let n = 0;
      for (; n < 300; n++) {
        await p.keyboard.press('Tab');
        const f = await focus(p);
        if (!f) break;
        if (n === 0) assert.match(f.naam, /Naar de inhoud/, pad);
        if (f.zelfde && !/iframe|date|month|video/.test(f.soort)) { /* die hebben zelf meer stops */ mis.push(`${pad} ${width}: blijft hangen op ${f.naam}`); break; }
        if (!f.zicht) mis.push(`${pad} ${width}: verstopt: ${f.naam}`);
        if (!f.kring && f.soort !== 'range') mis.push(`${pad} ${width}: geen ring: ${f.naam}`);
      }
      if (n >= 300) mis.push(`${pad} ${width}: geen eind na 300 keer Tab`);
      await ctx.close();
    }
  }));
  assert.deepEqual(mis, []);
});

test('menu op de telefoon: open, erdoorheen, Escape terug naar de knop, en dicht als je verder gaat', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/toeslagenradar/`, fouten);
  const knop = p.locator('.menu-knop'), staat = () => knop.getAttribute('aria-expanded');
  await tabNaar(p, '.menu-knop');
  await p.keyboard.press('Enter');
  assert.equal(await staat(), 'true');
  await tabNaar(p, '#hoofdmenu a');
  await p.keyboard.press('Escape');
  assert.equal(await staat(), 'false');
  await actief(p, '.menu-knop');
  await p.keyboard.press('Space');
  for (let i = 0; i < 60 && (await p.evaluate(() => !!document.activeElement.closest('header'))); i++) { await p.keyboard.press('Tab'); assert.ok((await focus(p)).zicht, (await focus(p)).naam); }
  assert.equal(await staat(), 'false', 'het menu ligt niet meer over de pagina');
  await inBeeld(p);
  await ctx.close();
});

test('Snelcheck en Radar: alleen met het toetsenbord van de eerste vraag tot de uitslag', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/`, fouten);
  await kies(p, 'partner', 1);
  await kies(p, 'klasse');
  assert.ok(await p.locator('[data-sc-uitkomst]').evaluate((e) => e.closest('[aria-live], [role=status]') !== null), 'de kansen worden voorgelezen');
  await tabNaar(p, '[data-sc-radar]');
  await p.keyboard.press('Enter');
  await p.waitForURL(/toeslagenradar/);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  await ctx.close();
  const c2 = await ctxVoor();
  const q = await open(c2, `${s.basis}/toeslagenradar/`, fouten);
  await q.waitForSelector('[data-radar-vragen][data-klaar]');
  const verder = async () => { await tabNaar(q, '[data-verder]'); await q.keyboard.press('Enter'); };
  // Fout: de melding hoort bij het veld en de focus gaat erheen
  await kies(q, 'partner');
  await typ(q, '#rd-leeftijd', '400');
  await verder();
  await actief(q, '#rd-leeftijd');
  assert.equal(await q.getAttribute('#rd-leeftijd', 'aria-invalid'), 'true');
  assert.match(await q.getAttribute('#rd-leeftijd', 'aria-describedby'), /rd-fout/);
  await inBeeld(q);
  await q.keyboard.press('Control+A'); await q.keyboard.type('34');
  await verder();
  for (let stap = 2; stap <= 6; stap++) { // bij elke stap staat de focus op de kop, in beeld
    await actief(q, '[data-stap]:not([hidden]) h3');
    await inBeeld(q);
    if (stap === 2) { await tabNaar(q, '[data-terug]'); await q.keyboard.press('Enter'); await actief(q, '[data-stap]:not([hidden]) h3'); await verder(); await actief(q, '[data-stap]:not([hidden]) h3'); }
    if (stap === 4) await typ(q, '#rd-inkomen', '26000');
    await verder();
  }
  await q.locator('.rd-uitslag').waitFor();
  assert.ok(await q.evaluate(() => !!document.activeElement.closest('[data-radar-uit], .rd-uitslag') && /^H\d$/.test(document.activeElement.tagName) || document.activeElement.matches('.rd-som')), `focus op de uitslag, niet op ${(await focus(q))?.naam}`);
  await inBeeld(q);
  await c2.close();
});

test('BriefBuddy: fout bij het vak, uitleg krijgt de focus, brief maken zonder muis', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/brief-uitleggen/`, fouten);
  await tabNaar(p, '#bu-tekst');
  await tabNaar(p, '[type=submit]');
  await p.keyboard.press('Enter');
  await actief(p, '#bu-tekst');
  assert.match(await p.getAttribute('#bu-tekst', 'aria-describedby'), /bu-fout/);
  assert.equal(await p.getAttribute('#bu-tekst', 'aria-invalid'), 'true');
  await inBeeld(p);
  await p.keyboard.type('CJIB Centraal Justitieel Incassobureau. Eerste aanmaning. Er is een verhoging bijgekomen. Te betalen: € 165,00.');
  await tabNaar(p, '[type=submit]');
  await p.keyboard.press('Enter');
  await actief(p, '[data-bu-kop]');
  assert.equal(await p.getAttribute('#bu-tekst', 'aria-invalid'), null);
  await inBeeld(p);
  await p.goto(`${s.basis}/brief-maken/`);
  await tabNaar(p, '#bm-van');
  await p.keyboard.press('ArrowDown');
  await kies(p, 'wat', 1);
  await tabNaar(p, '[name=brief], [name=briefdatum], [name=reden], [data-bm-velden] *, .bm-advies a');
  await ctx.close();
});

test('rekenhulp, Mijn Buddy en vergelijker: fout, uitkomst en nieuwe velden met het toetsenbord', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/huurtoeslag-berekenen/`, fouten);
  const reken = async () => { await tabNaar(p, 'form[data-calc] [type=submit]'); await p.keyboard.press('Enter'); };
  await typ(p, '[name=kaleHuur]', '-5');
  await reken();
  await actief(p, '[name=kaleHuur]');
  const bij = await p.locator('[name=kaleHuur]').getAttribute('aria-describedby');
  assert.ok((await p.locator(`#${CSS_ID(bij.split(' ').slice(-1)[0])}`).innerText()).length > 5, 'melding bij het veld');
  await inBeeld(p);
  await p.keyboard.press('Control+A'); await p.keyboard.type('680');
  await typ(p, '[name=inkomen]', '24000');
  await reken();
  await p.locator('[data-result] .resultaat').first().waitFor();
  assert.ok(await p.locator('[data-result]').evaluate((e) => e.getAttribute('aria-live') === 'polite'));
  await p.waitForTimeout(150);
  assert.ok(await p.locator('[data-result]').evaluate((e) => e.getBoundingClientRect().top < innerHeight * .6), 'uitkomst in beeld');
  await p.goto(`${s.basis}/mijn-buddy/`);
  await p.locator('.mb-moment').first().waitFor({ state: 'attached' });
  await kies(p, 'huurt');
  await inBeeld(p); // de lijst wordt opnieuw getekend: de focus blijft op je keuze
  await tabNaar(p, '[data-kind-erbij]');
  await p.keyboard.press('Enter');
  await actief(p, '#mb-kind-0');
  await p.goto(`${s.basis}/energie-besparen/`);
  await tabNaar(p, '[data-vg-open]', 90);
  await p.keyboard.press('Enter');
  await actief(p, '[data-vg-venster] iframe');
  assert.ok(await p.locator('[data-vg-venster] iframe').getAttribute('title'));
  await ctx.close();
});
const CSS_ID = (id) => id.replace(/([^\w-])/g, '\\$1');

test('Helder: openen, een vraag stellen, Escape; de focus gaat terug naar waar je was', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/huurtoeslag-berekenen/`, fouten);
  const link = p.locator('main a[data-helder]:visible').first();
  await link.focus();
  await p.keyboard.press('Enter');
  await p.locator('.chat-paneel:not([hidden])').waitFor();
  await p.waitForTimeout(300);
  // Op de telefoon vult de chat het scherm: Tab blijft erin, de pagina erachter doet niet mee
  assert.equal(await p.getAttribute('.chat-paneel', 'aria-modal'), 'true');
  for (let i = 0; i < 25; i++) { await p.keyboard.press('Tab'); assert.ok(await p.evaluate(() => document.activeElement === document.body || !!document.activeElement.closest('.chat-paneel'))); }
  // Een keuze maken: de focus gaat mee naar de volgende vraag
  await p.locator('.chat-paneel .hg-doel').first().focus();
  await p.keyboard.press('Enter');
  await p.waitForTimeout(500);
  assert.ok(await p.evaluate(() => !!document.activeElement.closest('.chat-paneel .hb-gesprek')), `na een keuze: ${(await focus(p))?.naam}`);
  await inBeeld(p);
  await p.locator('.chat-paneel textarea').focus();
  await p.keyboard.type('Wanneer wordt toeslag uitbetaald?');
  await p.keyboard.press('Enter');
  await p.locator('.chat-paneel [role=log] .hb-helder').last().waitFor();
  await p.keyboard.press('Escape');
  assert.ok(await p.locator('.chat-paneel').isHidden());
  assert.ok(await link.evaluate((e) => e === document.activeElement), 'terug naar de link waarmee je begon');
  assert.equal(await p.evaluate(() => document.querySelectorAll('[inert]').length), 0);
  await p.locator('.chat-knop').focus();
  await p.keyboard.press('Enter');
  await p.locator('.chat-paneel:not([hidden])').waitFor();
  await p.keyboard.press('Escape');
  await actief(p, '.chat-knop');
  await ctx.close();
});

test('de knop van Helder ligt op de telefoon nooit over een vraag, veld, knop of antwoord', async () => {
  const mis = [];
  await Promise.all([320, 360, 390].map(async (width) => {
    const ctx = await ctxVoor({ viewport: { width, height: 740 } });
    const p = await open(ctx, `${s.basis}/`, fouten);
    for (const pad of ROUTES.filter((r) => r !== '/vraag/')) {
      await p.goto(s.basis + pad);
      await p.waitForTimeout(150);
      const eind = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
      for (let y = 0; y < Math.min(eind, 4200); y += 170) {
        await p.evaluate((n) => scrollTo(0, n), y);
        await p.waitForTimeout(170);
        const op = await p.evaluate(() => {
          const k = document.querySelector('.chat-knop'), b = k.getBoundingClientRect();
          if (b.width < 24 || b.height < 44 || b.right > innerWidth + 1) return `knop is ${b.width}x${b.height}`;
          for (let x = b.left + 1; x < b.right; x += 6) for (let z = b.top + 1; z < b.bottom; z += 6) {
            const e = document.elementsFromPoint(x, z).find((q) => !k.contains(q));
            const t = e?.closest('main :is(input, select, textarea, button, label, legend, summary, a)');
            if (!t) continue;
            // Een kaart mag een randje inleveren; de woorden en het veld zelf nooit
            const vakken = t.matches('input, select, textarea, main form *') ? [t.getBoundingClientRect()] : [];
            for (const w = document.createTreeWalker(t, 4); w.nextNode();) { const r = document.createRange(); r.selectNodeContents(w.currentNode); vakken.push(...r.getClientRects()); }
            if (vakken.some((q) => q.right <= innerWidth && x > q.left && x < q.right && z > q.top && z < q.bottom)) return `${t.tagName} ${(t.innerText || t.name || '').slice(0, 40)}`;
          }
          return null;
        });
        if (op) mis.push(`${pad} ${width} px, ${y}: ${op}`);
      }
    }
    await ctx.close();
  }));
  assert.deepEqual(mis, []);
});

test('raakvlakken van 44 px op de telefoon; 320 px met grote letters en ruime tekst past', async () => {
  const mis = [];
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/`, fouten);
  for (const pad of ROUTES) {
    await p.setViewportSize({ width: 390, height: 844 });
    await p.goto(s.basis + pad);
    await p.waitForTimeout(200);
    mis.push(...(await p.evaluate(() => [...document.querySelectorAll('a[href], button, input:not([type=hidden]), select, textarea, summary')].flatMap((e) => {
      if (e.closest('.skip, .chat-knop, .verborgen-tekst')) return [];
      let b = e.getBoundingClientRect();
      if (!e.checkVisibility({ opacityProperty: false }) || (b.width < 2 && !e.labels?.length)) return [];
      if (e.matches('[type=radio], [type=checkbox]')) b = (e.labels[0] || e).getBoundingClientRect();
      const zin = e.closest('p, li, td, dd, figcaption, legend, .hint');
      if (e.tagName === 'A' && zin && zin.innerText.trim().length > e.innerText.trim().length + 3) return []; // link in een zin
      return b.height < 43.5 || b.width < 24 ? [`${e.tagName} "${(e.innerText || e.name).trim().slice(0, 30)}" ${Math.round(b.width)}x${Math.round(b.height)}`] : [];
    }))).map((x) => `${pad} ${x}`));
    await p.setViewportSize({ width: 320, height: 640 });
    await p.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}' });
    for (const groot of [false, true]) {
      await p.evaluate((g) => document.documentElement.classList.toggle('groot', g), groot);
      const over = await p.evaluate(() => {
        const W = document.documentElement.clientWidth;
        if (document.documentElement.scrollWidth > W + 1) {
          const uit = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > W + 1 && !e.closest('nav')).slice(-3).map((e) => `${e.tagName}.${e.className?.baseVal ?? e.className} "${(e.innerText || '').slice(0, 24)}"`);
          return `${document.documentElement.scrollWidth} px breed door ${uit.join(' en ')}`;
        }
        const af = [...document.querySelectorAll('main button, main label, main a.knop, main h1, main h2, main h3')].find((e) => e.checkVisibility() && getComputedStyle(e).overflow === 'hidden' && !e.closest('.skip') && e.clientWidth > 5 && (e.scrollWidth > e.clientWidth + 2 || e.scrollHeight > e.clientHeight + 4));
        return af ? `afgesneden: ${af.innerText.slice(0, 40)}` : null;
      });
      if (over) mis.push(`${pad} 320 px${groot ? ' groot' : ''}: ${over}`);
    }
  }
  await ctx.close();
  assert.deepEqual([...new Set(mis)], []);
});

test('minder beweging: geen vloeiend scrollen vanuit de code', async () => {
  const ctx = await ctxVoor();
  await ctx.addInitScript(() => { const o = Element.prototype.scrollIntoView; window.tbVloeiend = 0; Element.prototype.scrollIntoView = function (a) { if (a?.behavior === 'smooth') window.tbVloeiend++; return o.call(this, a); }; });
  const p = await open(ctx, `${s.basis}/huurtoeslag-berekenen/`, fouten);
  await p.fill('[name=kaleHuur]', '680'); await p.fill('[name=inkomen]', '24000');
  await p.click('form[data-calc] [type=submit]');
  await p.locator('[data-result] .resultaat').first().waitFor();
  await p.locator('main a[data-helder]:visible').first().click();
  await p.locator('.chat-paneel .hb-gesprek > *').first().waitFor();
  await p.waitForTimeout(400);
  assert.deepEqual(await p.evaluate(() => [window.tbVloeiend, getComputedStyle(document.documentElement).scrollBehavior]), [0, 'auto']);
  await ctx.close();
});

test('koppen lopen door tot in de uitslag, zonder een niveau over te slaan', async () => {
  const ctx = await ctxVoor();
  const p = await open(ctx, `${s.basis}/huurtoeslag-berekenen/`, fouten);
  const volgorde = async (naam) => { await p.addScriptTag({ content: axeBron }); assert.deepEqual(await p.evaluate(async () => { document.querySelectorAll('main details').forEach((d) => { d.open = true; }); return (await window.axe.run(document, { runOnly: ['heading-order', 'page-has-heading-one', 'empty-heading'] })).violations.map((v) => `${v.id} ${v.nodes[0].target}`); }), [], naam); };
  await p.fill('[name=kaleHuur]', '680'); await p.fill('[name=inkomen]', '24000');
  await p.click('form[data-calc] [type=submit]');
  await p.locator('[data-result] .resultaat').first().waitFor();
  await volgorde('huurtoeslag');
  assert.ok(await p.locator('[data-result] a.mo-actie').evaluateAll((l) => l.every((e) => e.getBoundingClientRect().height >= 43.5)));
  await p.goto(`${s.basis}/brief-maken/?wat=klopt&brief=terugbetalen`);
  await p.locator('.bm-advies h3').first().waitFor();
  await volgorde('brief maken');
  await p.goto(`${s.basis}/toeslagenradar/`);
  await p.waitForSelector('[data-radar-vragen][data-klaar]');
  for (let i = 0; i < 6; i++) await p.click('[data-verder]');
  await p.locator('.rd-uitslag').waitFor();
  await volgorde('uitslag van de Radar');
  await ctx.close();
});

test('hoog contrast: gemaakte keuze blijft te zien; axe op de stappen zelf, licht en donker', async () => {
  const c = await ctxVoor({ forcedColors: 'active' });
  const h = await open(c, `${s.basis}/toeslagenradar/`, fouten);
  await h.waitForSelector('[data-radar-vragen][data-klaar]');
  const vlak = (w) => h.locator(`[name=partner][value=${w}] + span`).evaluate((e) => getComputedStyle(e).backgroundColor);
  await h.locator('[name=partner][value=nee]').check({ force: true });
  assert.notEqual(await vlak('nee'), await vlak('ja'));
  await c.close();
  const ctx = await ctxVoor();
  for (const pad of ROUTES) {
    const p = await open(ctx, s.basis + pad, fouten);
    if (pad === '/vraag/') await p.locator('.hg-doel').first().click();
    await p.locator('.chat-knop').click({ timeout: 1000 }).catch(() => {});
    await p.addScriptTag({ content: axeBron });
    for (const kleur of ['licht', 'dark']) {
      await zetThema(p, kleur);
      const r = await p.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }));
      assert.deepEqual(r.violations.map((v) => `${pad} ${kleur}: ${v.id} ${v.nodes.slice(0, 2).map((n) => n.target).join(' | ')}`), []);
    }
    await p.close();
  }
  await ctx.close();
});
