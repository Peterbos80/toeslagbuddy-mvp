import test from 'node:test';
import { start } from './helpers.js';
test('meting', async (t) => {
  const s = await start();
  for (const ronde of [1, 2]) {
    const c = await s.browser.newContext({ viewport: { width: 390, height: 844 } });
    const p = await c.newPage(); const log = [];
    p.on('framenavigated', (f) => log.push(`nav ${f.url().replace(s.basis, '')}`)); p.on('pageerror', (e) => log.push(`fout ${e.message}`)); p.on('requestfailed', (r) => log.push(`mislukt ${r.url().replace(s.basis, '')} ${r.failure()?.errorText}`));
    await p.goto(`${s.basis}/brief-incassobureau/`);
    await p.evaluate(() => { window.ev = []; for (const n of ['pointerdown', 'mousedown', 'mouseup', 'click', 'submit', 'scroll']) window.addEventListener(n, (e) => window.ev.push(`${Math.round(performance.now())} ${n} ${e.target.tagName || 'doc'} ${e.clientX ?? ''},${e.clientY ?? ''} y=${Math.round(scrollY)}`), true); });
    await p.fill('#ic-rekening', '250'); await p.fill('#ic-kosten', '75');
    const k = p.getByRole('button', { name: 'Reken na' });
    log.push(`knop voor ${JSON.stringify(await k.boundingBox())}`);
    await k.click(); log.push(`knop na ${JSON.stringify(await k.boundingBox())}`);
    await p.waitForTimeout(1200);
    log.push(`url ${p.url().replace(s.basis, '')} uit=${(await p.locator('[data-incasso-uitkomst]').innerText()).length} ev=${JSON.stringify((await p.evaluate(() => window.ev || ['weg'])).slice(-14))}`);
    log.push(`op de plek: ${await p.evaluate(() => { const r = document.querySelector('[data-incasso] button').getBoundingClientRect(); const e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e ? `${e.tagName}.${e.className}` : 'niets'; })}`);
    log.forEach((l) => t.diagnostic(`MEET ${ronde} ${l}`));
    await c.close();
  }
  await s.stop();
});
