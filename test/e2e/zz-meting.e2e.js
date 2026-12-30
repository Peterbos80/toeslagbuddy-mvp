// Tijdelijk: meet wat er in Safari en Firefox gebeurt
import { test } from 'node:test';
import { start, open } from './helpers.js';
test('meting', async () => {
  const s = await start(); const f = [];
  const zeg = (...a) => console.log('MEET', ...a.map((x) => (typeof x === 'string' ? x : JSON.stringify(x))));
  for (const rm of ['reduce', 'no-preference', 'no-preference', 'enter']) {
    const c = await s.browser.newContext({ viewport: { width: 390, height: 844 }, reducedMotion: rm === 'enter' ? 'no-preference' : rm });
    const p = await open(c, `${s.basis}/brief-incassobureau/`, f);
    await p.evaluate(() => { window.L = []; for (const t of ['mousedown', 'mouseup', 'click', 'submit', 'scroll']) addEventListener(t, (e) => L.push([t, e.target?.tagName || '', (e.target?.innerText || '').slice(0, 14), Math.round(scrollY)].join('/')), true); });
    await p.fill('#ic-rekening', '250'); await p.fill('#ic-kosten', '75');
    if (rm === 'enter') await p.keyboard.press('Enter'); else await p.getByRole('button', { name: 'Reken na' }).click(); await p.waitForTimeout(900);
    zeg('incasso', rm, p.url().replace(s.basis, ''), await p.evaluate(() => [window.L?.filter((x, i, a) => !x.startsWith('scroll') || !a[i + 1]?.startsWith('scroll')), document.querySelector('[data-incasso-uitkomst]').innerText.slice(0, 60)]));
    await c.close();
  }
  const T = { viewport: { width: 390, height: 844 }, hasTouch: true, reducedMotion: 'reduce', bypassCSP: true };
  for (const pad of ['/vraag/', '/huurtoeslag-berekenen/']) {
    const c = await s.browser.newContext(T); const p = await open(c, s.basis + pad, f); await p.waitForTimeout(250); let gezegd = 0;
    for (let n = 0; n < 260 && gezegd < 6; n++) {
      await p.keyboard.press('Tab'); await p.waitForTimeout(25);
      const r = await p.evaluate(async () => {
        const e = document.activeElement; if (!e || e === document.body) return 'eind';
        const m = () => { const b = e.getBoundingClientRect(), t = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return { y: Math.round(b.top), h: Math.round(b.height), x: Math.round(b.left), sy: Math.round(scrollY), boven: t ? `${t.tagName}.${t.className}`.slice(0, 50) : null, ok: !!t && (e.contains(t) || t.contains(e) || !!t.closest('label')?.contains(e)) }; };
        const a = m(); if (a.ok || e.matches('[type=radio],[type=checkbox]')) return null; await new Promise((k) => setTimeout(k, 700)); const b = m();
        return b.ok ? null : { wie: `${e.tagName} ${e.name || ''} ${(e.innerText || '').slice(0, 30)}`, a, b, H: document.documentElement.scrollHeight, h: innerHeight };
      });
      if (r === 'eind') break; if (r) { zeg(pad, n, r); gezegd++; }
    }
    await c.close();
  }
  const c = await s.browser.newContext(T); const p = await open(c, `${s.basis}/`, f);
  await p.setViewportSize({ width: 390, height: 844 }); await p.goto(`${s.basis}/mijn-buddy/`); await p.waitForTimeout(200); await p.setViewportSize({ width: 320, height: 640 });
  await p.addStyleTag({ content: '*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important} p{margin-bottom:2em!important}' });
  for (const g of [false, true]) { await p.evaluate((x) => document.documentElement.classList.toggle('groot', x), g); zeg('buddy', g, await p.evaluate(() => [document.documentElement.scrollWidth, [...document.querySelectorAll('body *')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().right > 321).map((e) => `${e.tagName}.${String(e.className).slice(0, 30)}#${e.id} ${Math.round(e.getBoundingClientRect().right)}`).slice(0, 12)])); }
  zeg('fouten', f); await s.stop();
});
