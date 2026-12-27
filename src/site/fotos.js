// Foto's van herkenbare situaties (docs/beeldstrategie.md). Elke foto hoort bij één doelgroep,
// één vraag en één volgende stap; dat staat in data/foto-opdrachten.json. De mensen bestaan niet:
// de foto's zijn gemaakt met een open AI-model (.github/workflows/foto-maken.yml) en dat staat er
// altijd bij. Een foto komt pas op de site als hij is bekeken en gekozen (veld "gekozen").
import { existsSync, readFileSync } from 'node:fs';

const LIJST = JSON.parse(readFileSync(new URL('../../data/foto-opdrachten.json', import.meta.url), 'utf8')).opdrachten;
const er = (naam) => existsSync(new URL(`../../public/foto/${naam}`, import.meta.url));
export const FOTOS = LIJST.filter((f) => f.gekozen && er(`${f.bestand}.webp`));
export const FOTO_MAAT = [960, 640];
export const fotoVoorPagina = (slug) => FOTOS.find((f) => f.paginas.includes(slug)) || null;
export const fotoOg = (f) => `/foto/${f.bestand}-delen.jpg`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const img = (f, sizes, lui) => `<img src="/foto/${f.bestand}.webp" srcset="/foto/${f.bestand}-klein.webp 330w, /foto/${f.bestand}-midden.webp 720w, /foto/${f.bestand}.webp 960w" sizes="${sizes}" width="${FOTO_MAAT[0]}" height="${FOTO_MAAT[1]}" alt="${esc(f.alt)}"${lui ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;
export const AI_LABEL = 'Beeld gemaakt met AI';

/** De foto naast de titel van een pagina, met de vraag van de doelgroep en één knop. */
export function fotoKop(slug) {
  const f = fotoVoorPagina(slug);
  if (!f) return '';
  const knop = f.knoppen?.[slug] || f.knop;
  // Staat de rekenhulp of het invulveld op deze pagina zelf, dan is het op de telefoon een smalle kaart
  // zonder knop: het invullen gaat voor
  const rekenhulp = knop[1].startsWith('#');
  return `<figure class="foto${rekenhulp ? ' foto-breed' : ''}" data-beeld="foto-${f.id}">
<div class="foto-beeld">${img(f, rekenhulp ? '(max-width: 899px) 38vw, 480px' : '(max-width: 899px) 92vw, 480px', false)}<span class="foto-ai">${AI_LABEL}</span></div>
<figcaption><p>${f.vraag}</p>${rekenhulp ? `<span class="foto-klein-ai">${AI_LABEL}</span>` : ''}<a class="knop" href="${esc(knop[1])}" data-beeld-knop>${knop[0]}</a></figcaption>
</figure>`;
}

/** Startpagina: herken je dit? Elke foto gaat naar de pagina voor die situatie. */
export function fotoRij() {
  const l = FOTOS.filter((f) => f.start);
  if (l.length < 3) return '';
  return `<section class="wrap-breed foto-rij" aria-labelledby="foto-rij"><h2 id="foto-rij">Herken je dit?</h2><p>Kies wat op jou lijkt. Dan zie je meteen wat je kunt krijgen of moet doen.</p>
<div class="foto-kaarten">${l.map((f, i) => `<a class="foto-kaart" href="${f.start[1]}" data-beeld="foto-${f.id}" data-beeld-knop><span class="foto-beeld">${img(f, i ? '(max-width: 700px) 40vw, 290px' : '(max-width: 700px) 92vw, 600px', true)}</span><span class="foto-tekst"><strong>${f.start[0]}</strong><span>${f.start[2]}</span></span></a>`).join('\n')}</div>
<p class="subtiel">De foto’s zijn gemaakt met AI. Deze mensen bestaan niet, hun situatie wel.</p></section>`;
}

/** Gegevens voor zoekmachines, met de vermelding dat het beeld door AI is gemaakt. */
export function fotoSchema(f, url, pagina) {
  return {
    '@context': 'https://schema.org', '@type': 'WebPage', url: `${url}${pagina}`,
    primaryImageOfPage: {
      '@type': 'ImageObject', contentUrl: `${url}${fotoOg(f)}`, width: 1200, height: 675, caption: f.alt, creditText: 'ToeslagBuddy (gemaakt met AI)', digitalSourceType: 'https://cv.iptc.org/newscodes/digitalsourcetype/trainedAlgorithmicMedia',
      creator: { '@type': 'Organization', name: 'ToeslagBuddy', url }, copyrightNotice: 'ToeslagBuddy', license: `${url}/colofon/#plaatjes`, acquireLicensePage: `${url}/colofon/#plaatjes`,
    },
  };
}
