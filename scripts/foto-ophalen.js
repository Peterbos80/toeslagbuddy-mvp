// Maakt van de gekozen foto's de bestanden voor de site (public/foto/):
//   git fetch origin foto-gemaakt-<nummer van de run> && git archive FETCH_HEAD | tar -x -C <map>
//   CHROMIUM_PATH=… node scripts/foto-ophalen.js <map>     alle opdrachten met "gekozen"
//   CHROMIUM_PATH=… node scripts/foto-ophalen.js <map> --lijst data/portretten.json   de portretten bij de verhalen
//   CHROMIUM_PATH=… node scripts/foto-ophalen.js <map> --vel vel.jpg   overzicht om te beoordelen
// Per foto: 960, 720 en 330 breed (3:2) voor de pagina, 1200×675 en 1080×1350 (jpg) om te delen.
// "licht": 1.3 maakt een te donkere foto lichter. "midden": [x, y] in data/foto-opdrachten.json zegt waar het onderwerp zit (0 tot 1) bij het bijsnijden.
// "vak": [x, y, breedte, hoogte] in beeldpunten gebruikt alleen dat deel, bijvoorbeeld zonder onleesbare letters aan de rand.
import { mkdirSync, readFileSync, writeFileSync, existsSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..'), UIT = join(ROOT, 'public/foto');
/** Uitsnede met verhouding b:h, zo groot mogelijk, met het onderwerp zo veel mogelijk in het midden. */
export function uitsnede(W, H, b, h, [mx, my] = [0.5, 0.5]) {
  const s = Math.min(W / b, H / h), w = Math.round(b * s), v = Math.round(h * s);
  const klem = (x, max) => Math.max(0, Math.min(max, Math.round(x)));
  return { x: klem(mx * W - w / 2, W - w), y: klem(my * H - v / 2, H - v), w, h: v };
}
export const VORMEN = [['', 960, 640, 'webp', 0.76], ['-midden', 720, 480, 'webp', 0.74], ['-klein', 330, 220, 'webp', 0.74], ['-delen', 1200, 675, 'jpeg', 0.86], ['-staand', 1080, 1350, 'jpeg', 0.86]];

// Alleen voor een foto met "breed": true (de startpagina): over de volle breedte, en een lagere voor de telefoon
// Portretten bij de verhalen: minder sterk samengeperst, anders wordt huid glad en oogt een gezicht nep
export const VORMEN_PORTRET = [['', 960, 640, 'webp', 0.86], ['-midden', 720, 480, 'webp', 0.88], ['-klein', 330, 220, 'webp', 0.86]];
export const VORMEN_BREED = [['-breed', 1536, 640, 'webp', 0.72], ['-breed-klein', 720, 352, 'webp', 0.62]];

async function main() {
  const [map, vlag, vel] = process.argv.slice(2);
  if (!map || !existsSync(map)) { console.log('✗ Geef de map met foto’s op'); process.exit(1); }
  const lijst = JSON.parse(readFileSync(join(ROOT, vlag === '--lijst' ? vel : 'data/foto-opdrachten.json'), 'utf8')).opdrachten;
  const { chromium } = await import('playwright');
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  const p = await browser.newPage();
  const data = (f) => `data:image/jpeg;base64,${readFileSync(f).toString('base64')}`;
  if (vlag === '--vel') {
    const f = readdirSync(map).filter((x) => x.endsWith('.jpg')).sort();
    await p.setViewportSize({ width: 1640, height: 10 });
    await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:1fr 1fr;gap:10px;font:18px sans-serif">${f.map((x) => `<div><img src="${data(join(map, x))}" style="width:100%;display:block">${x}</div>`).join('')}`);
    await p.screenshot({ path: vel, fullPage: true, type: 'jpeg', quality: 80 });
  } else {
    mkdirSync(UIT, { recursive: true });
    for (const o of lijst.filter((x) => x.gekozen)) {
      const bron = join(map, `${o.id}-${o.gekozen}.jpg`);
      if (!existsSync(bron)) { console.log(`– ${o.id}: niet in de map, de foto op de site blijft staan`); continue; }
      for (const [eind, b, h, soort, q] of vlag === '--lijst' ? VORMEN_PORTRET : o.breed ? [...VORMEN, ...VORMEN_BREED] : VORMEN) {
        const maat = await p.evaluate(async ([src, wazig, licht]) => { const i = new Image(); i.src = src; await i.decode();
          // Onleesbare letters op een scherm of papier: dat vlak wordt wazig
          const c = Object.assign(document.createElement('canvas'), { width: i.naturalWidth, height: i.naturalHeight }), x = c.getContext('2d'); x.drawImage(i, 0, 0);
          for (const vlak of wazig) { x.save(); x.beginPath(); vlak.forEach(([a, b]) => x.lineTo(a, b)); x.closePath(); x.clip(); x.filter = 'blur(9px)'; x.drawImage(i, 0, 0); x.restore(); }
          // "licht": middentonen omhoog (1.3 = duidelijk lichter); wit blijft wit, zwart blijft zwart
          if (licht > 1) { const d = x.getImageData(0, 0, c.width, c.height), t = Uint8ClampedArray.from({ length: 256 }, (_, v) => Math.round(255 * (v / 255) ** (1 / licht)));
            for (let n = 0; n < d.data.length; n++) if (n % 4 !== 3) d.data[n] = t[d.data[n]];
            x.putImageData(d, 0, 0); }
          window.foto = c; return [c.width, c.height]; }, [data(bron), o.wazig || [], o.licht || 1]);
        const [vx, vy, vb, vh] = o.vak || [0, 0, ...maat];
        const u = uitsnede(vb, vh, b, h, (eind.startsWith('-breed') && o.middenBreed) || o.midden); u.x += vx; u.y += vy;
        const uit = await p.evaluate(([b, h, u, soort, q]) => { const c = Object.assign(document.createElement('canvas'), { width: b, height: h }), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(window.foto, u.x, u.y, u.w, u.h, 0, 0, b, h); return c.toDataURL(`image/${soort}`, q).split(',')[1]; }, [b, h, u, soort, q]);
        writeFileSync(join(UIT, `${o.bestand}${eind}.${soort === 'jpeg' ? 'jpg' : 'webp'}`), Buffer.from(uit, 'base64'));
      }
      console.log(`✓ ${o.bestand}`);
    }
  }
  await browser.close();
}
if (process.argv[1] === fileURLToPath(import.meta.url)) await main();
