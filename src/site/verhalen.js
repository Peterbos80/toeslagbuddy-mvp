// Korte verhalen over geld: een gesprek of een dagboek, met een huishoudboekje erbij (docs/verhalen.md).
// De personen zijn fictie. Dat staat in gewone letters in de inleiding, boven het eerste verhaal, en die zin blijft staan:
// weglaten, verstoppen of onduidelijk opschrijven mag niet (artikel 6:193d BW). Links vanaf andere pagina's komen daarom
// bovenaan uit, niet midden in een verhaal. Nooit 'bekend bij de redactie' bij een verzonnen persoon.
// Toeslagbedragen komen uit de rekenmotor en gaan in januari vanzelf mee.
import { readFileSync } from 'node:fs';
import { allesCheck, kinderbijslag, euro as euroNl } from '../calc/toeslagen.js';
import { zzpCheck } from '../calc/zzp.js';
import { NIEUWSTE_JAAR as RJ } from '../calc/params-officieel.js';
import { FOTOS, PORTRETTEN, img } from './fotos.js';
import config from '../../site.config.js';

export const RUW = JSON.parse(readFileSync(new URL('../../data/verhalen.json', import.meta.url), 'utf8')).verhalen;
const OP_PAGINA = 12; // daarna gaan de oudste naar /verhalen/eerder/

const eur = (n) => euroNl(Math.round(n), 0);
function per({ zzp, vorigJaar, ...i }) {
  const jaar = vorigJaar ? RJ - 1 : RJ;
  if (zzp) {
    const z = zzpCheck({ jaar, ...i });
    return { inkomen: z.verwachtInkomen, verschil: Math.abs(z.verschilJaar), maand: z.regelingen.reduce((s, r) => s + r.verwachtJaar, 0) / 12 };
  }
  const r = allesCheck({ jaar, leeftijd: 35, ...i }), k = (id, p) => (r[id]?.recht ? r[id][p] : 0);
  const som = (p) => k('zorgtoeslag', p) + k('huurtoeslag', p) + k('kindgebondenBudget', p);
  return { maand: som('perMaand'), jaar: som('perJaar'), zorg: k('zorgtoeslag', 'perMaand'), zorgJaar: k('zorgtoeslag', 'perJaar'), huur: k('huurtoeslag', 'perMaand'), kinderbijslag: i.kinderen ? kinderbijslag({ kinderen: i.kinderen, jaar }).perMaand : 0 };
}

const SOM = /^(\w+)\.(\w+)(?:-(\w+)\.(\w+))?(?:\/(\d+))?$/;
function reken(som, uit) {
  const [, a, x, b, y, deel] = som.match(SOM) || [];
  const een = uit[a]?.[x], twee = b ? uit[b]?.[y] : 0;
  if (!Number.isFinite(een) || !Number.isFinite(twee)) throw new Error(`Verhaal: ${som} is niet uit te rekenen`);
  return Math.round(Math.abs(een - twee) / (deel || 1));
}

/** Vult {naam.maand}, {a.jaar-b.jaar/24}, {JAAR} en {VORIG} in, en telt het huishoudboekje op. */
export function maakVerhaal(v) {
  const uit = Object.fromEntries(Object.entries(v.reken || {}).map(([naam, i]) => [naam, per(i)]));
  const vul = (t) => t.replace(/\{([^}]+)\}/g, (_, s) => (s === 'JAAR' ? RJ : s === 'VORIG' ? RJ - 1 : eur(reken(s, uit))));
  const rij = ([naam, n]) => [naam, typeof n === 'number' ? n : reken(n, uit)];
  const som = (l) => l.reduce((s, [, n]) => s + n, 0);
  const in_ = v.maand.in.map(rij).filter(([, n]) => n > 0), uitgaven = v.maand.uit.map(rij);
  return { ...v, kop: vul(v.kop), onder: vul(v.onder), les: vul(v.les), gesprek: v.gesprek.map(([q, a]) => [vul(q), vul(a)]), maand: { naam: v.maand.naam, in: in_, uit: uitgaven, over: som(in_) - som(uitgaven) } };
}

