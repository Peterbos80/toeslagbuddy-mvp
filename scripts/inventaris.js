// Maakt docs/TOESLAGBUDDY_ASSET_INVENTORY.md: alle foto's, iconen, video's, geluiden en lettertypen,
// met maat, grootte, plek en herkomst, en wat nergens wordt gebruikt.
//   npm run build:test && node scripts/inventaris.js
// Er wordt alleen geteld en gelezen; dit script verandert of verwijdert nooit een mediabestand.
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { basename, join } from 'node:path';

const UIT = 'docs/TOESLAGBUDDY_ASSET_INVENTORY.md';
const MEDIA = /\.(avif|gif|ico|jpe?g|m4a|mp3|mp4|ogg|png|svg|ttf|vtt|wav|webm|webp|woff2?)$/i;

// ── Maat uit het bestand zelf (geen extra pakketten) ──
export function maat(b, naam) {
  const x = naam.split('.').pop().toLowerCase();
  if (x === 'png') return [b.readUInt32BE(16), b.readUInt32BE(20)];
  if (x === 'jpg' || x === 'jpeg') {
    for (let i = 2; i + 9 < b.length;) {
      if (b[i] !== 0xff) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xff) { i++; continue; } // opvulling
      if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)];
      i += 2 + b.readUInt16BE(i + 2);
    }
  }
  if (x === 'webp') {
    const soort = b.toString('latin1', 12, 16);
    if (soort === 'VP8X') return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
    if (soort === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
    if (soort === 'VP8L') { const v = b.readUInt32LE(21); return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1]; }
  }
  if (x === 'svg') { const m = b.toString('utf8').match(/<svg[^>]*viewBox="[\d.-]+ [\d.-]+ ([\d.]+) ([\d.]+)"/); return m ? [Number(m[1]), Number(m[2])] : null; }
  if (x === 'mp4' || x === 'm4a') {
    // Zoek de track met een breedte (tkhd: breedte en hoogte staan in de laatste acht bytes)
    for (let i = b.indexOf('tkhd'); i > 0; i = b.indexOf('tkhd', i + 4)) {
      const eind = i - 4 + b.readUInt32BE(i - 4), w = b.readUInt32BE(eind - 8) / 65536, h = b.readUInt32BE(eind - 4) / 65536;
      if (w && h) return [w, h];
    }
  }
  return null;
}
/** Speelduur van mp4 en m4a in seconden. */
export function duur(b) {
  const i = b.indexOf('mvhd');
  if (i < 0) return null;
  const lang = b[i + 4] === 1, schaal = b.readUInt32BE(i + (lang ? 24 : 16));
  return (lang ? Number(b.readBigUInt64BE(i + 28)) : b.readUInt32BE(i + 20)) / schaal;
}

const kb = (n) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1000))} kB`);
const wh = (m) => (m ? `${Math.round(m[0])}×${Math.round(m[1])}` : '–');
const som = (l) => l.reduce((a, f) => a + f.grootte, 0);
const tabel = (kop, rijen) => `| ${kop.join(' | ')} |\n|${kop.map(() => '---').join('|')}|\n${rijen.map((r) => `| ${r.join(' | ')} |`).join('\n')}\n`;
const lijst = (p, max = 6) => (!p.length ? '–' : p.length > max ? `${p.length} pagina's, o.a. ${p.slice(0, 3).map((u) => `\`${u}\``).join(', ')}` : p.map((u) => `\`${u}\``).join(', '));

function lopen(map, filter, uit = []) {
  for (const x of readdirSync(map, { withFileTypes: true })) {
    const p = join(map, x.name);
    if (x.isDirectory()) lopen(p, filter, uit); else if (filter(x.name)) uit.push(p);
  }
  return uit;
}

