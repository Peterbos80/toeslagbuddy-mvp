// Elke pagina op elk soort scherm: telefoons (ook heel smal en op hun kant), tablets,
// laptops en grote schermen. Plus: aanraken op nagebootste iPhones, iPads en
// Android-toestellen. Draait in Chromium vóór elke publicatie, en wekelijks ook in
// Safari (WebKit) en Firefox: .github/workflows/apparaten.yml.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { devices } from 'playwright';
import { start, paginas } from './helpers.js';

let s;
before(async () => { s = await start(); });
after(async () => { await s.stop(); });

// Breedte × hoogte in CSS-pixels; samen dekken ze vrijwel elk toestel
const MATEN = [
  [280, 650], // gevouwen vouwtelefoon
  [320, 568], // iPhone SE (1e generatie)
  [360, 740], [375, 667], [390, 844], [412, 915], [430, 932], // de meeste telefoons
  [600, 960], [768, 1024], [820, 1180], // kleine en gewone tablets
  [667, 375], [844, 390], // telefoon op zijn kant
  [1024, 768], [1366, 768], [1920, 1080], // tablet op zijn kant, laptop, groot scherm
];

const binnen = (belofte, ms, wat) => { let t; return Promise.race([belofte, new Promise((_, nee) => { t = setTimeout(() => nee(new Error(`${wat}: geen antwoord binnen ${ms / 1000} s`)), ms); })]).finally(() => clearTimeout(t)); };
const opnieuw = async (meet, vers, wat) => {
  try { return await binnen(meet(), 15000, wat); } catch (e) {
    console.log(`# ${e.message}; opnieuw in een vers tabblad`);
    await vers();
    return binnen(meet(), 15000, `${wat}, tweede keer`);
  }
};

test(`geen enkele pagina valt buiten beeld op ${MATEN.length} schermmaten`, async () => {
  const lijst = [...(await paginas()), '/afmelden/', '/widget/snelcheck/', '/widget/kinderopvang/'];
  const mis = [], fouten = [];
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    const ctx = await s.browser.newContext({ hasTouch: true, reducedMotion: 'reduce' });
    // Ook zonder afbreekwoordenboek (oude Android, sommige computers) moet het passen
    await ctx.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const e = document.createElement('style'); e.textContent = '*{hyphens:manual!important;-webkit-hyphens:manual!important}'; document.head.append(e); }));
    let p, pad;
    const nieuw = async () => { p = await ctx.newPage(); p.on('pageerror', (e) => fouten.push(`${pad}: ${e.message}`)); };
    await nieuw();
    while (i < lijst.length) {
      pad = lijst[i++];
      await p.goto(s.basis + pad);
      for (const [width, height] of MATEN) {
        // Een meting heeft zelf geen tijdslimiet: antwoordt het tabblad niet, dan één keer opnieuw in een vers tabblad.
        // Blijft het stil, dan is dat een fout met de naam van de pagina en de maat, en geen test die eindeloos wacht.
        const over = await opnieuw(async () => { await p.setViewportSize({ width, height }); return p.evaluate(() => new Promise((r) => { const meet = () => {
          const W = document.documentElement.clientWidth, d = document.documentElement.scrollWidth - W;
          // Een keuzelijst mag zelf nooit buiten beeld vallen, ook niet als iets eromheen de rest afsnijdt
          const lijst = [...document.querySelectorAll('select')].find((x) => { const b = x.getBoundingClientRect(); return b.width && b.right > W + 1; });
          if (lijst) return r(`keuzelijst ${lijst.name} loopt tot ${Math.round(lijst.getBoundingClientRect().right)} px`);
          if (d <= 1) return r(null);
          const uit = [...document.querySelectorAll('body *')].filter((e) => { const b = e.getBoundingClientRect(); return b.width && Math.max(b.right, b.left + e.scrollWidth) > W + 1; });
          const e = uit.filter((x) => !uit.some((y) => y !== x && x.contains(y))).pop();
          return r(`${d} px te breed door ${e ? `<${e.tagName.toLowerCase()} class="${e.getAttribute('class') || ''}"> ${e.textContent.trim().slice(0, 40)}` : '?'}`);
        }; requestAnimationFrame(meet); setTimeout(meet, 2000); })); }, async () => { const oud = p; await nieuw(); oud.close().catch(() => {}); await p.goto(s.basis + pad); }, `${pad} op ${width} px`); // tekent de browser even niets, dan meten we toch
        if (over) mis.push(`${pad} op ${width} px: ${over}`);
      }
    }
    await binnen(ctx.close(), 15000, 'sluiten').catch(() => {}); // een vastgelopen tabblad mag het sluiten niet tegenhouden
  }));
  assert.deepEqual([mis, fouten], [[], []]);
});