/** Alle verhalen, nieuwste eerst. */
export const verhalen = () => [...RUW].reverse().sort((a, b) => b.datum.localeCompare(a.datum)).map(maakVerhaal);
const plekVan = (i) => (i < OP_PAGINA ? '/verhalen/' : '/verhalen/eerder/');

const fotoVan = (v) => PORTRETTEN.find((x) => x.id === v.foto) || FOTOS.find((x) => x.id === v.foto);
const Hoofd = (s) => s[0].toUpperCase() + s.slice(1);
const regels = (l, meest) => l.map(([naam, n]) => `<tr><th scope="row">${naam}<i style="--b:${Math.max(1, Math.round((n / meest) * 100))}%"></i></th><td>${eur(n)}</td></tr>`).join('');
const boekje = (m) => {
  const meest = Math.max(...m.in.map((r) => r[1]), ...m.uit.map((r) => r[1]));
  return `<table class="verhaal-boek"><caption>De maand van ${m.naam}</caption>
<tbody><tr class="vb-kop"><th scope="rowgroup" colspan="2">Erin</th></tr>${regels(m.in, meest)}</tbody>
<tbody><tr class="vb-kop"><th scope="rowgroup" colspan="2">Eruit</th></tr>${regels(m.uit, meest)}</tbody>
<tfoot><tr><th scope="row">Blijft over</th><td>${eur(m.over)}</td></tr></tfoot></table>`;
};

// Praat een stel, dan krijgt elke spreker een eigen regel
const alinea = (a) => a.split(/ (?=[A-Z][a-zà-ÿ]+: ‘)/).map((z) => `<p>${z.replace(/^([A-Z][a-zà-ÿ]+):(?= ‘)/, '<strong>$1:</strong>')}</p>`).join('\n');

const blok = (v) => {
  const f = fotoVan(v);
  // Het uitgelichte citaat staat op afstand van de plek waar het gezegd wordt
  const waar = v.gesprek.findIndex(([, a]) => a.includes(v.citaat)), plek = waar >= 2 ? 0 : 2;
  const praat = v.gesprek.map(([q, a], n) => `<h3>${q}</h3>\n${alinea(a)}${n === plek ? `\n<p class="verhaal-citaat" aria-hidden="true">${v.citaat}</p>` : ''}`).join('\n');
  return `<article class="verhaal" id="${v.id}" aria-labelledby="v-${v.id}">
<h2 id="v-${v.id}">${v.kop}</h2>
<p class="verhaal-wie">${v.onder}</p>
${f ? `<div class="verhaal-foto">${img(f, '(max-width: 760px) 92vw, 790px', true)}</div>\n` : ''}${v.feit ? `<p class="verhaal-feit"><strong>${v.feit.getal}</strong> ${v.feit.tekst} <a href="${v.feit.bron[1]}" rel="noopener">Bron: ${v.feit.bron[0]}</a></p>\n` : ''}${praat}
${boekje(v.maand)}
<div class="verhaal-les"><h3>${v.vraag}</h3><p>${v.les}</p><p><a class="knop-licht" href="${v.link[0]}">${v.link[1]}</a></p></div>
</article>`;
};
// Helder mag uit een verzonnen verhaal geen antwoord halen: de vraagbaak slaat .voorbeelden over
const lijst = (l) => `<section class="voorbeelden" aria-label="Verhalen">\n${l.map(blok).join('\n')}\n</section>`;
const kaart = (v, i) => `<li><a href="#${v.id}">${fotoVan(v) ? img(fotoVan(v), i < 2 ? '(max-width: 760px) 92vw, 390px' : '(max-width: 760px) 46vw, 250px', i > 0) : ''}<small>${Hoofd(v.onderwerp)}</small><strong>${v.kop}</strong></a></li>`;
// Voor zoekmachines: elk verhaal met onderwerp, foto en datum, als kort verhaal (fictie) en niet als nieuws of interview
const schemas = (l) => [{ '@context': 'https://schema.org', '@type': 'ItemList', name: 'Verhalen over geld', itemListElement: l.map((v, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'ShortStory', name: v.kop.replace(/[‘’]/g, ''), description: v.onder, about: v.onderwerp, genre: 'fictie', inLanguage: 'nl-NL', datePublished: v.datum, url: `${config.url}${plekVan(i)}#${v.id}`, ...(fotoVan(v) ? { image: `${config.url}/foto/${fotoVan(v).bestand}.webp` } : {}), author: { '@type': 'Person', name: config.bedrijf.naam, url: `${config.url}/over/` } } })) }];

