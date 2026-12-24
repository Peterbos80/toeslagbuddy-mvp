import { start } from './test/e2e/helpers.js';
const s = await start(); console.log(s.browser.version());
const p = await (await s.browser.newContext({hasTouch:true, viewport:{width:280,height:650}})).newPage();
for (const pad of ['/kinderopvangtoeslag-berekenen/','/documentenkluis/','/privacy/']) { await p.goto(s.basis+pad); console.log(pad, await p.evaluate(()=>[document.documentElement.scrollWidth-innerWidth, ...[...document.querySelectorAll('main table')].map(t=>{const c=t.closest('.tabel-scroll');return `${Math.round(t.getBoundingClientRect().width)} ${t.className} scroll=${!!c} ow=${getComputedStyle(t).overflowWrap}`}).slice(0,4)])); }
await s.stop();
