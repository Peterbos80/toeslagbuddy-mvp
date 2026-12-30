// Rustig laden: op een trage verbinding verspringt er niets terwijl je al leest of wilt tikken.
// Google noemt een score boven 0,1 storend (Cumulative Layout Shift); wij houden dezelfde grens aan.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { start, paginas } from './helpers.js';

const GRENS = 0.1;

const ANDER = !['', 'chromium'].includes(process.env.TB_BROWSER || ''); // Safari en Firefox kunnen verspringen niet meten

test('rustig: geen enkele pagina verspringt tijdens het laden', { skip: ANDER && 'alleen Chromium meet verspringen' }, async () => {
  const s = await start();
  try {
    // Per telefoon alle pagina's, op de laptop die met een hulpmiddel dat door een script wordt opgebouwd
    const werk = [...(await paginas()).filter((p) => !/^\/(beheer|gemeente\/.+)\//.test(p)).map((p) => [390, 844, p]), ...['/', '/toeslagenradar/', '/brief-uitleggen/', '/brief-maken/', '/mijn-buddy/', '/vraag/', '/kansen/', '/hulpverleners/'].map((p) => [1280, 800, p])];
    const mis = [];
    await Promise.all(Array.from({ length: 6 }, async () => {
      for (let w = werk.shift(); w; w = werk.shift()) {
        const [width, height, pad] = w;
        const c = await s.browser.newContext({ viewport: { width, height } });
        const p = await c.newPage();
        const cdp = await c.newCDPSession(p);
        await cdp.send('Network.enable');
        await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 80, downloadThroughput: 400e3, uploadThroughput: 100e3 });
        await p.goto(s.basis + pad, { waitUntil: 'load' });
        await p.waitForTimeout(500);
        const { som, wat } = await p.evaluate(() => new Promise((klaar) => {
          const l = [];
          new PerformanceObserver((x) => l.push(...x.getEntries().filter((e) => !e.hadRecentInput))).observe({ type: 'layout-shift', buffered: true });
          setTimeout(() => {
            const e = [...l].sort((a, b) => b.value - a.value)[0], n = e?.sources[0]?.node;
            klaar({ som: l.reduce((t, x) => t + x.value, 0), wat: n ? `${(n.nodeType === 1 ? n : n.parentElement)?.outerHTML.slice(0, 80)}` : '' });
          }, 150);
        }));
        if (som > GRENS) mis.push(`${pad} op ${width} px: ${som.toFixed(2)} door ${wat}`);
        await c.close();
      }
    }));
    assert.deepEqual(mis, []);
  } finally {
    await s.stop();
  }
});