// ── Waar staat een bestand? In de gebouwde pagina's, in deelplaatjes en gegevens, of in code en feeds ──
function plekken() {
  const paginas = [];
  for (const f of lopen('dist', (n) => n.endsWith('.html'))) {
    const s = readFileSync(f, 'utf8');
    if (/http-equiv="refresh"/.test(s)) continue;
    const url = `/${f.slice(5).replace(/index\.html$/, '')}`;
    const gegevens = (s.match(/<meta[^>]+>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g) || []).join('\n');
    paginas.push({ url, zicht: s.replace(/<meta[^>]+>|<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ''), gegevens });
  }
  const los = [...lopen('dist', (n) => /\.(css|js|json|xml|webmanifest|txt)$/.test(n))].filter((f) => !/dist\/(lezer|social)\//.test(f)).map((f) => ({ f: f.slice(4), s: readFileSync(f, 'utf8') }));
  const code = [...lopen('social', (n) => n.endsWith('.js')), ...lopen('scripts', (n) => /\.(js|py)$/.test(n) && n !== 'inventaris.js'), ...lopen('test', (n) => n.endsWith('.js'))].map((f) => ({ f, s: readFileSync(f, 'utf8') }));
  const docs = [...lopen('docs', (n) => n.endsWith('.md')).filter((f) => f !== UIT), 'README.md'].map((f) => ({ f, s: readFileSync(f, 'utf8') }));
  return (pad) => {
    const u = pad.startsWith('public/') ? pad.slice(6) : null, naam = basename(pad);
    const heeft = (s) => u && new RegExp(`${u.replace(/[.\\/]/g, '\\$&')}(?![\\w.-])`).test(s);
    return {
      zicht: paginas.filter((p) => heeft(p.zicht)).map((p) => p.url), deel: paginas.filter((p) => heeft(p.gegevens)).map((p) => p.url),
      los: los.filter((x) => heeft(x.s)).map((x) => x.f), code: code.filter((x) => x.s.includes(naam)).map((x) => x.f), docs: docs.filter((x) => x.s.includes(naam)).map((x) => x.f),
    };
  };
}

// Varianten die een ander onderdeel met een samengestelde naam ophaalt; de vindplaats staat erbij
const VIA = [
  [/^public\/foto\/.+-staand\.jpg$/, 'Berichten voor Facebook en Instagram (`social/render.js`)'],
  [/^public\/beeld\/.+-staand\.jpg$/, 'Berichten en Pinterest (`social/render.js`, `social/pinterest.js`)'],
  [/^public\/video\/uitleg\/.+-verticaal\.(mp4|jpg)$/, 'Video voor Instagram, Facebook en TikTok (`social/content.js`)'],
];
const via = (pad) => VIA.find(([r]) => r.test(pad))?.[1] || '';

function maak() {
  if (!existsSync('dist/index.html')) throw new Error('Bouw eerst de site: npm run build:test');
  const zoek = plekken();
  const alle = execSync('git ls-files', { maxBuffer: 5e7 }).toString().split('\n').filter((p) => MEDIA.test(p) && existsSync(p)).map((pad) => {
    const b = readFileSync(pad);
    return { pad, naam: basename(pad), grootte: statSync(pad).size, maat: maat(b, pad), duur: /\.(mp4|m4a)$/.test(pad) ? duur(b) : null, ...zoek(pad), via: via(pad) };
  });
  const in_ = (map) => alle.filter((f) => f.pad.startsWith(map));
  const gezien = new Set();
  const neem = (l) => { l.forEach((f) => gezien.add(f.pad)); return l; };
  const waar = (f) => [f.zicht.length && lijst(f.zicht), f.deel.length && `deelplaatje of zoekgegevens: ${lijst(f.deel, 3)}`, f.los.length && `via ${f.los.slice(0, 3).map((x) => `\`${x}\``).join(', ')}`, f.via, !f.zicht.length && !f.deel.length && !f.los.length && !f.via && f.code.length && `alleen bij het maken: ${f.code.slice(0, 3).map((x) => `\`${x}\``).join(', ')}`].filter(Boolean).join('; ') || '**nergens**';

  // Foto's van mensen: één rij per foto, met alle uitsneden
  const opdrachten = JSON.parse(readFileSync('data/foto-opdrachten.json', 'utf8')).opdrachten;
  const fotos = neem(in_('public/foto/'));
  const vormen = [['', 'pagina'], ['-midden', 'midden'], ['-klein', 'klein'], ['-breed', 'breed'], ['-breed-klein', 'breed klein'], ['-delen', 'delen'], ['-staand', 'staand']];
  const fotoRijen = opdrachten.map((o) => {
    const v = vormen.map(([a, n]) => [n, fotos.find((f) => f.naam.replace(/\.(webp|jpg)$/, '') === `${o.bestand}${a}`)]).filter(([, f]) => f);
    const p = [...new Set(v.flatMap(([, f]) => f.zicht))];
    return { o, v, rij: [`\`${o.bestand}\``, o.alt, v.map(([n, f]) => `${n} ${wh(f.maat)} (${kb(f.grootte)})`).join('<br>'), lijst(p)] };
  });
  const wees = fotos.filter((f) => !opdrachten.some((o) => f.naam.startsWith(o.bestand)));

  // Iconen in één bestand: waar komt elk icoon voor?
  const sprite = readFileSync('public/img/iconen.svg', 'utf8');
  const htmls = lopen('dist', (n) => n.endsWith('.html')).map((f) => readFileSync(f, 'utf8'));
  const scripts = [...lopen('public/js', (n) => n.endsWith('.js')), ...lopen('src', (n) => n.endsWith('.js')), 'build.js'].map((f) => readFileSync(f, 'utf8')).join('\n');
  const inVideo = readFileSync('scripts/video/uitleg-scenes.js', 'utf8');
  const iconen = [...sprite.matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]).map((id) => {
    const n = htmls.filter((s) => s.includes(`iconen.svg#${id}"`)).length;
    const alleenStijl = n === 1 && readFileSync('dist/stijl/index.html', 'utf8').includes(`iconen.svg#${id}"`);
    return { id, n, alleenStijl, js: new RegExp(`['"\`(#]${id}['"\`)]`).test(scripts), video: new RegExp(`ico\\('${id}'`).test(inVideo) };
  });
  const iconenLos = iconen.filter((i) => (!i.n || i.alleenStijl) && !i.js);

  const beeld = neem(in_('public/beeld/')), uitleg = neem(in_('public/video/uitleg/')), clips = neem([...in_('public/video/henk/'), ...in_('public/video/sanne/'), ...in_('public/video/gezichten/')]);
  const stem = neem(in_('public/stem/')), fonts = neem(in_('public/fonts/')), merk = neem(alle.filter((f) => /^public\/[^/]+$/.test(f.pad) || f.pad.startsWith('public/img/')));
  const videoBron = neem(in_('data/video/beelden/')), stemBron = neem(in_('data/video/stem/')), scherm = neem(in_('docs/screenshots/')), proef = neem(in_('docs/video-proef/')), test = neem(in_('test/'));
  const rest = alle.filter((f) => !gezien.has(f.pad));
  const opnames = JSON.parse(readFileSync('public/stem/opnames.json', 'utf8'));
  const inOpnames = new Set(Object.values(opnames.zinnen).map((u) => u.slice(6)));
  const stemLos = stem.filter((f) => !inOpnames.has(f.naam));
  const uitlegManifest = JSON.parse(readFileSync('public/video/uitleg/manifest.json', 'utf8'));
  const makers = JSON.parse(readFileSync('data/video/beelden/index.json', 'utf8'));
  const persona = JSON.parse(readFileSync('public/video/manifest.json', 'utf8'));

  const ongebruikt = alle.filter((f) => f.pad.startsWith('public/') && !f.zicht.length && !f.deel.length && !f.los.length && !f.via && !f.code.length);
  const alleenMaken = alle.filter((f) => f.pad.startsWith('public/') && !f.zicht.length && !f.deel.length && !f.los.length && !f.via && f.code.length);
  const groep = (naam, l, uitlegTekst) => [naam, String(l.length), kb(som(l)), uitlegTekst];

  const md = `# Overzicht van alle beelden, video's, geluiden en lettertypen

Dit bestand maakt \`scripts/inventaris.js\`. Pas het niet met de hand aan: bouw de site (\`npm run build:test\`) en draai het script opnieuw.
De exacte lijst met een vingerafdruk per bestand staat in [optimalisatie/nulmeting.json](optimalisatie/nulmeting.json); \`test/behoud.test.js\` bewaakt dat er niets verdwijnt.
Waarom een beeld er is, staat in [beeldstrategie.md](beeldstrategie.md).

## In het kort

${tabel(['Groep', 'Bestanden', 'Samen', 'Herkomst en licentie'], [
    groep("Foto's van mensen (`public/foto/`)", fotos, `${opdrachten.length} foto's in meerdere uitsneden, zelf gemaakt met een open AI-model (Z-Image-Turbo, Apache 2.0). Deze mensen bestaan niet. Opdracht per foto: \`data/foto-opdrachten.json\``),
    groep('Plaatjes met bedragen (`public/beeld/`)', beeld, 'Zelf getekend uit de rekenregels (`src/site/beelden.js`). Overnemen mag met link, zie colofon'),
    groep('Merk, iconen en deelplaatjes', merk, 'Zelf gemaakt'),
    groep("Uitlegvideo's (`public/video/uitleg/`)", uitleg, 'Zelf gemaakt, met gratis beelden van Pixabay en een computerstem (VoxCPM2, Apache 2.0)'),
    groep('Clips van fictieve personen (`public/video/`)', clips, 'Zelf gemaakt met open AI-modellen. Staan uit: de stem klonk als een robot ([ai-video.md](ai-video.md))'),
    groep('Ingesproken zinnen (`public/stem/`)', stem, `Computerstem \`${opnames.stem}\` (VoxCPM2, Apache 2.0)`),
    groep('Lettertypen (`public/fonts/`)', fonts, 'SIL Open Font License, tekst in dezelfde map'),
    groep('Grondstof voor video (`data/video/beelden/`)', videoBron, 'Pixabay, maker per clip in `index.json` en in het colofon'),
    groep('Grondstof voor geluid (`data/video/stem/`)', stemBron, 'Losse opnames van dezelfde computerstem, om niet alles opnieuw in te spreken'),
    groep('Schermafbeeldingen (`docs/screenshots/`)', scherm, 'Van onze eigen site, oude versies'),
    groep('Videoproef (`docs/video-proef/`)', proef, 'Vergelijking van open modellen, september 2026'),
    groep('Voor de tests (`test/fixtures/`)', test, 'Zelf gemaakt, verzonnen brieven'),
    ...(rest.length ? [groep('Overig', rest, rest.map((f) => `\`${f.pad}\``).join(', '))] : []),
    ['**Totaal**', `**${alle.length}**`, `**${kb(som(alle))}**`, ''],
  ])}
