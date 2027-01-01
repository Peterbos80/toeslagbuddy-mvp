// Foto's van herkenbare situaties (docs/beeldstrategie.md). Elke foto hoort bij één doelgroep,
// één vraag en één volgende stap; dat staat in data/foto-opdrachten.json. De mensen bestaan niet:
// de foto's zijn gemaakt met een open AI-model (.github/workflows/foto-maken.yml) en dat staat in
// de voorwaarden (/disclaimer/#fotos), het colofon en de gegevens voor zoekmachines, op verzoek van de
// eigenaar niet bij de foto zelf (27-12-2026). Een foto komt pas op de site als hij is bekeken en gekozen (veld "gekozen").
import { existsSync, readFileSync } from 'node:fs';
import { overstapMoment } from './overstap.js';

const LIJST = JSON.parse(readFileSync(new URL('../../data/foto-opdrachten.json', import.meta.url), 'utf8')).opdrachten;
const er = (naam) => existsSync(new URL(`../../public/foto/${naam}`, import.meta.url));
export const FOTOS = LIJST.filter((f) => f.gekozen && er(`${f.bestand}.webp`));
// Portretten bij de verhalen (docs/verhalen.md): dezelfde maten en dezelfde regels
export const PORTRETTEN = JSON.parse(readFileSync(new URL('../../data/portretten.json', import.meta.url), 'utf8')).opdrachten.filter((f) => f.gekozen && er(`${f.bestand}.webp`));
export const FOTO_MAAT = [960, 640];
export const fotoVoorPagina = (slug) => FOTOS.find((f) => f.paginas.includes(slug)) || null;
export const fotoOg = (f) => `/foto/${f.bestand}-delen.jpg`;

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const img = (f, sizes, lui) => `<img src="/foto/${f.bestand}.webp" srcset="/foto/${f.bestand}-klein.webp 330w, /foto/${f.bestand}-midden.webp 720w, /foto/${f.bestand}.webp 960w" sizes="${sizes}" width="${FOTO_MAAT[0]}" height="${FOTO_MAAT[1]}" alt="${esc(f.alt)}"${lui ? ' loading="lazy"' : ' fetchpriority="high"'} decoding="async">`;

/** De foto naast de titel van een pagina, met de vraag van de doelgroep en één knop. */
export function fotoKop(slug) {
  const f = fotoVoorPagina(slug);
  if (!f) return '';
  const knop = f.knoppen?.[slug] || f.knop;
  // Staat de rekenhulp of het invulveld op deze pagina zelf, dan is het op de telefoon een smalle kaart
  // zonder knop: het invullen gaat voor
  const rekenhulp = knop[1].startsWith('#');
  // Buiten de overstaptijd is 'overstappen of blijven?' geen vraag van nu
  const vraag = slug === '/zorgverzekering-overstappen/' && overstapMoment().fase !== 'open' ? 'Loont een hoger eigen risico voor jou? Reken het alvast uit.' : f.vraag;
  return `<figure class="foto${rekenhulp ? ' foto-breed' : ''}" data-beeld="foto-${f.id}">
<div class="foto-beeld">${img(f, rekenhulp ? '(max-width: 899px) 38vw, 480px' : '(max-width: 899px) 92vw, 480px', false)}</div>
<figcaption><p>${vraag}</p><a class="knop" href="${esc(knop[1])}" data-beeld-knop>${knop[0]}</a></figcaption>
</figure>`;
}

/** Startpagina: herken je dit? Elke foto gaat naar de pagina voor die situatie. */
export function fotoRij(snel = '') {
  const l = FOTOS.filter((f) => f.start);
  if (l.length < 3) return '';
  // Staande uitsnede: "midden" zegt waar de mensen op de foto staan
  const plek = (f) => (f.start[3] !== undefined ? f.start[3] : f.midden ? f.midden[0] : 0.5) * 100;
  return `<section class="foto-rij" aria-labelledby="foto-rij"><h2 id="foto-rij">Herken je dit?</h2><p>Kies wat op jou lijkt. Dan zie je meteen wat je kunt krijgen of moet doen.</p>
<div class="foto-kaarten">${l.map((f) => `<a class="foto-kaart" href="${f.start[1]}" data-beeld="foto-${f.id}" data-beeld-knop><span class="foto-beeld" style="--plek:${Math.round(plek(f))}%">${img(f, '460px', true)}</span><span class="foto-tekst"><strong>${f.start[0]}</strong><span>${f.start[2]}</span></span></a>`).join('\n')}</div>${snel}</section>`;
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