/** Op de pagina waar het verhaal over gaat: één regel die ernaartoe wijst. */
export const naarVerhaal = (slug) => {
  const l = verhalen(), i = l.findIndex((x) => x.link[0] === slug), v = l[i];
  return v ? `<p class="naar-verhaal">Liever een verhaal? <a href="${plekVan(i)}">${v.kop}</a></p>` : '';
};

const voorkant = {
  slug: '/verhalen/',
  kort: 'Verhalen over geld',
  schemas: schemas(verhalen().slice(0, OP_PAGINA)),
  title: 'Verhalen over toeslag, schulden en rondkomen',
  description: 'Toeslag terugbetalen, scheiden, schulden of rondkomen met AOW: gesprekken met een huishoudboekje erbij. De personen zijn fictie, de toeslagen kloppen.',
  h1: 'Verhalen over geld',
  intro: 'Wat komt erin, wat gaat eruit, en waar ging het mis? De personen zijn fictie, de situaties komen echt voor. Elke week twee nieuwe.',
  body: () => {
    const l = verhalen().slice(0, OP_PAGINA), ouder = verhalen().length > OP_PAGINA;
    return `<nav class="verhaal-keuze voorbeelden" aria-label="Kies een verhaal"><ul>${l.map(kaart).join('')}</ul></nav>
${lijst(l)}
${ouder ? '<p><a href="/verhalen/eerder/">Lees ook de eerdere verhalen</a></p>\n' : ''}<h2 id="jouw-verhaal">Heb jij zelf iets meegemaakt?</h2>
<p>Een echt verhaal helpt anderen het meest. Wil je het vertellen? <a href="/contact/">Stuur ons een bericht</a>. Wij schrijven het op en jij leest het eerst. Het komt alleen op de site als jij ja zegt, en je naam hoeft er niet bij. Stuur nooit je BSN of foto’s van brieven mee.</p>
<h2>Zo zijn deze verhalen gemaakt</h2>
<p>We schreven ze met hulp van AI, op basis van situaties die vaak misgaan. De personen, de gesprekken en hun inkomsten en uitgaven zijn verzonnen. Ook de foto’s zijn met AI gemaakt. De toeslagbedragen rekenden we uit met onze eigen rekenhulpen, met de regels van ${RJ}. Bij elk verhaal staat een link naar de pagina met de officiële bron.</p>`;
  },
};

const eerder = {
  slug: '/verhalen/eerder/',
  kort: 'Eerdere verhalen',
  kruimel: [['/', 'Home'], ['/verhalen/', 'Verhalen over geld'], ['/verhalen/eerder/', 'Eerdere verhalen']],
  title: 'Eerdere verhalen over geld en toeslag',
  description: 'Alle eerdere gesprekken en dagboeken over toeslag, rekeningen en besparen. De personen zijn fictie, de regels en toeslagbedragen kloppen.',
  h1: 'Eerdere verhalen over geld',
  intro: 'De verhalen van de afgelopen tijd. De personen zijn fictie, de situaties komen echt voor.',
  body: () => `${lijst(verhalen().slice(OP_PAGINA))}
<p><a href="/verhalen/">Terug naar de nieuwste verhalen</a></p>`,
};
export const verhalenPaginas = RUW.length > OP_PAGINA ? [voorkant, eerder] : [voorkant];