Niet in deze lijst, want ze worden bij elke publicatie gemaakt en staan niet in de repository: een deelplaatje per pagina (\`dist/og/\`, \`scripts/og-paginas.js\`),
de beelden bij berichten (\`dist/social/\`, \`social/render.js\`) en de foto-lezer van BriefBuddy (\`dist/lezer/\`, Tesseract, Apache 2.0).
Getekende figuren zonder eigen bestand staan in de code: de Radar (\`src/site/radar-pages.js\`), de illustraties bij Ouders en zorg (\`ILLU\` in \`src/site/familie-pages.js\`) en de getekende persona's (\`public/js/persona.js\`).

## Wordt nergens gebruikt (melden, niet verwijderen)

${ongebruikt.length ? tabel(['Bestand', 'Maat', 'Grootte', 'Opmerking'], ongebruikt.map((f) => [`\`${f.pad}\``, wh(f.maat), kb(f.grootte), f.docs.length ? `genoemd in ${f.docs.slice(0, 2).map((x) => `\`${x}\``).join(', ')}` : ''])) : 'Alle bestanden in `public/` worden ergens gebruikt.\n'}
${alleenMaken.length ? `Alleen nodig om andere beelden te maken, niet op de site zelf: ${alleenMaken.map((f) => `\`${f.pad}\` (${f.code.slice(0, 2).map((x) => `\`${x}\``).join(', ')})`).join('; ')}.\n` : ''}
- **Clips van ${Object.keys(persona).map((n) => n[0].toUpperCase() + n.slice(1)).join(' en ')}** (${clips.length} bestanden, ${kb(som(clips))}): ze gaan wel mee naar de site en \`public/js/persona.js\` leest de lijst, maar er speelt niets af zolang er geen goedgekeurde stem in zit.
- **Ingesproken zinnen zonder tekst die erbij hoort:** ${stemLos.length ? stemLos.map((f) => `\`${f.naam}\``).join(', ') : `geen; alle ${stem.length} geluiden horen bij een zin in \`public/stem/opnames.json\``}.
- **Iconen zonder plek:** ${iconenLos.length ? `${iconenLos.map((i) => `\`${i.id}\``).join(', ')} (alleen op de pagina \`/stijl/\` of nergens).` : 'geen.'}
- **Schermafbeeldingen in \`docs/screenshots/\`** (${scherm.length}): ${scherm.filter((f) => f.docs.length).length ? `${scherm.filter((f) => f.docs.length).length} worden in een document genoemd, de rest niet` : 'geen enkel document verwijst ernaar'}. Ze horen bij oudere versies van de site.
${wees.length ? `- **Foto's zonder opdracht in \`data/foto-opdrachten.json\`:** ${wees.map((f) => `\`${f.naam}\``).join(', ')}.\n` : ''}
## Foto's van mensen (${opdrachten.length})