const TOESTELLEN = ['iPhone SE', 'iPhone 8', 'iPhone 13 Mini', 'iPhone 15 Pro Max', 'iPhone 15 landscape', 'Galaxy S8', 'Galaxy S24', 'Galaxy A55', 'Pixel 7', 'Moto G4', 'iPad Mini', 'iPad (gen 7)', 'iPad Pro 11 landscape', 'Galaxy Tab S9'];
test(`met de vinger: menu, rekenhulp en Helder op ${TOESTELLEN.length} toestellen`, async () => {
  const fouten = [];
  let i = 0;
  const een = async (naam) => {
    const { defaultBrowserType, ...d } = devices[naam];
    const ctx = await s.browser.newContext({ ...d, reducedMotion: 'reduce' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => fouten.push(`${naam}: ${e.message}`));
    await p.goto(`${s.basis}/zorgtoeslag-berekenen/`);
    // Velden die te klein zijn, laten een iPhone inzoomen
    assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('input:not([type=checkbox]):not([type=radio]), select, textarea')].filter((e) => e.getBoundingClientRect().width > 2 && parseFloat(getComputedStyle(e).fontSize) < 16).map((e) => e.name)), [], naam);
    const form = p.locator('form[data-calc]').first();
    await form.locator('input[name=inkomen]').fill('24000');
    await form.locator('button[type=submit]').tap();
    await p.locator('[data-result] .resultaat').first().waitFor();
    assert.match(await p.locator('[data-result]').first().innerText(), /€\s?\d+/, naam);
    // Vanuit de uitkomst door naar Helder; het gesprek past op het scherm
    await p.locator('[data-result] a[data-helder=verandert]').tap();
    await p.locator('.chat-paneel:not([hidden]) .hb-gesprek > *').first().waitFor();
    const maat = await p.evaluate(() => { const r = document.querySelector('.chat-paneel').getBoundingClientRect(); const sl = document.querySelector('.chat-sluit').getBoundingClientRect(); return [r.left >= 0, r.top >= 0, r.right <= innerWidth + 1, r.bottom <= innerHeight + 1, r.height >= Math.min(innerHeight, 480) - 1, Math.min(sl.width, sl.height) >= 40]; });
    assert.deepEqual(maat, [true, true, true, true, true, true], `${naam}: ${maat}`);
    await p.locator('.chat-sluit').tap();
    assert.ok(await p.locator('.chat-paneel').isHidden(), naam);
    // Het menu gaat open met de vinger en een link erin werkt
    const menu = p.locator('header.site [aria-controls][aria-expanded]:visible').first();
    if (await menu.count()) {
      await menu.tap();
      assert.equal(await menu.getAttribute('aria-expanded'), 'true', naam);
    }
    await ctx.close();
  };
  await Promise.all(Array.from({ length: 4 }, async () => { while (i < TOESTELLEN.length) await een(TOESTELLEN[i++]); }));
  assert.deepEqual(fouten, []);
});

test('Helder is op elke logische plek te bereiken', async () => {
  const ctx = await s.browser.newContext({ viewport: { width: 1200, height: 900 }, reducedMotion: 'reduce' });
  const p = await ctx.newPage();
  const zonder = [];
  for (const pad of await paginas()) {
    if (/^\/(en|beheer|vraag|instagram)\//.test(pad)) continue; // Engels, beheer, en waar Helder zelf staat
    await p.goto(s.basis + pad);
    if (!(await p.locator('.chat-knop').count())) zonder.push(pad);
  }
  assert.deepEqual(zonder, []);
  await p.goto(`${s.basis}/contact/`);
  await p.locator('main a[data-helder]').first().click();
  await p.locator('.chat-paneel:not([hidden])').waitFor();
  assert.equal(new URL(p.url()).pathname, '/contact/');
  await ctx.close();
});
