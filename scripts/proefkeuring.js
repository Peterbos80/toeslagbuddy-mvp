// Proefkeuring: bekijkt de gebouwde site zoals een beoordelaar van Google AdSense dat doet.
// Zonder JavaScript, vanaf de startpagina, link voor link. Google zegt niet hoe zwaar elk punt
// telt; dit is onze eigen, strenge lat en dus geen voorspelling.
//   node scripts/proefkeuring.js [map]      standaard dist
// Stopt met een foutcode als een onderdeel niet slaagt.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { eigenTekst, heeftAdvertentie, zinnen, MIN_ADVERTENTIE } from '../src/site/eigen-tekst.js';

export function leesSite(map) {
  const uit = {};
  const loop = (d) => {
    for (const f of readdirSync(d, { withFileTypes: true })) {
      if (f.isDirectory()) loop(join(d, f.name));
      else if (f.name === 'index.html') uit[`/${relative(map, d).replace(/\\/g, '/')}/`.replace('//', '/')] = readFileSync(join(d, f.name), 'utf8');
    }
  };
  loop(map);
  return uit;
}

const kaal = (h) => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
const pct = (a, b) => Math.round((a / Math.max(1, b)) * 100);

/** [{ punt, goed, uitleg, lijst }] */
export function keur(map) {
  const alle = leesSite(map), lees = (f) => (existsSync(join(map, f)) ? readFileSync(join(map, f), 'utf8') : '');
  const doorverwijzing = (h) => /http-equiv="refresh"/.test(h);
  const open = Object.fromEntries(Object.entries(alle).filter(([, h]) => !/name="robots" content="noindex/.test(h) && !doorverwijzing(h)));
  const maat = eigenTekst(open), namen = Object.keys(open), uit = [];
  const punt = (naam, goed, uitleg, lijst = []) => uit.push({ punt: naam, goed: !!goed, uitleg, lijst: lijst.slice(0, 12) });

  // 1. Waarde: genoeg eigen tekst, en geen rij pagina's die vrijwel hetzelfde zijn
  const advertenties = Object.keys(alle).filter((s) => heeftAdvertentie(alle[s]));
  const mager = advertenties.filter((s) => !maat[s] || maat[s].eigen < MIN_ADVERTENTIE);
  punt('Advertenties alleen bij genoeg eigen tekst', advertenties.length && !mager.length, `${advertenties.length} pagina's met advertentiecode, ${mager.length} te mager`, mager);
  const dun = namen.filter((s) => maat[s].eigen < 150);
  punt('Weinig dunne pagina’s', pct(dun.length, namen.length) <= 5, `${dun.length} van ${namen.length} pagina's met minder dan 150 eigen woorden`, dun);
  const sets = namen.map((s) => [s, new Set(zinnen(open[s]))]);
  const dubbel = [];
  for (let i = 0; i < sets.length; i++) for (let j = i + 1; j < sets.length; j++) {
    const [a, A] = sets[i], [b, B] = sets[j], klein = Math.min(A.size, B.size);
    if (klein < 8) continue;
    let n = 0;
    for (const z of A) if (B.has(z)) n++;
    if (n / klein > 0.75) dubbel.push(`${a} ≈ ${b}`);
  }
  punt('Geen pagina’s die vrijwel gelijk zijn', !dubbel.length, `${dubbel.length} paren met meer dan 75% dezelfde zinnen`, dubbel);
  const som = namen.reduce((s, x) => s + maat[x].eigen, 0);
  punt('De site heeft samen genoeg inhoud', som > 40000 && namen.filter((s) => maat[s].eigen >= 400).length >= 40, `${som} eigen woorden, ${namen.filter((s) => maat[s].eigen >= 400).length} pagina's met 400 of meer`);
  const bouw = namen.filter((s) => /lorem ipsum|binnenkort beschikbaar|under construction|in aanbouw|coming soon|\bTODO\b|\bundefined\b|\bNaN\b/i.test(kaal(open[s].match(/<main[\s\S]*<\/main>/)?.[0].replace(/<script[\s\S]*?<\/script>/g, '') || '')));
  punt('Niets in aanbouw', !bouw.length, `${bouw.length} pagina's met een tekst als ‘binnenkort’`, bouw);

  // 2. Wie zit erachter, en is het te controleren?
  const nodig = ['/over/', '/contact/', '/privacy/', '/bronnen/', '/disclaimer/'].filter((s) => !open[s]);
  punt('Over, contact, privacy en bronnen bestaan', !nodig.length, nodig.length ? `ontbreekt: ${nodig.join(', ')}` : 'alle vijf aanwezig');
  const naamloos = advertenties.filter((s) => !/class="redactie"/.test(alle[s]));
  punt('Bij elke pagina staat wie hem maakt', !naamloos.length, `${naamloos.length} zonder maker`, naamloos);
  punt('Privacyverklaring noemt advertenties van Google', /Google/.test(open['/privacy/'] || '') && /advertentie/i.test(open['/privacy/'] || ''), 'verplicht voor AdSense');

  // 3. Is de site af en goed te gebruiken?
  const links = (h) => [...h.matchAll(/<a\b[^>]*\shref="([^"#?]*)[^"]*"/g)].map((m) => m[1].replace(/^https:\/\/www\.toeslagbuddy\.nl/, '')).filter((u) => u.startsWith('/'));
  const diepte = { '/': 0 }, rij = ['/'], stuk = new Set();
  while (rij.length) {
    const s = rij.shift();
    for (const u of links(alle[s] || '')) {
      const doel = u.endsWith('/') ? u : /\.\w+$/.test(u) ? null : `${u}/`;
      if (!doel) { if (!existsSync(join(map, u))) stuk.add(`${s} → ${u}`); continue; }
      if (!alle[doel]) { stuk.add(`${s} → ${u}`); continue; }
      if (diepte[doel] === undefined) { diepte[doel] = diepte[s] + 1; rij.push(doel); }
    }
  }
  punt('Geen kapotte links', !stuk.size, `${stuk.size} kapotte interne links`, [...stuk]);
  const los = namen.filter((s) => diepte[s] === undefined), diep = namen.filter((s) => diepte[s] > 3);
  punt('Alles te vinden vanaf de startpagina', !los.length && !diep.length, `${los.length} niet te bereiken, ${diep.length} verder dan drie klikken`, [...los, ...diep]);
  const koppen = (re) => { const t = new Map(); for (const s of namen) { const v = open[s].match(re)?.[1]?.trim() || ''; t.set(v, [...(t.get(v) || []), s]); } return [...t].filter(([v, l]) => !v || l.length > 1).flatMap(([, l]) => l); };
  const titels = koppen(/<title>([^<]*)/), beschrijving = koppen(/<meta name="description" content="([^"]*)/);
  punt('Elke pagina heeft een eigen titel en omschrijving', !titels.length && !beschrijving.length, `${titels.length} dubbele titels, ${beschrijving.length} dubbele omschrijvingen`, [...titels, ...beschrijving]);
  const h1 = namen.filter((s) => (open[s].match(/<h1[\s>]/g) || []).length !== 1);
  punt('Eén duidelijke kop per pagina', !h1.length, `${h1.length} pagina's met geen of meer dan één hoofdkop`, h1);
  const klein = namen.filter((s) => !/name="viewport"/.test(open[s]));
  punt('Geschikt voor de telefoon', !klein.length, `${klein.length} zonder viewport`, klein);

  // 4. Kan Google erbij?
  const robots = lees('robots.txt');
  const dicht = /User-agent: (?:Mediapartners-Google|AdsBot-Google|\*)\nDisallow: \/\s*(?:\n|$)/i.test(robots);
  punt('De AdSense-robot mag de site lezen', robots && !dicht, dicht ? 'robots.txt houdt hem tegen' : 'robots.txt staat open');
  const kaart = lees('sitemap.xml'), mist = namen.filter((s) => !kaart.includes(`<loc>https://www.toeslagbuddy.nl${s}</loc>`));
  punt('Sitemap klopt', kaart && mist.length <= 3, `${mist.length} pagina's staan er niet in`, mist);
  punt('ads.txt klopt', /^google\.com, pub-\d{16}, DIRECT, f08c47fec0942fa0$/m.test(lees('ads.txt')), 'uitgevers-ID en Google-code');
  punt('Verificatiecode op de startpagina', heeftAdvertentie(alle['/'] || '') && /name="google-adsense-account"/.test(alle['/'] || ''), 'nodig om de site te beoordelen');
  return uit;
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) {
  const uit = keur(process.argv[2] || 'dist');
  for (const u of uit) { console.log(`${u.goed ? '✓' : '✗'} ${u.punt}: ${u.uitleg}`); if (!u.goed) for (const l of u.lijst) console.log(`    ${l}`); }
  const fout = uit.filter((u) => !u.goed).length;
  console.log(`\n${fout ? `NOG NIET AANVRAGEN: ${fout} van ${uit.length} punten zijn niet in orde` : `Alle ${uit.length} punten in orde`}`);
  process.exitCode = fout ? 1 : 0;
}