"pagina", "midden" en "klein" zijn dezelfde foto voor verschillende schermen. "delen" is het plaatje voor WhatsApp, Facebook en Google. "staand" is voor berichten op Facebook en Instagram.
Bij elke foto staat in \`data/foto-opdrachten.json\` ook de doelgroep, de vraag en de knop. De alt-tekst hieronder is de tekst voor schermlezers.

${tabel(['Bestand (`public/foto/`)', 'Wat je ziet (alt-tekst)', 'Uitsneden', "Pagina's"], fotoRijen.map((r) => r.rij))}
## Plaatjes met bedragen

${tabel(['Bestand (`public/beeld/`)', 'Maat', 'Grootte', 'Waar'], beeld.map((f) => [`\`${f.naam}\``, wh(f.maat), kb(f.grootte), waar(f)]))}
## Merk, iconen en deelplaatjes

${tabel(['Bestand', 'Maat', 'Grootte', 'Waar'], merk.map((f) => [`\`${f.pad}\``, f.naam === 'iconen.svg' ? `${iconen.length} iconen` : wh(f.maat), kb(f.grootte), waar(f)]))}
Het logo in de kop is tekst: een euroteken en de naam in Fraunces (\`src/site/layout.js\`). Er is dus geen logobestand.

### Iconen in \`iconen.svg\` (${iconen.length})

Lijniconen, 24 punten groot, zelf getekend. Het getal is het aantal pagina's; "script" betekent dat code in de browser het icoon plaatst.

${iconen.map((i) => `\`${i.id}\` ${i.n}${i.js && !i.n ? ' (script)' : ''}`).join(' · ')}

