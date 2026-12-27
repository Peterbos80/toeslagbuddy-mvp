// Rendert alle posts uit de kalender als JPEG (1080×1350, Instagram 4:5) naar
// dist/social/, zodat ze met de site mee online komen. Instagram haalt de
// afbeeldingen daar op bij het plaatsen.
//
//   node social/render.js            → kalender + afbeeldingen
//   node social/render.js --kalender → alleen kalender.json (geen browser nodig)
import { mkdirSync, writeFileSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import config from '../site.config.js';
import { csp, bedrijfsgegevens } from '../src/site/layout.js';
import { kalender } from './content.js';
import { updates, tiktokScripts } from './updates.js';
import { fotoVoorPost } from './foto-bij.js';
import { facebookFeed, fbDia } from './feed.js';
import { pinterestFeed } from './pinterest.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const UIT = join(ROOT, 'dist/social');
const alleenKalender = process.argv.includes('--kalender');

// Doorlopend: van een week terug tot 4 weken vooruit (de site wordt elke dag opnieuw gebouwd)
const dag = (d) => new Date(Date.now() + d * 864e5).toISOString().slice(0, 10);
const extraPad = join(ROOT, 'social/extra.json');
const extra = existsSync(extraPad) ? JSON.parse(readFileSync(extraPad, 'utf8')) : [];
const posts = kalender(config.instagram.startDatum, { van: dag(-7), tot: dag(28), extra, url: config.url }).map((p) =>
  p.type === 'video'
    ? p
    : {
        ...p,
        afbeeldingen: p.slides.map((_, i) => `${config.url}/social/${p.id}/${i + 1}.jpg`),
        video: `${config.url}/social/${p.id}/video.mp4`, // gemaakt door social/video.js
      },
);
const uniek = [...new Map(posts.filter((p) => p.slides.length).map((p) => [p.id, p])).values()];

mkdirSync(UIT, { recursive: true });
writeFileSync(join(UIT, 'kalender.json'), JSON.stringify(posts, null, 2));
writeFileSync(join(UIT, 'facebook.xml'), facebookFeed(posts, { url: config.url }));
writeFileSync(join(UIT, 'pinterest.xml'), pinterestFeed(posts, { url: config.url }));
writeFileSync(join(UIT, 'updates.json'), JSON.stringify({ updates, tiktokScripts }, null, 2));

// Overzicht om te lezen en te controleren (niet geïndexeerd)
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
writeFileSync(
  join(UIT, 'index.html'),
  `<!doctype html><html lang="nl"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp({ slug: '/social/' })}"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Contentkalender</title>
<style>body{font:15px/1.5 system-ui;margin:0 auto;max-width:1000px;padding:16px;background:#f7f8f5;color:#1d2521}article{background:#fff;border-radius:12px;padding:16px;margin:16px 0}.s{display:flex;gap:8px;overflow-x:auto}.s img{width:180px;border-radius:8px}pre{white-space:pre-wrap;font:inherit;background:#f2f4f1;padding:12px;border-radius:8px}</style></head><body>
<h1>Instagram-contentkalender</h1>
<h2>Grappige persona-updates (X, Threads, Bluesky)</h2>
${updates.map((u) => `<article><p><strong>${esc(u.persona)}</strong> · ${u.tekst.length} tekens</p><pre>${esc(u.tekst)}</pre></article>`).join('')}
<h2>TikTok-scripts</h2>
${tiktokScripts.map((t) => `<article><h3>${esc(t.titel)} (${esc(t.persona)})</h3><p><strong>Hook:</strong> ${esc(t.hook)}</p><ol>${t.beats.map((b) => `<li>${esc(b)}</li>`).join('')}</ol><p><strong>CTA:</strong> ${esc(t.cta)}</p></article>`).join('')}
<h2>Instagram-kalender</h2>
${posts.map((p) => `<article><h2>${p.datum} ${p.tijd} · ${esc(p.id)}</h2><div class="s">${p.slides.length ? p.slides.map((_, i) => `<img src="${p.id}/${i + 1}.jpg" alt="">`).join('') : `<img src="${esc(p.afbeeldingen[0].replace(config.url, ''))}" alt="">`}</div><p><a href="${esc((p.video || '').replace(config.url, ''))}" download>Video downloaden (Reels/TikTok)</a></p><pre>${esc(p.caption)}</pre></article>`).join('')}
<footer>${bedrijfsgegevens()}</footer>
</body></html>`,
);

if (alleenKalender) {
  console.log(`✓ Kalender met ${posts.length} posts`);
  process.exit(0);
}

const { chromium } = await import('playwright');
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const page = await browser.newPage({ viewport: { width: 1080, height: 1350 } });

for (const post of uniek) {
  mkdirSync(join(UIT, post.id), { recursive: true });
  for (const [i, slide] of post.slides.entries()) {
    await page.setContent(slideHtml(slide, i + 1, post.slides.length, fotoBij(post)));
    await page.screenshot({ path: join(UIT, post.id, `${i + 1}.jpg`), type: 'jpeg', quality: 90 });
  }
}
// Los plaatje voor Facebook: de eerste dia zonder "Swipe" en paginanummer; ook bij een video
for (const post of new Map(posts.map((p) => [p.id, p])).values()) {
  mkdirSync(join(UIT, post.id), { recursive: true });
  await page.setContent(facebookHtml(fbDia(post), fotoBij(post)));
  await page.screenshot({ path: join(UIT, post.id, 'facebook.jpg'), type: 'jpeg', quality: 90 });
}
await browser.close();
console.log(`✓ ${uniek.length} posts gerenderd in dist/social/ (${posts.length} in de kalender)`);

// Lettertypes van de site, ingebed (setContent kan geen bestanden van schijf laden)

function fontsCss() {
  const font = (f) => readFileSync(join(ROOT, 'public/fonts', f)).toString('base64');
  return (globalThis.__tbFonts ??= `@font-face{font-family:Fraunces;src:url(data:font/woff2;base64,${font('fraunces-latin-soft-normal.woff2')}) format('woff2');font-weight:100 900}
@font-face{font-family:Figtree;src:url(data:font/woff2;base64,${font('figtree-latin-wght-normal.woff2')}) format('woff2');font-weight:300 900}`);
}

// De jaarstrook als vast beeldmerk: 12 maanden, de huidige gemarkeerd
function strook(donker) {
  const nu = new Date().getMonth();
  return `<div class="strook">${Array.from({ length: 12 }, (_, m) => `<i class="${m < nu ? 'terug' : m === nu ? 'nu' : ''}"></i>`).join('')}</div>`;
}

function fotoBij(post) {
  const f = fotoVoorPost(post);
  return f && `data:image/jpeg;base64,${readFileSync(join(ROOT, `public/foto/${f.bestand}-staand.jpg`)).toString('base64')}`;
}
function fotoHtml(s, nr, totaal, foto) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontsCss()}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;background:#fff;color:#12283c;font-family:Figtree,system-ui,sans-serif;display:grid;grid-template-rows:1fr auto;overflow:hidden}
.f{background:url(${foto}) 50% 30%/cover;position:relative}
.t{padding:52px 72px 48px}h1{font-family:Fraunces,Georgia,serif;font-weight:560;font-size:${s.titel.length > 48 ? 68 : 80}px;line-height:1.06;margin:0 0 18px;letter-spacing:-.02em}p{font-size:38px;margin:0;color:#3f5367}
.o{display:flex;justify-content:space-between;align-items:center;margin-top:36px;font-size:28px;color:#3f5367}.o b{font-family:Fraunces,Georgia,serif;font-size:36px;font-weight:600;color:#0b7a5e}
</style></head><body><div class="f"></div><div class="t"><h1>${esc(s.titel)}</h1>${s.sub ? `<p>${esc(s.sub)}</p>` : ''}<div class="o"><b>toeslagbuddy.nl</b><span>${totaal ? `${nr}/${totaal}` : ''}</span></div></div></body></html>`;
}
// Facebook snijdt een foto op sommige plekken bij: we zagen 12% van elke zijkant wegvallen.
// Daarom staat alle tekst gecentreerd in het midden: 18% vrij aan de zijkanten en 10% onderaan.
function facebookHtml(s, foto) {
  if (s.soort === 'plaatje') return plaatjeHtml(s).replace('<body style="margin:0">', '<body style="margin:0;background:linear-gradient(180deg,#d8ecfc,#fff);height:1350px;display:grid;place-items:center">').replace('width:1080px;height:1350px', 'width:820px;height:1025px;border-radius:24px');
  const bg = foto ? '#fff' : '#0b7a5e', fg = foto ? '#12283c' : '#fff';
  // Een datum of bedrag nooit over twee regels
  const vast = (t) => esc(t).replace(/(\d+) (?=januari|februari|maart|april|mei|juni|juli|augustus|september|oktober|november|december)/g, '$1&nbsp;').replace(/€ (?=\d)/g, '€&nbsp;');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontsCss()}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;background:${bg};color:${fg};font-family:Figtree,system-ui,sans-serif;display:grid;grid-template-rows:${foto ? '1fr auto' : '1fr'};overflow:hidden;text-align:center}
.f{background:url(${foto}) 50% 30%/cover}
.t{padding:48px 194px 138px;align-self:center}.l{display:inline-block;font-size:30px;font-weight:700;background:#ffc83d;color:#12283c;padding:8px 24px;border-radius:99px;${foto ? 'margin:-76px 0 18px;position:relative' : 'margin-bottom:34px'}}h1{font-family:Fraunces,Georgia,serif;font-weight:560;font-size:${foto ? (s.titel.length > 60 ? 54 : 62) : s.titel.length > 52 ? 80 : 92}px;line-height:1.08;margin:0 0 18px;letter-spacing:-.02em;text-wrap:balance}
p{font-size:${foto ? 34 : 42}px;line-height:1.3;margin:0;color:${foto ? '#3f5367' : '#e8f6f0'};text-wrap:balance}b{display:block;margin-top:30px;font-family:Fraunces,Georgia,serif;font-size:40px;font-weight:600;color:${foto ? '#0b7a5e' : '#ffe08a'}}
</style></head><body>${foto ? '<div class="f"></div>' : ''}<div class="t">${s.label ? `<div class="l">${vast(s.label)}</div>` : ''}<h1>${vast(s.titel)}</h1>${s.sub ? `<p>${vast(s.sub)}</p>` : ''}<b>toeslagbuddy.nl</b></div></body></html>`;
}
function plaatjeHtml(s) {
  return `<!doctype html><html><body style="margin:0"><img alt="" style="display:block;width:1080px;height:1350px" src="data:image/jpeg;base64,${readFileSync(join(ROOT, `public/beeld/${s.bestand}-staand.jpg`)).toString('base64')}"></body></html>`;
}

function slideHtml(s, nr, totaal, foto) {
  if (s.soort === 'plaatje') return plaatjeHtml(s);
  if (s.soort === 'haak' && foto) return fotoHtml(s, nr, totaal, foto);
  const donker = s.soort === 'haak' || s.soort === 'totaal' || s.soort === 'cta';
  const bg = donker ? '#0b7a5e' : 'linear-gradient(180deg,#d8ecfc,#ffffff 70%)';
  const fg = donker ? '#ffffff' : '#12283c';
  const lijst = (s.lijst || [])
    .map((r) =>
      Array.isArray(r)
        ? `<div class="rij"><span>${esc(r[0])}</span><b>${esc(r[1])}</b></div>`
        : `<div class="rij"><span><em>✓</em>${esc(r)}</span></div>`,
    )
    .join('');
  return `<!doctype html><html><head><meta charset="utf-8"><style>${fontsCss()}
*{box-sizing:border-box}body{margin:0;width:1080px;height:1350px;background:${bg};color:${fg};font-family:Figtree,system-ui,sans-serif;display:flex;flex-direction:column;padding:90px 88px 80px;position:relative;overflow:hidden}
${donker ? 'body::before{content:"";position:absolute;right:-220px;top:-220px;width:640px;height:640px;border-radius:50%;background:radial-gradient(circle,rgba(255,200,61,.4),transparent 65%)}' : ''}
.logo{display:flex;align-items:center;gap:18px;font-family:Fraunces,Georgia,serif;font-size:40px;font-weight:600;position:relative}.logo i{font-style:normal;font-family:Figtree;display:inline-grid;place-items:center;width:66px;height:66px;border-radius:18px;background:${donker ? '#ffffff' : '#0b7a5e'};color:${donker ? '#0b7a5e' : '#fff'};font-weight:800;position:relative}.logo i::after{content:"";position:absolute;right:-6px;top:-6px;width:20px;height:20px;border-radius:50%;background:#ffc83d}
main{flex:1;display:flex;flex-direction:column;justify-content:center;position:relative}
h1{font-family:Fraunces,Georgia,serif;font-weight:${s.soort === 'totaal' ? 600 : 560};font-size:${s.soort === 'totaal' ? 128 : s.soort === 'haak' ? 96 : 72}px;line-height:1.04;margin:0 0 30px;letter-spacing:-.02em}
p{font-size:44px;margin:0;opacity:.9;line-height:1.3}
.label{display:inline-block;align-self:flex-start;font-size:30px;font-weight:800;background:#fff5d9;color:#6f4e00;border:2px solid #ffc83d;padding:10px 22px;border-radius:99px;margin-bottom:30px}
.rij{display:flex;justify-content:space-between;align-items:center;gap:20px;font-size:44px;padding:24px 0;border-bottom:3px solid ${donker ? 'rgba(255,255,255,.22)' : '#cfe2f2'}}.rij b{color:${donker ? '#ffe08a' : '#0b7a5e'};white-space:nowrap;font-weight:800}.rij em{font-style:normal;color:${donker ? '#ffe08a' : '#0b7a5e'};font-weight:900;margin-right:20px}
.knop{margin-top:54px;align-self:flex-start;background:#ffc83d;color:#12283c;font-size:52px;font-weight:800;padding:26px 46px;border-radius:99px}
.strook{display:grid;grid-template-columns:repeat(12,1fr);gap:10px;margin:0 0 34px;height:70px;align-items:end;position:relative}.strook i{display:block;height:100%;border-radius:10px;background:${donker ? 'rgba(255,255,255,.16)' : '#ddf5ea'};border:2px solid ${donker ? 'rgba(255,255,255,.3)' : 'rgba(11,122,94,.35)'}}.strook i.terug{background:repeating-linear-gradient(135deg,${donker ? 'rgba(255,224,138,.35)' : '#e0f5e8'} 0 8px,transparent 8px 16px);border-color:${donker ? '#ffe08a' : '#1b7242'}}.strook i.nu{background:#ffc83d;border-color:#ffc83d}
footer{display:flex;justify-content:space-between;font-size:28px;opacity:.75;position:relative}
</style></head><body>
<div class="logo"><i>€</i>ToeslagBuddy</div>
<main>
${s.soort === 'haak' ? strook(donker) : ''}
${s.label ? `<div class="label">${esc(s.label)}</div>` : ''}
<h1>${esc(s.titel)}</h1>
${s.sub ? `<p>${esc(s.sub)}</p>` : ''}
${lijst ? `<div style="margin-top:30px">${lijst}</div>` : ''}
${s.knop ? `<div class="knop">${esc(s.knop)} →</div>` : ''}
</main>
<footer><span>Indicatie · officiële regels · onafhankelijk</span><span>${totaal ? `${nr}/${totaal}` : ''}</span></footer>
</body></html>`;
}
