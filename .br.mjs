import { start } from './test/e2e/helpers.js';
import { readFileSync } from 'node:fs';
const s = await start(); const uit = {};
const paden = [...readFileSync('dist/sitemap.xml','utf8').matchAll(/<loc>https:\/\/www\.toeslagbuddy\.nl([^<]*)</g)].map(m=>m[1]).concat(['/afmelden/','/widget/kinderopvang/','/widget/snelcheck/','/404.html','/beheer/']);
let i = 0;
await Promise.all(Array.from({length:4}, async () => {
  const c = await s.browser.newContext({ hasTouch:true, reducedMotion:'reduce' }); await c.route(/\.woff2/, r=>r.abort()); const p = await c.newPage();
  while (i<paden.length) { const pad = paden[i++]; await p.goto(s.basis+pad);
    for (const [w,extra] of [[280,''],[320,''],[390,'html{font-size:130%}'],[390,'html{font-size:160%}']]) {
      await p.setViewportSize({width:w,height:700}); await p.evaluate((x)=>{ let e=document.getElementById('xx'); if(!e){e=document.createElement('style');e.id='xx';document.head.append(e);} e.textContent="*{font-family:'DejaVu Sans',Verdana,sans-serif !important}"+x; }, extra).catch(()=>{});
      const r = await p.evaluate(()=>new Promise(k=>requestAnimationFrame(()=>{ const W=document.documentElement.clientWidth, d=document.documentElement.scrollWidth-W; if(d<=1) return k(null); const o=[]; const inS=(e)=>{let q=e.parentElement;while(q&&q!==document.documentElement){if(/(auto|scroll|hidden|clip)/.test(getComputedStyle(q).overflowX))return true;q=q.parentElement;}return false;}; for(const e of document.querySelectorAll('body *')){const b=e.getBoundingClientRect(); if(b.width&&(b.right>W+1||(e.scrollWidth>e.clientWidth+1&&b.left+e.scrollWidth>W+1&&getComputedStyle(e).overflowX==='visible'))&&!inS(e)) o.push(e);} const diep=o.filter(e=>!o.some(x=>x!==e&&e.contains(x))); k(d+' '+[...new Set(diep.map(e=>e.tagName.toLowerCase()+'.'+String(e.className.baseVal??e.className).split(' ')[0]+(getComputedStyle(e).whiteSpace==='nowrap'?'[nowrap]':'')+' in '+(e.parentElement?.closest('[class]')?.className||'').toString().split(' ')[0]))].slice(0,3).join(' | ')); })));
      if (r) (uit[(extra?'groot'+extra.match(/\d+/)[0]:w)+' '+r.replace(/^\d+ /,'')] ||= []).push(pad+'('+r.split(' ')[0]+')');
    } }
}));
for (const [k,v] of Object.entries(uit).sort()) console.log(k,'→',v.length,v.slice(0,4).join(' '));
await s.stop();
