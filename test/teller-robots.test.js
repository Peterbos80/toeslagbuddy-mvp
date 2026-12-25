// De bezoekersteller telt mensen: robots die zich bekendmaken en testbrowsers niet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isRobot, startTeller } from '../public/js/teller.js';

const CHROME = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';
const ROBOTS = [
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/143.0.0.0 Safari/537.36',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/143.0.0.0 Safari/537.36',
  'Mozilla/5.0 (compatible; Google-InspectionTool/1.0;)', 'Mediapartners-Google', 'AdsBot-Google (+http://www.google.com/adsbot.html)',
  'Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; GPTBot/1.3; +https://openai.com/gptbot', 'facebookexternalhit/1.1',
  'Mozilla/5.0 (compatible; YandexRenderResourcesBot/1.0)', 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/143.0.0.0 Safari/537.36', `${CHROME} Chrome-Lighthouse`,
];
const MENSEN = [
  CHROME, 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1',
  'Mozilla/5.0 (Linux; Android 13; CUBOT P80 Build/TP1A) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  'Mozilla/5.0 (Android 14; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0', '',
];

test('robots en testbrowsers worden herkend, gewone telefoons en computers niet', () => {
  for (const userAgent of ROBOTS) assert.ok(isRobot({ userAgent }), userAgent);
  for (const userAgent of MENSEN) assert.ok(!isRobot({ userAgent }), userAgent);
  assert.ok(isRobot({ userAgent: CHROME, webdriver: true }));
});

test('een robot stuurt niets naar de teller, een mens wel', () => {
  const venster = (userAgent) => {
    const verstuurd = [], document = { referrer: '', visibilityState: 'visible', querySelector: () => null, addEventListener() {} };
    startTeller({ url: 'https://x.test', sleutel: 's' }, { location: { pathname: '/zorgtoeslag-berekenen/', search: '', hostname: 'www.toeslagbuddy.nl', origin: 'https://www.toeslagbuddy.nl' }, navigator: { userAgent }, document, performance: {}, matchMedia: () => ({ matches: false }), addEventListener() {}, setInterval: () => 0, clearInterval() {}, fetch: (u, o) => { verstuurd.push(JSON.parse(o.body).d); return Promise.resolve(); } });
    return verstuurd;
  };
  assert.deepEqual(venster(ROBOTS[0]), []);
  assert.deepEqual(venster(CHROME), [{ p: '/zorgtoeslag-berekenen/', b: 'direct', a: 'c' }]);
});