## Uitlegvideo's

${tabel(['Bestand (`public/video/uitleg/`)', 'Maat', 'Duur', 'Grootte', 'Waar'], uitleg.map((f) => [`\`${f.naam}\``, wh(f.maat), f.duur ? `${Math.round(f.duur)} s` : '–', kb(f.grootte), waar(f)]))}
Titel per video: ${Object.entries(uitlegManifest).map(([id, v]) => `${id} = "${v.titel}"`).join(' · ')}.

Makers van de beelden (Pixabay, gratis licentie; ze staan ook in het [colofon](https://www.toeslagbuddy.nl/colofon/)): ${[...new Map(Object.values(makers).filter((m) => m?.fotograaf).map((m) => [m.fotograaf, m])).values()].map((m) => `[${m.fotograaf}](${m.fotograafUrl})`).join(', ')}.

## Clips van fictieve personen (staan uit)

${tabel(['Map', 'Bestanden', 'Maat', 'Samen'], ['gezichten', ...Object.keys(persona)].map((n) => { const l = clips.filter((f) => f.pad.startsWith(`public/video/${n}/`)); return [`\`public/video/${n}/\``, `${l.length}${n === 'gezichten' ? '' : `: ${l.map((f) => f.naam.replace('.mp4', '')).join(', ')}`}`, wh(l[0]?.maat), kb(som(l))]; }))}
## Ingesproken zinnen

${stem.length} geluiden (mp3, samen ${kb(som(stem))}) in \`public/stem/\`. Elke zin en zijn bestand staan in \`public/stem/opnames.json\`; de naam is een vingerafdruk van de zin. Verandert de zin, dan blijft het daar stil tot hij opnieuw is ingesproken (\`scripts/video/stem_vox.py\`).
Ze klinken bij de knop "Lees voor" van BriefBuddy, de uitleg van een brief en de introductie van Buddy (\`public/js/stem.js\`).

## Lettertypen

${tabel(['Bestand (`public/fonts/`)', 'Grootte', 'Waar'], fonts.map((f) => [`\`${f.naam}\``, kb(f.grootte), waar(f)]))}
De browser haalt een lettertype pas op als een pagina het gebruikt. Nunito staat nog in \`src/site/styles.css\` (de basis van vóór het huidige ontwerp); \`src/site/ontwerp.css\` zet Fraunces en Figtree ervoor in de plaats.

## Alleen in de repository, niet op de site

${tabel(['Map', 'Bestanden', 'Samen', 'Waarvoor'], [
    ['`data/video/beelden/`', String(videoBron.length), kb(som(videoBron)), "Korte clips die in de uitlegvideo's zitten (`scripts/video/uitleg.js`)"],
    ['`data/video/stem/`', String(stemBron.length), kb(som(stemBron)), "Opnames voor video's en ingesproken zinnen"],
    ['`docs/screenshots/`', String(scherm.length), kb(som(scherm)), 'Oude schermafbeeldingen'],
    ['`docs/video-proef/`', String(proef.length), kb(som(proef)), 'Proef met pratende gezichten'],
    ['`test/fixtures/`', String(test.length), kb(som(test)), `Voor de tests: ${test.map((f) => `\`${f.naam}\``).join(', ')}`],
  ])}`;
  writeFileSync(UIT, md);
  return { alle, ongebruikt, alleenMaken, iconenLos, stemLos, wees };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const r = maak();
  console.log(`${r.alle.length} bestanden in ${UIT}; nergens gebruikt: ${r.ongebruikt.map((f) => f.pad).join(', ') || 'geen'}; alleen bij het maken: ${r.alleenMaken.map((f) => f.pad).join(', ') || 'geen'}; iconen zonder plek: ${r.iconenLos.map((i) => i.id).join(', ') || 'geen'}`);
}
