// Alle pagina's van de site. Elke pagina richt zich op één zoekvraag.
import { overstapMoment, BRON_OVERSTAP } from './overstap.js';
import { briefBuddyBlok } from './briefbuddy-blok.js';
import { beoordelingenPagina } from './beoordelingen.js';
import {
  JAAR,
  ZORGTOESLAG as Z,
  HUURTOESLAG as H,
  KINDGEBONDEN_BUDGET as K,
  KINDEROPVANGTOESLAG as O,
  KINDERBIJSLAG as B,
} from '../calc/params.js';
import { euro } from '../calc/toeslagen.js';
import { aanvraagTot, AANVRAGEN_BRON } from '../calc/jaarstrook.js';
import { momentPaginas } from './moment-pages.js';
import {
  zorgtoeslagTabel,
  huurtoeslagTabel,
  huurtoeslagGrensTabel,
  kgbTabel,
  kgbGrensTabel,
  tabel,
  maxInkomen, maxInkomenZorg,
} from './tabellen.js';
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, kotPercentage } from '../calc/toeslagen.js';
import { stappenPaginas } from './stappen.js';
import { ZORGTOESLAG_2027_ALLEEN, ZORGTOESLAG_2027_PARTNER, HUURTOESLAG_2027, BRON_ZORGTOESLAG_2027, BRON_HUURTOESLAG_2027, zorgtoeslag2027 } from '../calc/officieel-2027.js';
import { NIEUWSTE_JAAR, huurtoeslagParams, kinderopvangParams, zorgtoeslagParams, kgbVermogen, kgbParams, KGB_JAAR as KJ } from '../calc/params-officieel.js';
// Huurtoeslag: rekenen met het nieuwste jaar waarvan alle bedragen officieel zijn
const HJ = NIEUWSTE_JAAR;
// Kinderbijslag: het nieuwste jaar waarvan de bedragen in de Staatscourant staan
const KBJ = B.jaren[HJ] ? HJ : JAAR;
const KBN = B.jaren[KBJ] || B.perKwartaal;
const HN = huurtoeslagParams(HJ) || H;
// Kinderopvangtoeslag: idem, met de volledige officiële tabel van dat jaar
const ON = kinderopvangParams(HJ) || O;
// Vermogensgrenzen van het nieuwste jaar
const ZV = zorgtoeslagParams(HJ) || Z;
// Wetsvoorstel 37 102 (17 december 2026): de grens voor zorgtoeslag vanaf 1 januari 2028, nog te indexeren. Nog geen wet
const PLAN_2028 = { alleen: 59357, partner: 118714 };
const KV = kgbVermogen(HJ) ? { vermogensgrensAlleen: kgbVermogen(HJ).alleen, vermogensgrensPartner: kgbVermogen(HJ).partner } : K;
// Kindgebonden budget: het nieuwste jaar waarvan alle bedragen in de Staatscourant staan
const KN = kgbParams(KJ) || K;
const KOT_LAAGST = [ON.tabel.at(-1)[1], ON.tabel.at(-1)[2]];
import { GRATIS_TEKST, PRIJS } from '../../agents/prijzen.js';
import { ZORGTOESLAG_2027 as Z27, HUURTOESLAG_2027 as H27, KINDEROPVANGTOESLAG_2027 as K27, KINDGEBONDEN_BUDGET_2027 as KG27, GECONTROLEERD_2027 } from '../calc/params-2027.js';
const datumNL = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' });
const eur2 = (n) => euro(n, 2);
import { hulpPaginas } from './hulpmiddelen.js';
import { briefSoorten } from './brief-soorten.js';
import { organisatiePaginas } from './organisaties.js';
import { kansenPaginas, speeltNuHome, themaKaart } from './kansen-pages.js';
import { missieHome } from './thuis.js';
import { afbouwTabel, voorAlleenstaandeOuders, voorInkomen, voorKinderbijslag, voorLaagInkomen, voorOuderen, voorStudenten, voorVermogen, voorZzp } from './rekenvoorbeelden.js';
import { radarPaginas } from './radar-pages.js';
import { belastingPaginas } from './belasting-pages.js';
import { gemeentePaginas } from './gemeente-pages.js';
import { persPagina } from './pers.js';
import { verhalenPaginas } from './verhalen.js';
import { gemeenteHulpPaginas } from './hulp-pages.js';
import { onbenutPaginas } from './onbenut-pages.js';
import { themaVan } from '../calc/nieuwsthemas.js';
import { partnerBlok, vergelijkerBlok, formulier } from './layout.js';
import { privacyBody, juridischePaginas } from './juridisch.js';
import { regelingen, DOELGROEPEN, GECONTROLEERD as REG_GECONTROLEERD } from './regelingen.js';
import { zorgSchuif, huurSchuif, kgbSchuif, opvangSchuif, inklap, grensBalken } from './inkomensschuif.js';
import { readFileSync, existsSync } from 'node:fs';

// Officiële zorgtoeslagtabel 2027 (Belastingdienst), per € 1.000 inkomen
const zorg2027Tabel = () => {
  const rijen = [];
  for (let ink = 31000; ink <= 54000; ink += 1000) {
    const a = zorgtoeslag2027(ink);
    const p = zorgtoeslag2027(ink, true);
    rijen.push([`tot ${euro(ink)}`, a ? euro(a) : '–', p ? euro(p) : '–']);
  }
  return `<div class="tabel-scroll"><table><caption>Zorgtoeslag 2027 per maand, officiële tabel van de Belastingdienst</caption><thead><tr><th scope="col">Toetsingsinkomen</th><th scope="col">Alleenstaand</th><th scope="col">Met toeslagpartner</th></tr></thead><tbody>
<tr><th scope="row">tot ${euro(30500)}</th><td>${euro(ZORGTOESLAG_2027_ALLEEN[0][1])}</td><td>${euro(ZORGTOESLAG_2027_PARTNER[0][1])}</td></tr>
${rijen.map(([a, b, c]) => `<tr><th scope="row">${a}</th><td>${b}</td><td>${c}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="bron">Bron: <a href="${BRON_ZORGTOESLAG_2027}" rel="noopener">Belastingdienst, hoeveel zorgtoeslag</a> (gecontroleerd op ${datumNL(GECONTROLEERD_2027)}). De bedragen zijn afgerond. Boven ${euro(maxInkomenZorg(2027, false))} (alleen) of ${euro(maxInkomenZorg(2027, true))} (samen) krijg je geen zorgtoeslag.</p>`;
};

const NIEUWS_BESTAND = new URL('../../data/nieuws.json', import.meta.url);
export const nieuws = existsSync(NIEUWS_BESTAND) ? JSON.parse(readFileSync(NIEUWS_BESTAND, 'utf8')) : { bijgewerkt: null, items: [] };
const datumNl = (iso) => (iso ? new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
const escN = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// Onder elk bericht: geldt dit voor mij? Alleen als er een gecontroleerd antwoord is
const impactLink = (i) => { const t = themaVan(i); return t?.check ? `<p class="nieuws-impact"><a class="knop-licht" href="${t.check[0]}">${t.check[1]}</a></p>` : ''; };
const nieuwsLijst = (items) =>
  `<ul class="nieuws-lijst">${items
    .map((i) => `<li><a href="${escN(i.link)}" rel="noopener" target="_blank">${escN(i.titel)}</a><span class="meta">${escN(i.bron)}${i.datum ? ' · ' + datumNl(i.datum) : ''}</span>${i.samenvatting ? `<p>${escN(i.samenvatting)}</p>` : ''}${impactLink(i)}</li>`)
    .join('')}</ul>`;
// Startpagina: alleen de koppen van de laatste vier maanden (ouder is geen nieuws); de uitleg en de knop erbij staan op /nieuws/
const vers = (i) => i.datum && Date.now() - new Date(i.datum) < 120 * 864e5;
const nieuwsKort = (alle, items = alle.filter(vers).slice(0, 3)) => (items.length ? `<h3 class="nieuws-kop">Laatste nieuws</h3><ul class="nieuws-kort">${items.map((i) => `<li><a href="${escN(i.link)}" rel="noopener" target="_blank">${escN(i.titel)}</a><span class="meta">${escN(i.bron)}${i.datum ? `, ${datumNl(i.datum)}` : ''}</span></li>`).join('')}</ul>` : '');
import { ZZP, ZELFSTANDIGENAFTREK } from '../calc/params.js';

/** In december bovenaan: de laatste weken om toeslag over vorig jaar aan te vragen. Verdwijnt vanzelf op 1 januari. */
// "Toeslag over vorig jaar nog aanvragen?": de eerste helft van het jaar zoeken mensen ook nog op het jaar
// dat net is afgesloten. Dan staat er eerlijk dat het voorbij is, en wie nog wel tijd heeft.
export const netVoorbij = (nu = new Date()) => {
  const j = nu.getFullYear() - 2;
  return nu.getMonth() < 6 ? [[`Kan ik toeslag over ${j} nog aanvragen?`, `Meestal niet meer: dat kon tot en met ${aanvraagTot(j)}. Alleen als jij, je toeslagpartner of (bij huurtoeslag) een medebewoner uitstel heeft voor de belastingaangifte over ${j}, kan het nog tot de datum waarop dat uitstel afloopt. Bel dan de BelastingTelefoon: 0800 0543. Over ${j + 1} kan iedereen het nog wel aanvragen, tot en met ${aanvraagTot(j + 1)}.`]] : [];
};
export const laatsteKans = (nu = new Date()) => (nu.getMonth() === 11 ? `<div class="let-op" data-tot="${nu.getFullYear()}-12-31"><p><strong>Nog tot en met 31 december: toeslag over ${nu.getFullYear() - 1}.</strong> Vroeg je toen geen zorgtoeslag, huurtoeslag of kindgebonden budget aan, maar had je er wel recht op? Dan kun je het nu nog aanvragen, voor het hele jaar.</p>
<p class="mb-knoppen"><a class="knop" href="https://www.toeslagen.nl" rel="noopener">Naar Mijn toeslagen</a> <a href="#terug">Zo werkt het</a></p></div>
` : '');

const e2 = (n) => euro(n, 2);
const pct = (n) => `${(n * 100).toLocaleString('nl-NL', { maximumFractionDigits: 3 })}%`;
const VOLGEND = JAAR + 1;
const MOMENT = overstapMoment();
const pctKot = (p) => `${(p * 100).toLocaleString('nl-NL', { maximumFractionDigits: 1 })}%`;

const kaartenAlle = `<div class="kaarten">
<a href="/zorgtoeslag-berekenen/"><strong>Zorgtoeslag</strong><span>Tot ${euro(Math.floor(zorgtoeslag({ inkomen: 0, jaar: NIEUWSTE_JAAR }).perJaar / 12))} per maand voor je zorgverzekering</span></a>
<a href="/huurtoeslag-berekenen/"><strong>Huurtoeslag</strong><span>Ook als je huur hoger is dan ${e2(huurtoeslagParams(NIEUWSTE_JAAR).maximaleHuurgrens)}</span></a>
<a href="/kindgebonden-budget-berekenen/"><strong>Kindgebonden budget</strong><span>Tot ${euro(KN.bedragPerKind)} per kind per jaar</span></a>
<a href="/kinderopvangtoeslag-berekenen/"><strong>Kinderopvangtoeslag</strong><span>Tot 96% van de opvangkosten vergoed</span></a>
<a href="/kinderbijslag-berekenen/"><strong>Kinderbijslag</strong><span>Voor elk kind, zonder inkomenstoets</span></a>
<a href="/regelingen-laag-inkomen/"><strong>Gemeente, UWV en SVB</strong><span>Kwijtschelding, bijzondere bijstand en meer</span></a>
</div>`;

// Het Pro-hulpmiddel: volledig (in de afgeschermde omgeving) of als demo

const alleCheckLink = `<p class="let-op"><strong>Laat geen geld liggen:</strong> de <a href="/toeslagenradar/">ToeslagenRadar</a> zoekt in zes korte stappen alles op wat bij je past, ook energiehulp en regelingen van je gemeente.</p>`;

export const pages = [
  // ───────────────────────────── HOME ─────────────────────────────
  {
    slug: '/',
    title: `Toeslagen berekenen ${NIEUWSTE_JAAR} én regelen | ToeslagBuddy`,
    description: `Bereken gratis al je toeslagen voor ${NIEUWSTE_JAAR} en regel het meteen: aanvragen, je brief laten uitleggen, bezwaar maken of in delen terugbetalen. Zonder DigiD.`,
    h1: 'Laat geen geld liggen',
    css: ['thuis', 'samen'],
    intro: `Ontdek welke toeslagen en regelingen in ${NIEUWSTE_JAAR} bij jouw situatie passen.`,
    calc: 'alles',
    anker: 'check',
    script: ['snelcheck.js', 'helder-laden.js'],
    zonderZij: true, // op de startpagina staat alles al onder elkaar; geen tweede kolom ernaast
    body: ({ themas }) => `
<section class="helder-blok" aria-labelledby="helder-kop">
<div class="hg-kop-rij"><img src="/img/helder.svg" alt="" width="64" height="64" loading="lazy"><div><h2 id="helder-kop">Liever samen uitzoeken? Vraag het Helder</h2>
<p>Helder is onze chatassistent. Kies waar je hulp bij wilt, dan vraagt hij één voor één wat hij nodig heeft en krijg je meteen antwoord.</p></div></div>
<div class="helder" id="helder-home" data-vraagbaak data-compact></div>
<noscript><p>Helder werkt met JavaScript. Gebruik anders de <a href="#check">check</a> hierboven.</p></noscript>
</section>
${speeltNuHome(themas, nieuwsKort(nieuws.items))}
<section class="alle" aria-labelledby="alle-kop">
<h2 id="alle-kop">Alle toeslagen en regelingen op een rij</h2>
${kaartenAlle}
</section>
${missieHome()}
<section class="klopt" aria-labelledby="klopt-kop">
<h2 id="klopt-kop">Zo weet je dat het klopt</h2>
<ul class="klopt-lijst">
<li><strong>Officiële bedragen</strong> Elke 6 uur automatisch gecontroleerd bij Dienst Toeslagen, de Rijksoverheid en het Ministerie van VRO (laatst op ${datumNL(GECONTROLEERD_2027)}). <a href="/bronnen/">Bekijk onze bronnen</a>.</li>
<li><strong>Privé</strong> De berekening gebeurt op je eigen telefoon of computer. We slaan je antwoorden niet op en je hebt geen account nodig.</li>
<li><strong>Gratis, zonder kleine lettertjes</strong> We leggen uit <a href="/over/">hoe we ons geld verdienen</a>.</li>
</ul>
<details class="veranderd"><summary>Wat is er in ${JAAR} veranderd, en wat in ${VOLGEND}?</summary><div>
<ul>
<li><strong>Huurtoeslag is eenvoudiger en voor meer mensen.</strong> Je huur mag hoger zijn dan ${e2(H.maximaleHuurgrens)}: er wordt dan tot die grens gerekend. Servicekosten tellen niet meer mee. Jongeren krijgen vanaf 21 jaar (was 23) de volledige huurtoeslag.</li>
<li><strong>Zorgtoeslag:</strong> maximaal ${euro(Math.floor(zorgtoeslag({ inkomen: 0 }).perJaar / 12))} per maand voor alleenstaanden en ${euro(Math.floor(zorgtoeslag({ inkomen: 0, partner: true }).perJaar / 12))} met toeslagpartner. De inkomensgrens is ${euro(Z.maxInkomenAlleen)} (alleen) en ${euro(Z.maxInkomenPartner)} (samen).</li>
<li><strong>Kinderopvangtoeslag:</strong> tot een gezamenlijk inkomen van ${euro(O.inkomenMaximaalPercentage)} krijg je 96% van de maximale uurprijs vergoed.</li>
</ul>
<p>Bekijk ook <a href="/toeslagen-2027/">wat er verandert in ${VOLGEND}</a>.</p>
</div></details>
</section>`,
    faq: [
      ['Hoeveel toeslag krijg ik?', 'Dat hangt af van je inkomen, je spaargeld, je huur en je gezin. Doe de check bovenaan deze pagina. Dan zie je in 2 minuten wat je ongeveer krijgt.'],
      ['Is deze berekening officieel?', 'Nee. ToeslagBuddy is een onafhankelijke rekenhulp. De berekening is gebaseerd op de officiële rekenregels, maar alleen Dienst Toeslagen stelt vast hoeveel je echt krijgt. Vraag je toeslag altijd aan via toeslagen.nl.'],
      ['Moet ik inloggen met DigiD?', 'Niet voor deze berekening. Voor het aanvragen van een toeslag bij Dienst Toeslagen heb je wel DigiD nodig.'],
      ['Wat gebeurt er met mijn gegevens?', 'Niets. De berekening draait volledig in je browser. Je antwoorden worden niet naar ons of iemand anders verstuurd.'],
      [`Tot wanneer kan ik toeslag aanvragen over ${JAAR}?`, `Zorgtoeslag, huurtoeslag en kindgebonden budget over ${JAAR} kun je aanvragen tot en met ${aanvraagTot(JAAR)}. Kinderopvangtoeslag moet je binnen 3 maanden na de eerste opvangdag aanvragen.`],
    ],
  },

  // ───────────────────────────── ZORGTOESLAG ─────────────────────────────
  {
    slug: '/zorgtoeslag-berekenen/',
    kort: 'Zorgtoeslag berekenen',
    title: `Zorgtoeslag berekenen ${JAAR + 1} – rekenhulp en officiële tabel`,
    description: `Bereken je zorgtoeslag ${JAAR + 1} in 1 minuut met de officiële bedragen. Maximaal ${euro(ZORGTOESLAG_2027_ALLEEN[0][1])} per maand alleen of ${euro(ZORGTOESLAG_2027_PARTNER[0][1])} samen. Ook over ${JAAR}.`,
    h1: `Zorgtoeslag berekenen ${JAAR + 1}`,
    intro: `Zorgtoeslag is een bijdrage in de kosten van je zorgverzekering. Vul je inkomen in en zie direct hoeveel je per maand krijgt. Je rekent met de officiële bedragen van ${JAAR + 1}; kies ${JAAR} als je een eerder jaar wilt nakijken.`,
    calc: 'zorgtoeslag',
    partner: 'zorgverzekering',
    body: () => `
<h2>Zorgtoeslag ${JAAR + 1} in het kort</h2>
<div class="tabel-scroll"><table><thead><tr><td></td><th scope="col">Alleenstaand</th><th scope="col">Met toeslagpartner</th></tr></thead><tbody>
<tr><th scope="row">Maximale zorgtoeslag per maand</th><td>${euro(ZORGTOESLAG_2027_ALLEEN[0][1])}</td><td>${euro(ZORGTOESLAG_2027_PARTNER[0][1])}</td></tr>
<tr><th scope="row">Maximaal inkomen</th><td>${euro(maxInkomenZorg(JAAR + 1, false))}</td><td>${euro(maxInkomenZorg(JAAR + 1, true))}</td></tr>
<tr><th scope="row">Maximaal vermogen</th><td>${euro(Z27.vermogensgrensAlleen)}</td><td>${euro(Z27.vermogensgrensPartner)}</td></tr>
</tbody></table></div>
<p class="subtiel">Officiële bedragen van Dienst Toeslagen, automatisch gecontroleerd op ${datumNL(GECONTROLEERD_2027)}. In ${JAAR} was het maximum ${euro(Math.floor(zorgtoeslag({ inkomen: 0 }).perJaar / 12))} (alleen) en ${euro(Math.floor(zorgtoeslag({ inkomen: 0, partner: true }).perJaar / 12))} (samen) per maand.</p>

<h2 id="zorgtoeslag-2027">Zorgtoeslag 2027: de nieuwe bedragen</h2>
<p>Vanaf 1 januari 2027 krijg je maximaal <strong>${euro(ZORGTOESLAG_2027_ALLEEN[0][1])} per maand</strong> als je alleen bent en <strong>${euro(ZORGTOESLAG_2027_PARTNER[0][1])} per maand</strong> met een toeslagpartner. De rekenhulp hierboven rekent met deze bedragen.</p>
${zorgSchuif(2027)}
${inklap(zorg2027Tabel())}

<h2>Voorwaarden voor zorgtoeslag</h2>
<ul>
<li>Je bent 18 jaar of ouder.</li>
<li>Je hebt een Nederlandse zorgverzekering (of een verdragsverzekering).</li>
<li>Je hebt de Nederlandse nationaliteit of een geldige verblijfsvergunning.</li>
<li>Je inkomen en vermogen zijn niet te hoog (zie de tabel hierboven).</li>
</ul>

<h2>Zorgtoeslag per inkomen in ${JAAR}</h2>
<p>Wil je ${JAAR} nakijken, bijvoorbeeld voor je definitieve berekening of een aanvraag met terugwerkende kracht? Kies ${JAAR} in de rekenhulp hierboven, of zoek je inkomen op in de tabel.</p>
${inklap(zorgtoeslagTabel(), 'nl', `Bekijk alle bedragen van ${JAAR}`)}

<h2>Zo wordt zorgtoeslag berekend</h2>
<p>De overheid gaat uit van een gemiddelde zorgpremie: de <strong>standaardpremie</strong>. Die is in ${JAAR} ${euro(Z.standaardpremie)} per persoon per jaar. Van dat bedrag moet je zelf een deel betalen: de <strong>normpremie</strong>. Het verschil krijg je als zorgtoeslag.</p>
<ul>
<li>Normpremie alleenstaande: ${pct(Z.normpercentageAlleen)} van het drempelinkomen (${euro(Z.drempelinkomen)}), plus ${pct(Z.afbouwpercentage)} van je inkomen daarboven.</li>
<li>Normpremie met toeslagpartner: ${pct(Z.normpercentagePartner)} van het drempelinkomen, plus ${pct(Z.afbouwpercentage)} van jullie gezamenlijke inkomen daarboven. De standaardpremie telt dan twee keer.</li>
</ul>
<p>Voorbeeld: een alleenstaande met een inkomen van ${euro(32000)} betaalt een normpremie van ${euro(zorgtoeslag({ inkomen: 32000 }).normpremie)}. De zorgtoeslag is ${euro(Z.standaardpremie)} − ${euro(zorgtoeslag({ inkomen: 32000 }).normpremie)} = ${euro(zorgtoeslag({ inkomen: 32000 }).perJaar)} per jaar, ofwel ${euro(zorgtoeslag({ inkomen: 32000 }).perMaand)} per maand.</p>
<p class="let-op"><strong>Besparen:</strong> zorgtoeslag dekt maar een deel van je premie. Tussen 12 november en 31 december kun je overstappen naar een goedkopere zorgverzekering. <a href="/zorgverzekering-overstappen/">Zo stap je over</a>.</p>
${alleCheckLink}`,
    faq: [
      [`Hoeveel zorgtoeslag krijg ik in ${JAAR + 1}?`, `Maximaal ${euro(ZORGTOESLAG_2027_ALLEEN[0][1])} per maand als alleenstaande en ${euro(ZORGTOESLAG_2027_PARTNER[0][1])} met een toeslagpartner. Je krijgt zorgtoeslag tot een inkomen van ${euro(maxInkomenZorg(JAAR + 1, false))} (alleen) of ${euro(maxInkomenZorg(JAAR + 1, true))} (samen). Dat zijn de officiële bedragen van Dienst Toeslagen.`],
      [`Hoeveel zorgtoeslag krijg ik in ${JAAR}?`, `Maximaal ${euro(Math.floor(zorgtoeslag({ inkomen: 0 }).perJaar / 12))} per maand als alleenstaande en ${euro(Math.floor(zorgtoeslag({ inkomen: 0, partner: true }).perJaar / 12))} met een toeslagpartner. Hoe hoger je inkomen boven ${euro(Z.drempelinkomen)}, hoe minder je krijgt.`],
      [`Wat is de inkomensgrens voor zorgtoeslag in ${JAAR + 1}?`, `${euro(maxInkomenZorg(JAAR + 1, false))} per jaar voor alleenstaanden en ${euro(maxInkomenZorg(JAAR + 1, true))} voor jou en je toeslagpartner samen. In ${JAAR} was dat ${euro(Z.maxInkomenAlleen)} en ${euro(Z.maxInkomenPartner)}.`],
      ['Krijgen studenten zorgtoeslag?', 'Ja, vanaf 18 jaar. Studiefinanciering telt niet als inkomen, een bijbaan wel. Let op: verdien je in het jaar dat je afstudeert veel, dan moet je misschien terugbetalen. Geef een nieuw inkomen dus op tijd door.'],
      [`Kan ik zorgtoeslag over ${new Date().getFullYear() - 1} nog aanvragen?`, `Ja, tot en met ${aanvraagTot(new Date().getFullYear() - 1)}, ook als je nooit eerder zorgtoeslag had. Had je er recht op, dan krijg je het geld van dat jaar alsnog. <a href="/toeslagen-aanvragen/#terug">Zo vraag je het aan</a>.`],
      ...(HJ === 2027 ? [['Verdwijnt de zorgtoeslag?', `In 2027 niet: je krijgt gewoon zorgtoeslag. In het nieuws gaat het soms over het idee om de zorgtoeslag voor iedereen te schrappen en de zorgpremie te verlagen. Dat is geen wet, en we vonden op 2 januari 2027 ook geen wetsvoorstel daarvoor. Er ligt wel een wetsvoorstel om de grens voor spaargeld vanaf 2028 te verlagen naar ${euro(PLAN_2028.alleen)} (samen ${euro(PLAN_2028.partner)}). <a href="/vermogensgrens-toeslagen/#plan-2028">Lees wat dat betekent</a>.`]] : []),
      ['Wanneer wordt zorgtoeslag uitbetaald?', 'Dienst Toeslagen betaalt elke maand een voorschot, meestal rond de 20e, voor de maand erna. De precieze dagen staan op onze pagina met uitbetaaldata.'],
      ['Moet ik zorgtoeslag terugbetalen als mijn inkomen stijgt?', 'Ja, als je inkomen hoger uitvalt dan je hebt doorgegeven. Geef veranderingen daarom meteen door via Mijn toeslagen.'],
    ],
  },

  // ───────────────────────────── HUURTOESLAG ─────────────────────────────
  {
    slug: '/huurtoeslag-berekenen/',
    kort: 'Huurtoeslag berekenen',
    title: `Huurtoeslag berekenen ${HJ}: bedragen en voorwaarden`,
    description: `Bereken je huurtoeslag ${HJ} met de officiële bedragen: geen maximale huur, alleen de kale huur telt, volledige toeslag vanaf 21 jaar. Met tabellen.`,
    h1: `Huurtoeslag berekenen ${HJ}`,
    intro: `Reken uit hoeveel huurtoeslag je in ${HJ} krijgt, met de officiële bedragen van ${HJ}. Moet je ${HJ - 1} uitrekenen, bijvoorbeeld omdat je moet terugbetalen? Kies dat jaar in de rekenhulp.`,
    calc: 'huurtoeslag',
    partner: 'energie',
    body: () => `
<h2>Zo werkt huurtoeslag sinds 2026</h2>
<ul>
<li><strong>Geen maximale huur meer.</strong> Is je kale huur hoger dan ${e2(HN.maximaleHuurgrens)}? Dan kun je toch huurtoeslag krijgen. Er wordt gerekend alsof je huur ${e2(HN.maximaleHuurgrens)} is.</li>
<li><strong>Servicekosten tellen niet meer mee.</strong> Alleen je kale huur telt.</li>
<li><strong>Volledige huurtoeslag vanaf 21 jaar</strong> (was 23). Het gaat om de oudste bewoner. Is iedereen in huis jonger dan 21? Dan wordt gerekend tot een huur van ${e2(HN.maximaleHuurgrensJong)}.</li>
<li><strong>Lineaire afbouw.</strong> Verdien je meer, dan daalt je huurtoeslag geleidelijk: ${Math.round(HN.afbouwpercentageEen * 100)} cent per extra verdiende euro voor alleenstaanden en ${Math.round(HN.afbouwpercentageMeer * 100)} cent voor meerpersoonshuishoudens.</li>
</ul>

<h2>Voorwaarden voor huurtoeslag</h2>
<ul>
<li>Je huurt een <strong>zelfstandige woning</strong>: met eigen voordeur, keuken, wc en douche of bad. Voor een kamer met gedeelde voorzieningen krijg je meestal geen huurtoeslag.</li>
<li>Je staat ingeschreven op het adres en bent in de regel 18 jaar of ouder.</li>
<li>Je vermogen is niet hoger dan ${euro(HN.vermogensgrensPerPersoon)} per persoon (${euro(HN.vermogensgrensPerPersoon * 2)} met toeslagpartner). Dit geldt ook voor elke huisgenoot.</li>
<li>Je inkomen is niet te hoog. Er is geen vaste inkomensgrens meer: die hangt af van je huur (zie de tabel verderop).</li>
</ul>

<h2>Huurtoeslag per maand in ${HJ} bij jouw inkomen en huur</h2>
${huurSchuif(HJ)}
${inklap(huurtoeslagTabel(1, 'nl', HJ), 'nl', 'Bekijk de tabel voor alleenstaanden')}
${inklap(huurtoeslagTabel(2, 'nl', HJ), 'nl', 'Bekijk de tabel voor 2 personen')}

<h2>Tot welk inkomen krijg je huurtoeslag in ${HJ}?</h2>
<p>Omdat er geen vaste inkomensgrens is, hangt het maximale inkomen af van je huur. Deze bedragen gelden voor huishoudens zonder AOW-leeftijd.</p>
${huurtoeslagGrensTabel('nl', HJ)}

<h2>Zo wordt huurtoeslag berekend</h2>
<ol>
<li><strong>Rekenhuur:</strong> je kale huur, maximaal ${e2(HN.maximaleHuurgrens)} (${e2(HN.maximaleHuurgrensJong)} als iedereen in huis jonger is dan 21).</li>
<li><strong>Basishuur:</strong> dit deel betaal je altijd zelf: ${e2(HN.basishuurEen)} voor alleenstaanden en ${e2(HN.basishuurMeer)} voor meerpersoonshuishoudens.</li>
<li><strong>Vergoeding per huurdeel:</strong> 100% van de huur tussen de basishuur en ${e2(HN.kwaliteitskortingsgrens)}, 65% tussen ${e2(HN.kwaliteitskortingsgrens)} en de aftoppingsgrens (${e2(HN.aftoppingsgrensKlein)} voor 1–2 personen, ${e2(HN.aftoppingsgrensGroot)} voor 3 of meer). Boven de aftoppingsgrens krijg je 40% als iemand in huis de AOW-leeftijd heeft of als je woning is aangepast vanwege een handicap.</li>
<li><strong>Inkomensafbouw:</strong> verdien je meer dan ${euro(HN.inkomensijkpuntEen)} (alleen) of ${euro(HN.inkomensijkpuntMeer)} (meerpersoons), dan gaat er ${Math.round(HN.afbouwpercentageEen * 100)}% respectievelijk ${Math.round(HN.afbouwpercentageMeer * 100)}% van het meerdere per jaar van je huurtoeslag af.</li>
</ol>
<p>Voorbeeld (${HJ}): je woont alleen, betaalt ${euro(710)} kale huur en verdient ${euro(29000)} per jaar. Maximale huurtoeslag: ${e2(HN.kwaliteitskortingsgrens - HN.basishuurEen)} + 65% × ${e2(710 - HN.kwaliteitskortingsgrens)} = ${e2(HN.kwaliteitskortingsgrens - HN.basishuurEen + 0.65 * (710 - HN.kwaliteitskortingsgrens))}. Door je inkomen gaat er ${e2((HN.afbouwpercentageEen * (29000 - HN.inkomensijkpuntEen)) / 12)} per maand af. Je krijgt ongeveer <strong>${euro(huurtoeslag({ kaleHuur: 710, inkomen: 29000, personen: 1, jaar: HJ }).perMaand)} per maand</strong>.</p>
<p class="subtiel">Rekenen met ${HJ - 1}? Toen was de maximale huurgrens ${e2(H.maximaleHuurgrens)}, de basishuur ${e2(H.basishuurEen)} (alleen) en het inkomensijkpunt ${euro(H.inkomensijkpuntEen)}. De rekenhulp kan beide jaren.</p>
<p class="let-op"><strong>Let op bij medebewoners:</strong> woont er een volwassen kind of huisgenoot bij je? Dan telt hun inkomen meestal mee. Heeft die persoon op 1 januari meer dan ${euro(HN.vermogensgrensPerPersoon)}? Dan krijg je geen huurtoeslag, ook als jij zelf weinig hebt. Voor inwonende kinderen jonger dan 23 geldt een vrijstelling voor een deel van hun inkomen. Vang je een vluchteling uit Oekraïne op? Die telt vanaf 1 januari 2027 mee als medebewoner.</p>
${alleCheckLink}`,
    faq: [
      ['Mijn huur gaat omhoog. Moet ik dat doorgeven voor huurtoeslag?', 'De jaarlijkse huurverhoging op 1 juli geeft je verhuurder meestal zelf door aan Dienst Toeslagen. Kijk in Mijn toeslagen of de app Toeslagen of je nieuwe huur erin staat. Staat hij er niet in, of verandert je huur om een andere reden (bijvoorbeeld in de vrije sector of na een verbouwing), geef dan zelf je nieuwe kale huur en de ingangsdatum door, binnen 4 weken. Zo krijg je niet te weinig en hoef je later niets terug te betalen. Bron: Dienst Toeslagen.'],
      [`Wat is de maximale huur voor huurtoeslag in ${HJ}?`, `Die is er niet meer als voorwaarde. Sinds 2026 kun je ook huurtoeslag krijgen als je huur hoger is dan ${e2(HN.maximaleHuurgrens)}. Er wordt dan gerekend met ${e2(HN.maximaleHuurgrens)}.`],
      [`Wat is de inkomensgrens voor huurtoeslag in ${HJ}?`, `Er is geen vaste inkomensgrens. Hoe hoger je huur, hoe hoger het inkomen waarbij je nog huurtoeslag krijgt. Bij een huur van ${euro(700)} ligt de grens voor een alleenstaande rond ${euro(maxInkomen(huurtoeslag, { kaleHuur: 700, personen: 1, jaar: HJ }))}.`],
      ['Tellen servicekosten nog mee?', `Nee. Sinds 2026 telt alleen de kale huur mee voor de huurtoeslag.`],
      ['Wat is kale huur?', 'Kale huur is de huur voor alleen de woning zelf: zonder servicekosten (zoals schoonmaak of een huismeester) en zonder gas, water en licht. Die kosten staan meestal apart op je huurcontract of de brief over je huurverhoging. Alleen de kale huur telt voor de huurtoeslag. Bron: Dienst Toeslagen.'],
      ['Krijg ik huurtoeslag voor een studentenkamer?', 'Meestal niet. Huurtoeslag is alleen voor zelfstandige woonruimte met een eigen voordeur, keuken, wc en douche of bad. Er zijn uitzonderingen voor bijvoorbeeld woongroepen voor ouderen of mensen met een handicap.'],
      ['Hoeveel vermogen mag ik hebben voor huurtoeslag?', `Maximaal ${euro(HN.vermogensgrensPerPersoon)} per persoon. Met een toeslagpartner samen ${euro(HN.vermogensgrensPerPersoon * 2)}. Ook elke medebewoner mag niet meer dan ${euro(HN.vermogensgrensPerPersoon)} hebben.`],
    ],
  },

  // ───────────────────────────── KINDGEBONDEN BUDGET ─────────────────────────────
  {
    slug: '/kindgebonden-budget-berekenen/',
    kort: 'Kindgebonden budget berekenen',
    title: `Kindgebonden budget berekenen ${KJ}: bedragen en grens`,
    description: `Bereken je kindgebonden budget ${KJ}. Tot ${euro(KN.bedragPerKind)} per kind per jaar, extra voor kinderen vanaf 12 jaar en ${euro(KN.alleenstaandeOuderkop)} extra voor alleenstaande ouders.`,
    h1: `Kindgebonden budget berekenen ${KJ}`,
    intro: 'Het kindgebonden budget is een bijdrage in de kosten van je kinderen onder de 18. Je krijgt het naast de kinderbijslag. Reken uit hoeveel jij krijgt.',
    calc: 'kindgebondenBudget',
    partner: 'belastinghulp',
    body: () => `
<h2>Bedragen kindgebonden budget ${KJ}</h2>
<div class="tabel-scroll"><table><thead><tr><th scope="col">Situatie</th><th scope="col">Maximaal per jaar</th></tr></thead><tbody>
<tr><th scope="row">Per kind jonger dan 12</th><td>${euro(KN.bedragPerKind)}</td></tr>
<tr><th scope="row">Per kind van 12 tot en met 15</th><td>${euro(KN.bedragPerKind + KN.extra12tot15)}</td></tr>
<tr><th scope="row">Per kind van 16 of 17</th><td>${euro(KN.bedragPerKind + KN.extra16tot17)}</td></tr>
<tr><th scope="row">Extra voor alleenstaande ouders</th><td>${euro(KN.alleenstaandeOuderkop)}</td></tr>
</tbody></table></div>
<p>Je krijgt het maximale bedrag tot een inkomen van ${euro(KN.drempelinkomenAlleen)} (alleenstaande ouder) of ${euro(KN.drempelinkomenPartner)} (met toeslagpartner). Daarboven gaat er ${pct(KN.afbouwpercentage)} van het meerdere inkomen af.</p>
${KJ > JAAR ? `<h2>Wat verandert er in ${KJ}?</h2>
<p>De bedragen zijn in ${KJ} hoger. Bij hetzelfde inkomen krijgen bijna alle ouders in ${KJ} iets meer dan in ${JAAR}. Let op als je meer gaat verdienen: boven de inkomensgrens gaat er ${pct(KN.afbouwpercentage)} af, in ${JAAR} was dat ${pct(K.afbouwpercentage)}. En de grens voor je vermogen is lager.</p>
${tabel(['Maximaal per jaar', `${KJ}`, `${JAAR}`], [
  ['Per kind jonger dan 12', euro(KN.bedragPerKind), euro(K.bedragPerKind)],
  ['Per kind van 12 tot en met 15', euro(KN.bedragPerKind + KN.extra12tot15), euro(K.bedragPerKind + K.extra12tot15)],
  ['Per kind van 16 of 17', euro(KN.bedragPerKind + KN.extra16tot17), euro(K.bedragPerKind + K.extra16tot17)],
  ['Extra voor alleenstaande ouders', euro(KN.alleenstaandeOuderkop), euro(K.alleenstaandeOuderkop)],
  ['Hoogste bedrag tot een inkomen van (alleenstaand)', euro(KN.drempelinkomenAlleen), euro(K.drempelinkomenAlleen)],
  ['Hoogste bedrag tot een inkomen van (met toeslagpartner)', euro(KN.drempelinkomenPartner), euro(K.drempelinkomenPartner)],
  ['Vermogen niet hoger dan (alleenstaand)', euro(KN.vermogensgrensAlleen), euro(K.vermogensgrensAlleen)],
  ['Vermogen niet hoger dan (met toeslagpartner)', euro(KN.vermogensgrensPartner), euro(K.vermogensgrensPartner)],
])}
<p class="bron">Bron: <a href="${KN.bronnen[0][1]}" rel="noopener">Staatscourant, bedragen per 1 januari ${KJ}</a> en <a href="${KN.bronnen[1][1]}" rel="noopener">Staatsblad 2024, 433</a>. Wil je ${JAAR} narekenen? Kies dat jaar in de rekenhulp.</p>` : ''}

<h2>Kindgebonden budget per maand bij jouw inkomen</h2>
${kgbSchuif(KJ)}
${inklap(kgbTabel('nl', KJ))}

<h2>Tot welk inkomen krijg je kindgebonden budget?</h2>
${kgbGrensTabel('nl', KJ)}

<h2>Voorwaarden</h2>
<ul>
<li>Je krijgt kinderbijslag voor je kind (of je kind is 16 of 17 en woont bij je).</li>
<li>Je inkomen en vermogen zijn niet te hoog. Het vermogen mag in ${KJ} niet hoger zijn dan ${euro(KN.vermogensgrensAlleen)} (alleen) of ${euro(KN.vermogensgrensPartner)} (samen).</li>
<li>Je hebt de Nederlandse nationaliteit of een geldige verblijfsvergunning.</li>
</ul>
<p>Krijg je al kinderbijslag én zorgtoeslag, huurtoeslag of kinderopvangtoeslag? Dan krijg je het kindgebonden budget meestal automatisch. Anders vraag je het aan via Mijn toeslagen. Het hogere bedrag voor een kind van 12 of 16 gaat in op de eerste dag van de maand na de verjaardag.</p>
${alleCheckLink}`,
    faq: [
      ['Kan ik mijn kindgebonden budget stopzetten?', 'Niet online. Vaak hoeft het ook niet: geef een wijziging door in Mijn toeslagen, bijvoorbeeld een hoger inkomen. Wordt je inkomen te hoog, dan stopt Dienst Toeslagen de uitbetaling zelf. Wil je toch stoppen, bel dan de BelastingTelefoon: 0800 0543.'],
      [`Hoeveel kindgebonden budget krijg ik per kind in ${KJ}?`, `Maximaal ${euro(KN.bedragPerKind)} per jaar voor een kind jonger dan 12. Voor kinderen van 12 tot 16 is het maximaal ${euro(KN.bedragPerKind + KN.extra12tot15)} en voor 16- en 17-jarigen ${euro(KN.bedragPerKind + KN.extra16tot17)}.`],
      ['Wat is de alleenstaande-ouderkop?', `Alleenstaande ouders krijgen maximaal ${euro(KN.alleenstaandeOuderkop)} per jaar extra bovenop het kindgebonden budget.`],
      ['Telt kinderalimentatie mee als inkomen?', 'Nee, kinderalimentatie telt niet mee voor je toetsingsinkomen. Partneralimentatie telt wel mee.'],
      ['Moet ik kindgebonden budget aanvragen?', 'Vaak niet: krijg je kinderbijslag en ook al zorgtoeslag, huurtoeslag of kinderopvangtoeslag, dan krijg je het meestal automatisch. Krijg je nog geen toeslag? Vraag het dan zelf aan via Mijn toeslagen.'],
    ],
  },

  // ───────────────────────────── KINDEROPVANGTOESLAG ─────────────────────────────
  {
    slug: '/kinderopvangtoeslag-berekenen/',
    kort: 'Kinderopvangtoeslag berekenen',
    title: `Kinderopvangtoeslag berekenen ${HJ} – wat betaal je netto?`,
    description: `Bereken je kinderopvangtoeslag ${HJ} en je netto kosten per maand. Maximale uurprijs dagopvang ${e2(ON.maxUurprijs.dagopvang)}, BSO ${e2(ON.maxUurprijs.bso)}, gastouder ${e2(ON.maxUurprijs.gastouder)}. Tot 96% vergoed.`,
    h1: `Kinderopvangtoeslag berekenen ${HJ}`,
    intro: `Werk je en gaat je kind naar een kinderdagverblijf, BSO of gastouder? Dan krijg je een groot deel van de kosten terug. Bereken wat de opvang jou in ${HJ} netto kost, met de officiële tabel van ${HJ}.`,
    calc: 'kinderopvangtoeslag',
    partner: 'kinderopvang',
    body: () => `
<h2>Maximale uurprijs ${HJ}</h2>
${tabel(['Soort opvang', 'Maximale uurprijs', 'Bij 96% vergoeding'], [
  ['Dagopvang (kinderdagverblijf)', e2(ON.maxUurprijs.dagopvang), e2(ON.maxUurprijs.dagopvang * 0.96)],
  ['Buitenschoolse opvang (BSO)', e2(ON.maxUurprijs.bso), e2(ON.maxUurprijs.bso * 0.96)],
  ['Gastouderopvang', e2(ON.maxUurprijs.gastouder), e2(ON.maxUurprijs.gastouder * 0.96)],
])}
<p>Is je uurprijs hoger dan het maximum? Dan betaal je het verschil helemaal zelf. Je krijgt toeslag voor maximaal ${ON.maxUrenPerMaand} uur per kind per maand.</p>

<h2>Welk percentage krijg je vergoed in ${HJ}?</h2>
<p>Tot een gezamenlijk toetsingsinkomen van ${euro(ON.inkomenMaximaalPercentage)} krijg je 96% van de maximale uurprijs vergoed. Daarboven daalt het percentage. Voor het tweede en volgende kind daalt het minder snel.</p>
${opvangSchuif(HJ)}
${inklap(tabel(['Gezamenlijk inkomen', 'Eerste kind', 'Tweede en volgende kind'], [
  ...[ON.inkomenMaximaalPercentage, 80000, 90000, 100000, 120000, 140000, 160000, 200000].map((i) => [
    `${i === ON.inkomenMaximaalPercentage ? 't/m ' : ''}${euro(i)}`,
    pctKot(kotPercentage(i, true, HJ)),
    pctKot(kotPercentage(i, false, HJ)),
  ]),
  ['Hoogste inkomens', pctKot(KOT_LAAGST[0]), pctKot(KOT_LAAGST[1])],
]), 'nl', 'Bekijk alle percentages in een tabel')}
<p class="hint">De rekenhulp rekent met de volledige officiële tabel van ${HJ} (${ON.tabel ? ON.tabel.length : 69} inkomensklassen). Het ‘eerste kind’ is het kind met de hoogste opvangkosten.</p>
<p class="subtiel">Rekenen met ${HJ - 1}? Toen was de maximale uurprijs ${e2(O.maxUurprijs.dagopvang)} voor dagopvang, ${e2(O.maxUurprijs.bso)} voor de BSO en ${e2(O.maxUurprijs.gastouder)} voor gastouderopvang. De rekenhulp kan beide jaren.</p>

<h2>Voorwaarden voor kinderopvangtoeslag</h2>
<ul>
<li>Jij en je toeslagpartner werken allebei (of volgen een opleiding of traject naar werk).</li>
<li>De opvang staat in het Landelijk Register Kinderopvang (LRK).</li>
<li>Je hebt een schriftelijke overeenkomst met de opvang en betaalt je eigen deel via de bank.</li>
<li>Er is geen vermogensgrens voor kinderopvangtoeslag.</li>
</ul>
<p class="let-op"><strong>Op tijd aanvragen:</strong> vraag kinderopvangtoeslag aan binnen 3 maanden na de start. Begint de opvang op 1 mei, dan moet je aanvraag er uiterlijk 31 juli zijn. Anders loop je toeslag mis.</p>
<h2>Na ${HJ}: kinderopvangtoeslag verdwijnt in 2029 (voorstel)</h2>
<ul>
<li><strong>2028:</strong> het kabinet verhoogt de toeslag voor meer inkomens. Het nieuwe stelsel wordt dat jaar op kleine schaal getest.</li>
<li><strong>2029:</strong> de kinderopvangtoeslag verdwijnt. De overheid betaalt dan <strong>95,6% van de kosten tot de maximale uurprijs</strong> rechtstreeks aan de opvang, voor alle werkende ouders, ongeacht het inkomen. Je meldt je één keer aan; Dienst Toeslagen regelt de rest met de opvang. Terugbetalen omdat je inkomen anders was, hoort daarmee bij het verleden.</li>
<li><strong>Laag inkomen:</strong> gemeenten mogen vanaf 2028 zelf ouders extra helpen, en de kosten zelfs helemaal vergoeden.</li>
</ul>
<p class="subtiel">Dit is een wetsvoorstel (aangeboden aan de Tweede Kamer op 16 december 2026). De Tweede en Eerste Kamer moeten nog instemmen. Bron: <a href="https://www.rijksoverheid.nl/actueel/nieuws/2026/12/16/kabinet-schaft-kinderopvangtoeslag-definitief-af-en-maakt-kinderopvang-bijna-gratis-voor-werkende-ouders" rel="noopener">Rijksoverheid, 16 december 2026</a>. Tot die tijd geldt de kinderopvangtoeslag zoals hierboven: geef wijzigingen in inkomen en opvanguren op tijd door.</p>
${alleCheckLink}`,
    faq: [
      ['Wordt de kinderopvangtoeslag afgeschaft?', 'Volgens een wetsvoorstel van het kabinet wel, per 1 januari 2029. De overheid betaalt dan 95,6% van de kosten tot de maximale uurprijs rechtstreeks aan de opvang, voor alle werkende ouders. De Tweede en Eerste Kamer moeten nog instemmen. Tot die tijd blijft de kinderopvangtoeslag bestaan.'],
      [`Hoeveel kinderopvangtoeslag krijg ik in ${HJ}?`, `Tot een gezamenlijk inkomen van ${euro(ON.inkomenMaximaalPercentage)} krijg je 96% van de maximale uurprijs. Voor dagopvang is dat ${e2(ON.maxUurprijs.dagopvang * 0.96)} per uur.`],
      ['Is er een inkomensgrens voor kinderopvangtoeslag?', `Nee. Ook met een hoog inkomen krijg je een deel vergoed: in ${HJ} minimaal ${pctKot(KOT_LAAGST[0])} voor het eerste kind en ${pctKot(KOT_LAAGST[1])} voor volgende kinderen.`],
      ['Telt vermogen mee voor de kinderopvangtoeslag?', 'Nee, voor kinderopvangtoeslag geldt geen vermogensgrens.'],
      ['Moet ik blijven werken om kinderopvangtoeslag te houden?', 'Ja, in de regel moeten beide ouders werken. Het aantal gewerkte uren maakt niet meer uit, wel dat je werkt. Stop je met werken, dan heb je nog 3 maanden recht.'],
    ],
  },

  // ───────────────────────────── KINDERBIJSLAG ─────────────────────────────
  {
    slug: '/kinderbijslag-berekenen/',
    kort: 'Kinderbijslag berekenen',
    title: `Kinderbijslag ${KBJ} berekenen – bedragen per kwartaal`,
    description: `Kinderbijslag ${KBJ}: ${e2(KBN.tot6)} (0–5 jaar), ${e2(KBN.tot12)} (6–11 jaar) en ${e2(KBN.tot18)} (12–17 jaar) per kwartaal. Bereken hoeveel je krijgt.`,
    h1: `Kinderbijslag berekenen ${KBJ}`,
    intro: 'Kinderbijslag krijg je van de SVB voor elk kind tot 18 jaar, ongeacht je inkomen. Bereken hoeveel je per kwartaal en per jaar krijgt.',
    calc: 'kinderbijslag',
    partner: 'belastinghulp',
    body: () => `
<h2>Bedragen kinderbijslag ${KBJ}</h2>
${KBJ > JAAR ? tabel(['Leeftijd kind', `Per kwartaal vanaf 1 januari ${KBJ}`, `Per kwartaal vanaf 1 juli ${JAAR}`], [
  ['0 tot en met 5 jaar', e2(KBN.tot6), e2(B.perKwartaal.tot6)],
  ['6 tot en met 11 jaar', e2(KBN.tot12), e2(B.perKwartaal.tot12)],
  ['12 tot en met 17 jaar', e2(KBN.tot18), e2(B.perKwartaal.tot18)],
]) : tabel(['Leeftijd kind', 'Per kwartaal (vanaf 1 juli)', 'Per kwartaal (tot 1 juli)'], [
  ['0 tot en met 5 jaar', e2(B.perKwartaal.tot6), e2(B.perKwartaalEersteHelft.tot6)],
  ['6 tot en met 11 jaar', e2(B.perKwartaal.tot12), e2(B.perKwartaalEersteHelft.tot12)],
  ['12 tot en met 17 jaar', e2(B.perKwartaal.tot18), e2(B.perKwartaalEersteHelft.tot18)],
])}
<p>De SVB past de bedragen twee keer per jaar aan: op 1 januari en 1 juli. ${KBJ > JAAR ? `Voor ${KBJ} rekenen we met de bedragen vanaf 1 januari ${KBJ}. Je krijgt ze voor het eerst op ${B.betaaldagen.dagen[1][0]}. Op ${B.betaaldagen.dagen[0][0]} krijg je nog het bedrag van ${JAAR}, want dat is voor oktober, november en december. <span class="bron">Bron: <a href="${B.bronnen[0][1]}" rel="noopener">Staatscourant</a></span>` : `Onze rekenhulp gebruikt de bedragen vanaf 1 juli ${JAAR}.`}</p>
${new Date().getFullYear() <= B.betaaldagen.jaar ? `<h2>Betaaldagen kinderbijslag ${B.betaaldagen.jaar}</h2>
<p>De SVB betaalt altijd ná afloop van een kwartaal.</p>
${tabel(['Betaaldag', 'Voor welke maanden'], B.betaaldagen.dagen.map(([dag, waarvoor]) => [`${dag} ${B.betaaldagen.jaar}`, waarvoor]))}
` : ''}<h2>Voorwaarden</h2>
<ul>
<li>Je kind is jonger dan 18 jaar en woont bij je, of je betaalt flink mee aan de kosten.</li>
<li>Voor kinderen van 16 en 17: meestal moeten ze naar school gaan of een opleiding volgen. Hoeveel je kind zelf verdient, maakt niet uit. Bekijk de voorwaarden op <a href="https://www.svb.nl/kinderbijslag" rel="noopener">svb.nl</a>.</li>
<li>Je woont of werkt in Nederland.</li>
</ul>
<h2>Kinderbijslag aanvragen</h2>
<p>Na de geboorte van je kind stuurt de SVB je meestal automatisch een aanvraagformulier. Krijg je niets? Vraag dan aan via <a href="https://www.svb.nl/kinderbijslag" rel="noopener">svb.nl</a>. Naast de kinderbijslag heb je misschien ook recht op <a href="/kindgebonden-budget-berekenen/">kindgebonden budget</a>.</p>
${voorKinderbijslag()}
${alleCheckLink}`,
    faq: [
      ['Is kinderbijslag afhankelijk van mijn inkomen?', 'Nee, iedereen met kinderen tot 18 jaar krijgt hetzelfde bedrag, ongeacht het inkomen.'],
      ['Wanneer wordt kinderbijslag uitbetaald?', `Na afloop van elk kwartaal: begin januari, april, juli en oktober.${new Date().getFullYear() <= B.betaaldagen.jaar ? ` In ${B.betaaldagen.jaar} is dat op ${B.betaaldagen.dagen.slice(0, 3).map(([d]) => d).join(', ')} en ${B.betaaldagen.dagen[3][0]}.` : ''}`],
      ['Krijg ik meer kinderbijslag voor mijn tweede kind?', 'Nee, het bedrag hangt alleen af van de leeftijd van het kind, niet van het aantal kinderen.'],
    ],
  },

  // ───────────────────────────── TOETSINGSINKOMEN ─────────────────────────────
  {
    slug: '/toetsingsinkomen/',
    kort: 'Toetsingsinkomen',
    title: `Toetsingsinkomen berekenen voor toeslagen ${HJ}`,
    description: 'Wat is je toetsingsinkomen en hoe bereken je het? Reken je bruto maandloon om naar het jaarinkomen dat Dienst Toeslagen gebruikt.',
    h1: 'Toetsingsinkomen berekenen',
    intro: 'Voor alle toeslagen kijkt Dienst Toeslagen naar je toetsingsinkomen. Weet je niet precies wat dat is? Bereken het hier vanuit je maandloon.',
    calc: 'toetsingsinkomen',
    body: () => `
<h2>Wat is het toetsingsinkomen?</h2>
<p>Je toetsingsinkomen is meestal je <strong>verzamelinkomen</strong> uit je belastingaangifte: je inkomen uit werk, uitkering of pensioen (box 1), plus eventueel inkomen uit aanmerkelijk belang (box 2) en uit sparen en beleggen (box 3). Doe je geen aangifte? Dan is het meestal je bruto jaarloon inclusief vakantiegeld, min eventuele aftrekposten.</p>
<h2>Wat telt mee en wat niet?</h2>
${tabel(['Telt mee', 'Telt niet mee'], [
  ['Loon, inclusief vakantiegeld en 13e maand', 'Studiefinanciering'],
  ['Uitkering (WW, WIA, bijstand, AOW)', 'Kinderbijslag en kindgebonden budget'],
  ['Pensioen', 'Kinderalimentatie'],
  ['Winst uit onderneming', 'Toeslagen zelf'],
  ['Partneralimentatie', 'Vergoedingen die belastingvrij zijn'],
])}
<h2>Waar vind ik mijn toetsingsinkomen?</h2>
<ul>
<li>Op je jaaropgave (werkgever of uitkeringsinstantie): kijk naar 'fiscaal loon'.</li>
<li>In je belastingaanslag: het verzamelinkomen.</li>
<li>In Mijn toeslagen: daar zie je welk inkomen Dienst Toeslagen nu gebruikt.</li>
</ul>
<p class="let-op"><strong>Schat liever iets te hoog dan te laag.</strong> Is je inkomen achteraf hoger dan je hebt doorgegeven, dan moet je toeslag terugbetalen. <a href="/toeslag-terugbetalen/">Zo voorkom je dat</a>.</p>
${voorInkomen()}`,
    faq: [
      ['Is toetsingsinkomen bruto of netto?', 'Bruto. Het is je inkomen vóór aftrek van loonheffing, inclusief vakantiegeld.'],
      ['Telt het inkomen van mijn partner mee?', 'Ja, als je een toeslagpartner hebt, tellen jullie inkomens bij elkaar op. Voor huurtoeslag telt ook het inkomen van medebewoners mee.'],
    ],
  },

  // ───────────────────────────── DOELGROEPEN ─────────────────────────────
  {
    slug: '/toeslagen-student/',
    kort: 'Toeslagen voor studenten',
    title: `Toeslagen voor studenten ${HJ}: zorg, huur en meer`,
    description: `Op welke toeslagen heb je als student recht in ${HJ}? Zorgtoeslag, huurtoeslag voor een studio en wat je moet weten over je bijbaan en studieschuld.`,
    h1: 'Toeslagen voor studenten',
    intro: 'Als student heb je vaak recht op zorgtoeslag, en soms op huurtoeslag. Doe de check en lees waar je op moet letten.',
    calc: 'alles',
    body: () => `
<h2>Zorgtoeslag als student</h2>
<p>Vanaf je 18e moet je een zorgverzekering hebben, en de meeste studenten hebben recht op de maximale zorgtoeslag van ${euro(Math.floor(zorgtoeslag({ inkomen: 0, jaar: HJ }).perJaar / 12))} per maand in ${HJ}. Je studiefinanciering telt niet mee als inkomen, je bijbaan wel.</p>
<h2>Huurtoeslag als student</h2>
<p>Huurtoeslag krijg je alleen voor een <strong>zelfstandige woning</strong>, zoals een studio met eigen keuken, douche en toilet. Voor een kamer met gedeelde voorzieningen krijg je geen huurtoeslag. Is iedereen in huis jonger dan 21? Dan wordt gerekend tot een huur van ${e2(HN.maximaleHuurgrensJong)}. Is er iemand 21 of ouder, dan tot ${e2(HN.maximaleHuurgrens)} (bedragen ${HJ}).</p>
<h2>Let op in het jaar dat je afstudeert</h2>
<p class="let-op">Ga je na je studie fulltime werken? Dan stijgt je jaarinkomen snel. Geef je nieuwe inkomen meteen door in Mijn toeslagen, anders moet je later honderden euro’s terugbetalen.</p>
<h2>Studieschuld en vermogen</h2>
<p>Een studieschuld bij DUO telt als schuld voor je vermogen in box 3. Spaargeld is voor de meeste studenten geen probleem: de vermogensgrens voor zorgtoeslag is ${euro(ZV.vermogensgrensAlleen)} in ${HJ}.</p>
${voorStudenten()}`,
    faq: [
      ['Telt studiefinanciering mee voor zorgtoeslag?', 'Nee. Studiefinanciering (basisbeurs, aanvullende beurs en lening) telt niet mee als inkomen.'],
      ['Krijg ik huurtoeslag voor mijn studentenkamer?', 'Alleen als het een zelfstandige woonruimte is met eigen voordeur, keuken, wc en douche of bad.'],
    ],
  },
  {
    slug: '/toeslagen-alleenstaande-ouder/',
    kort: 'Toeslagen voor alleenstaande ouders',
    title: `Toeslagen voor alleenstaande ouders – alles op een rij`,
    description: `Alleenstaande ouder? Bereken je kindgebonden budget met de alleenstaande-ouderkop (${euro(KN.alleenstaandeOuderkop)} extra), huurtoeslag, zorgtoeslag en kinderopvangtoeslag.`,
    h1: 'Toeslagen voor alleenstaande ouders',
    intro: 'Als alleenstaande ouder heb je vaak recht op meerdere toeslagen tegelijk. Doe de check en zie in één keer wat je kunt krijgen.',
    calc: 'alles',
    body: () => `
<h2>Waar heb je als alleenstaande ouder recht op?</h2>
<ul>
<li><strong>Kindgebonden budget</strong> met de alleenstaande-ouderkop: tot ${euro(KN.alleenstaandeOuderkop)} per jaar extra. Het maximale bedrag krijg je tot een inkomen van ${euro(KN.drempelinkomenAlleen)}.</li>
<li><strong>Kinderbijslag</strong> van de SVB, voor elk kind tot 18 jaar.</li>
<li><strong>Huurtoeslag</strong> als je een zelfstandige woning huurt. Je kinderen tellen mee voor de grootte van je huishouden.</li>
<li><strong>Zorgtoeslag</strong> voor je eigen zorgverzekering. Kinderen tot 18 zijn gratis verzekerd.</li>
<li><strong>Kinderopvangtoeslag</strong> als je werkt en je kind naar een geregistreerde opvang gaat.</li>
<li>De <strong><a href="/combinatiekorting-berekenen/">inkomensafhankelijke combinatiekorting</a></strong> in je belastingaangifte als je werkt en een kind jonger dan 12 hebt.</li>
</ul>
<h2>Alimentatie en toeslagen</h2>
<p>Kinderalimentatie die je ontvangt telt <strong>niet</strong> mee als inkomen. Partneralimentatie telt wel mee.</p>
<h2>Kindgebonden budget voor alleenstaande ouders</h2>
${kgbTabel('nl', KJ)}
<p>Ook bij je gemeente kun je vaak extra hulp krijgen, zoals een bijdrage voor schoolspullen of sport. <a href="/regelingen-laag-inkomen/">Bekijk alle regelingen</a>.</p>
${voorAlleenstaandeOuders()}`,
    faq: [
      ['Hoeveel is de alleenstaande-ouderkop?', `In ${KJ} maximaal ${euro(KN.alleenstaandeOuderkop)} per jaar, bovenop het gewone kindgebonden budget.`],
      ['Word ik toeslagpartner als ik ga samenwonen?', 'Vaak wel, bijvoorbeeld als je samen een kind krijgt of een samenlevingscontract hebt. Dan vervalt de alleenstaande-ouderkop. Geef het meteen door.'],
    ],
  },
  {
    slug: '/toeslagen-aow/',
    kort: 'Toeslagen voor AOW’ers',
    title: `Toeslagen met AOW ${HJ} – zorgtoeslag, huurtoeslag en AIO`,
    description: `Heb je AOW? Check je recht op zorgtoeslag, huurtoeslag (extra vergoeding boven de aftoppingsgrens) en de AIO-aanvulling in ${HJ}.`,
    h1: 'Toeslagen voor AOW’ers en gepensioneerden',
    intro: 'Ook met AOW en pensioen heb je vaak recht op toeslagen. Veel ouderen laten geld liggen. Doe de check.',
    calc: 'alles',
    body: () => `
<p class="let-op"><strong>Gaat je pensioen of AOW in 2027 omhoog?</strong> Dan kan je toeslag te hoog zijn en moet je later terugbetalen. <a href="/hoger-inkomen-toeslag/#aow">Check in 1 minuut of dit voor jou geldt</a>.</p>
<h2>Zorgtoeslag met AOW</h2>
<p>Met alleen AOW en een klein pensioen heb je meestal recht op zorgtoeslag. De inkomensgrens is in ${HJ} ${euro(maxInkomenZorg(HJ, false))} voor alleenstaanden en ${euro(maxInkomenZorg(HJ, true))} voor partners samen.</p>
<h2>Huurtoeslag met AOW</h2>
<p>Heeft iemand in je huishouden de AOW-leeftijd? Dan krijg je ook 40% vergoed over het deel van je huur boven de aftoppingsgrens (${e2(HN.aftoppingsgrensKlein)} voor 1 of 2 personen in ${HJ}). Jongere huishoudens krijgen dat niet.</p>
<h2>AIO-aanvulling</h2>
<p>Heb je geen volledige AOW, omdat je niet altijd in Nederland woonde? En heb je weinig ander inkomen? Dan kan de SVB je inkomen aanvullen tot het sociaal minimum met de AIO-aanvulling. <a href="/regelingen-laag-inkomen/#aio">Meer over de AIO</a>.</p>
<h2>Vermogen</h2>
<p>Op 1 januari ${HJ} mag je vermogen voor huurtoeslag niet hoger zijn dan ${euro(HN.vermogensgrensPerPersoon)} per persoon. Voor zorgtoeslag is de grens ${euro(ZV.vermogensgrensAlleen)} (alleen) of ${euro(ZV.vermogensgrensPartner)} (samen). Een eigen huis telt niet mee voor zorgtoeslag, maar met een eigen huis krijg je ook geen huurtoeslag.</p>
${voorOuderen()}`,
    faq: [
      ['Krijg ik zorgtoeslag met alleen AOW?', 'Meestal wel. Een AOW-uitkering met een klein aanvullend pensioen blijft vaak onder de inkomensgrens.'],
      ['Wat is de AIO-aanvulling?', 'Een aanvulling van de SVB voor mensen met een onvolledige AOW en weinig ander inkomen of vermogen.'],
    ],
  },

  // ───────────────────────────── REGELINGEN ─────────────────────────────
  {
    slug: '/regelingen-laag-inkomen/',
    kort: 'Regelingen bij een laag inkomen',
    title: `Regelingen bij een laag inkomen ${HJ} – gemeente, UWV en SVB`,
    description: 'Meer dan toeslagen bij een laag inkomen: kwijtschelding, bijzondere bijstand, individuele inkomenstoeslag, Toeslagenwet, AIO en hulp voor kinderen.',
    h1: 'Regelingen bij een laag inkomen',
    intro: 'Toeslagen van de Belastingdienst zijn niet het enige. Je gemeente, het UWV en de SVB hebben ook regelingen. Dit zijn de belangrijkste.',
    body: () => `
<p class="let-op"><strong>Wat heeft jouw gemeente?</strong> <a href="/regelingen-gemeente/">Zoek op je postcode</a> en zie de regels van je eigen gemeente. Wil je alles in één lijst, met bedragen? Doe de <a href="/toeslagenradar/">ToeslagenRadar</a>.</p>
<h2 id="kwijtschelding">Kwijtschelding gemeentelijke belastingen</h2>
<p>Met een laag inkomen en weinig vermogen hoef je gemeentelijke belastingen (zoals afvalstoffenheffing en rioolheffing) en waterschapsbelasting soms niet te betalen. Voor welke belastingen het kan, verschilt per gemeente. <a href="/kwijtschelding-gemeentebelasting/">Zoek jouw gemeente op en zie hoe je het aanvraagt</a>.</p>
<h2 id="bijzondere-bijstand">Bijzondere bijstand</h2>
<p>Heb je onverwachte, noodzakelijke kosten die je niet zelf kunt betalen? Denk aan een kapotte koelkast, het eigen risico van je zorgverzekering of kosten van een bewindvoerder. Dan kun je bijzondere bijstand aanvragen bij je gemeente, ook als je werkt.</p>
<h2 id="individuele-inkomenstoeslag">Individuele inkomenstoeslag</h2>
<p>Heb je al minimaal 3 jaar een laag inkomen en weinig kans dat dit verbetert? Dan kun je bij je gemeente een individuele inkomenstoeslag aanvragen: een jaarlijks bedrag dat je vrij kunt besteden. Je moet tussen de 21 jaar en de AOW-leeftijd zijn.</p>
<h2 id="gemeentepolis">Collectieve zorgverzekering (gemeentepolis)</h2>
<p>Veel gemeenten hebben een voordelige zorgverzekering voor inwoners met een laag inkomen, vaak met een goede aanvullende dekking en soms een vergoeding voor het eigen risico. Vraag ernaar bij je gemeente vóór 31 december.</p>
<h2 id="kinderen">Regelingen voor kinderen</h2>
<ul>
<li><strong>Stichting Leergeld</strong> helpt met schoolspullen, een laptop, een fiets of schoolreisjes.</li>
<li><strong>Jeugdfonds Sport &amp; Cultuur</strong> betaalt contributie voor sport, muziekles of dansles.</li>
<li>Veel gemeenten hebben een <strong>kindpakket of meedoenregeling</strong>.</li>
</ul>
<h2 id="toeslagenwet">Toeslag op je uitkering (Toeslagenwet)</h2>
<p>Heb je een uitkering zoals WW, WIA, Wajong of Ziektewet, en is die samen met het inkomen van je partner lager dan het sociaal minimum? Dan kan het UWV je uitkering aanvullen met een toeslag. Vraag het aan bij het UWV.</p>
<h2 id="aio">AIO-aanvulling (SVB)</h2>
<p>Heb je de AOW-leeftijd, maar geen volledige AOW? En is je totale inkomen lager dan het sociaal minimum? Dan kun je bij de SVB een aanvullende inkomensvoorziening ouderen (AIO) aanvragen.</p>
<h2 id="heffingskorting">Heffingskorting voor de minstverdienende partner</h2>
<p>Heeft je partner weinig of geen inkomen en is die geboren vóór 1 januari 1963? Dan kan die partner een deel van de algemene heffingskorting laten uitbetalen via de belastingaangifte. Voor jongere partners is deze regeling afgeschaft.</p>
<h2 id="schulden">Hulp bij geldzorgen</h2>
<p>Heb je betalingsachterstanden? Iedere gemeente biedt gratis schuldhulpverlening. Hoe eerder je hulp vraagt, hoe makkelijker het op te lossen is. Kijk ook op <a href="https://www.geldfit.nl" rel="noopener">geldfit.nl</a> voor een gratis geldcheck.</p>
${voorLaagInkomen()}
${alleCheckLink}`,
    faq: [
      ['Waar vraag ik bijzondere bijstand aan?', 'Bij de afdeling werk en inkomen (sociale dienst) van je eigen gemeente.'],
      ['Tellen toeslagen mee voor de bijstand?', 'Nee, zorgtoeslag, huurtoeslag en kindgebonden budget tellen in de regel niet mee als inkomen voor de bijstand.'],
    ],
  },

  // ───────────────────────────── UITLEG ─────────────────────────────
  {
    slug: '/inkomensgrenzen-toeslagen/',
    kort: `Inkomensgrenzen ${HJ}`,
    title: `Inkomensgrenzen toeslagen ${HJ} – overzicht per toeslag`,
    description: `Alle inkomensgrenzen voor toeslagen in ${HJ}. Zorgtoeslag: ${euro(maxInkomenZorg(HJ, false))} alleen, ${euro(maxInkomenZorg(HJ, true))} samen. Ook huurtoeslag, kindgebonden budget en kinderopvang.`,
    h1: `Inkomensgrenzen toeslagen ${HJ}`,
    intro: `Tot welk inkomen krijg je in ${HJ} nog toeslag? Hieronder staan alle grenzen op een rij, berekend met de officiële bedragen van ${HJ}. Waar die nog niet zijn gepubliceerd, staat dat erbij.`,
    body: () => `
<h2>Tot welk inkomen krijg je toeslag?</h2>
${grensBalken([[false, 'Je woont alleen'], [true, 'Je woont samen']].map(([partner, naam]) => [naam, [
    ['Zorgtoeslag', maxInkomenZorg(HJ, partner), '/zorgtoeslag-berekenen/'],
    ['Huurtoeslag', maxInkomen(huurtoeslag, { kaleHuur: 700, leeftijd: 35, personen: partner ? 2 : 1, partner, jaar: HJ }), '/huurtoeslag-berekenen/'],
    ['Kindgebonden budget', maxInkomen(kindgebondenBudget, { kinderen: [5], partner, jaar: KJ }), '/kindgebonden-budget-berekenen/'],
    ['Kinderopvangtoeslag', 0, '/kinderopvangtoeslag-berekenen/'],
  ]]), `Ongeveer, met de officiële bedragen van ${HJ}. Huurtoeslag bij een kale huur van ${euro(700)}, kindgebonden budget bij één kind jonger dan 12.`)}
<h2>Zorgtoeslag</h2>
${tabel(['', `Maximaal toetsingsinkomen ${HJ}`, `${HJ - 1}`], [['Alleenstaand', euro(maxInkomenZorg(HJ, false)), euro(Z.maxInkomenAlleen)], ['Met toeslagpartner', euro(maxInkomenZorg(HJ, true)), euro(Z.maxInkomenPartner)]])}
<h2>Huurtoeslag ${HJ}</h2>
<p>Voor huurtoeslag is er geen vaste grens meer: die hangt af van je huur.</p>
${huurtoeslagGrensTabel('nl', HJ)}
<h2>Kindgebonden budget ${KJ}</h2>
${KJ < HJ ? `<p class="subtiel">De bedragen voor het kindgebonden budget ${HJ} zijn nog niet officieel gepubliceerd. Deze grenzen gelden voor ${KJ}.</p>` : ''}
${kgbGrensTabel('nl', KJ)}
<h2>Kinderopvangtoeslag en kinderbijslag</h2>
<p>Voor kinderopvangtoeslag en kinderbijslag is er <strong>geen</strong> inkomensgrens. Bij kinderopvangtoeslag krijg je met een hoger inkomen wel een lager percentage vergoed.</p>
${afbouwTabel(tabel)}
${alleCheckLink}`,
    faq: [
      [`Wat is de inkomensgrens voor zorgtoeslag in ${HJ}?`, `${euro(maxInkomenZorg(HJ, false))} voor alleenstaanden en ${euro(maxInkomenZorg(HJ, true))} voor partners samen. In ${HJ - 1} was dat ${euro(Z.maxInkomenAlleen)} en ${euro(Z.maxInkomenPartner)}.`],
      [`Tot welk inkomen krijg je kindgebonden budget met 2 kinderen?`, `In ${KJ} met toeslagpartner tot ongeveer ${euro(maxInkomen(kindgebondenBudget, { kinderen: [5, 5], partner: true, jaar: KJ }))}, als alleenstaande ouder tot ongeveer ${euro(maxInkomen(kindgebondenBudget, { kinderen: [5, 5], jaar: KJ }))} (kinderen jonger dan 12).`],
    ],
  },
  {
    slug: '/vermogensgrens-toeslagen/',
    kort: `Vermogensgrenzen ${HJ}`,
    script: ['vermogenscheck-app.js'],
    title: `Vermogensgrens toeslagen ${HJ}: hoeveel spaargeld mag?`,
    description: `Hoeveel spaargeld mag je hebben voor toeslagen in ${HJ}? Zorgtoeslag ${euro(ZV.vermogensgrensAlleen)} (samen ${euro(ZV.vermogensgrensPartner)}), huurtoeslag ${euro(HN.vermogensgrensPerPersoon)} per persoon. Ook de grenzen van ${HJ - 1}.`,
    h1: `Vermogensgrenzen toeslagen ${HJ}`,
    intro: `Heb je op 1 januari te veel spaargeld of beleggingen, dan krijg je dat hele jaar geen toeslag. Dit zijn de officiële grenzen voor ${HJ}, met die van ${HJ - 1} ernaast.`,
    body: () => `
${tabel(['Toeslag', `${HJ}: alleenstaand`, `${HJ}: met toeslagpartner`, `${HJ - 1}: alleenstaand`], [
  ['Zorgtoeslag', euro(ZV.vermogensgrensAlleen), euro(ZV.vermogensgrensPartner), euro(Z.vermogensgrensAlleen)],
  ['Huurtoeslag', euro(HN.vermogensgrensPerPersoon), euro(HN.vermogensgrensPerPersoon * 2), euro(H.vermogensgrensPerPersoon)],
  ['Kindgebonden budget', euro(KV.vermogensgrensAlleen), euro(KV.vermogensgrensPartner), euro(K.vermogensgrensAlleen)],
  ['Kinderopvangtoeslag', 'geen grens', 'geen grens', 'geen grens'],
  ['Kinderbijslag', 'geen grens', 'geen grens', 'geen grens'],
])}
<p><strong>Woont er een huisgenoot of volwassen kind bij je?</strong> Voor huurtoeslag heeft elke medebewoner een eigen grens van ${euro(HN.vermogensgrensPerPersoon)}. Heeft een van hen meer, dan krijg je geen huurtoeslag. Voor de andere toeslagen telt hun vermogen niet mee.</p>
${ZV.vermogensgrensAlleen < Z.vermogensgrensAlleen ? `<p class="let-op"><strong>Let op: de grens voor zorgtoeslag en kindgebonden budget is in ${HJ} lager dan in ${HJ - 1}.</strong> Had je op 1 januari ${HJ} meer dan ${euro(ZV.vermogensgrensAlleen)} (samen ${euro(ZV.vermogensgrensPartner)})? Dan krijg je in ${HJ} geen zorgtoeslag meer, ook al kreeg je die in ${HJ - 1} wel. Stop je toeslag dan zelf in Mijn toeslagen, anders moet je hem later terugbetalen.</p>` : ''}
<section class="helder-blok" data-vermogenscheck aria-labelledby="vc-kop">
<h2 id="vc-kop">Check je vermogen in 1 minuut</h2>
<p>Vul je vermogen op 1 januari in: spaargeld, beleggingen en een tweede huis, min je schulden. Van jou en je toeslagpartner samen. Je eigen woning telt niet mee. Wat je invult, blijft op je apparaat.</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="vc-vermogen">Vermogen op 1 januari (€)</label><input id="vc-vermogen" name="vermogen" inputmode="decimal" autocomplete="off" required placeholder="bijv. 25.000"><small>Bij je bank en in je belastingaangifte (box 3).</small></div>
<fieldset class="mb-veld"><legend>Heb je een toeslagpartner?</legend><div class="keuze">
<input type="radio" id="vc-p-nee" name="partner" value="nee" checked><label for="vc-p-nee">Nee</label>
<input type="radio" id="vc-p-ja" name="partner" value="ja"><label for="vc-p-ja">Ja</label></div></fieldset>
<fieldset class="mb-veld"><legend>Voor welk jaar?</legend><div class="keuze">
<input type="radio" id="vc-j-nu" name="jaar" value="${HJ}" checked><label for="vc-j-nu">${HJ}</label>
<input type="radio" id="vc-j-vorig" name="jaar" value="${HJ - 1}"><label for="vc-j-vorig">${HJ - 1}</label></div></fieldset>
</div>
<p><button class="knop" type="submit">Check mijn vermogen</button></p>
</form>
<div data-vc-uitkomst aria-live="polite"></div>
</section>
<p class="subtiel">Voor ${HJ + 1} zijn nog geen officiële vermogensgrenzen bekend. Zodra Dienst Toeslagen ze publiceert, staan ze hier; we controleren dat elke dag.</p>
${HJ === 2027 ? `<h2 id="plan-2028">Plan voor 2028: lagere grens voor zorgtoeslag</h2>
<p>Het kabinet wil dat je vanaf 1 januari 2028 minder spaargeld mag hebben voor zorgtoeslag. <strong>Dit is nog geen wet.</strong> De Tweede en Eerste Kamer moeten het eerst goedkeuren.</p>
${tabel(['Zorgtoeslag', 'Nu, in 2027', 'Plan voor 2028'], [
  ['Alleenstaand', euro(ZV.vermogensgrensAlleen), euro(PLAN_2028.alleen)],
  ['Met toeslagpartner', euro(ZV.vermogensgrensPartner), euro(PLAN_2028.partner)],
])}
<p>De bedragen voor 2028 worden nog een keer aangepast aan de prijzen. Het kabinet verwacht dat ongeveer 200.000 huishoudens hierdoor geen zorgtoeslag meer krijgen. Voor huurtoeslag en kindgebonden budget verandert dit plan niets.</p>
<p>Je hoeft nu niets te doen: in 2027 gelden de grenzen bovenaan deze pagina. Gaat het plan door, dan telt je vermogen op 1 januari 2028.</p>
<p class="bron">Bron: <a href="https://zoek.officielebekendmakingen.nl/kst-1286368.html" rel="noopener">voorstel van wet</a> en <a href="https://zoek.officielebekendmakingen.nl/kst-1286372.html" rel="noopener">toelichting</a>, Kamerstuk 37 102, 17 december 2026.</p>` : ''}
<h2>Wat telt als vermogen?</h2>
<p>Dienst Toeslagen kijkt naar je vermogen in box 3 op <strong>1 januari</strong>: spaargeld, beleggingen, een tweede huis en andere bezittingen, min je schulden. Je eigen woning waarin je woont telt niet mee. Er geldt een drempel voor schulden: kleine schulden mag je niet aftrekken. Het vermogen van je kinderen onder de 18 telt bij jou mee.</p>
<p class="let-op">Zit je vermogen op 1 januari boven de grens, dan heb je dat <strong>hele jaar</strong> geen recht op die toeslag. Ook niet als je later in het jaar minder hebt.</p>
<p class="bron">Bronnen: Belastingdienst, maximaal vermogen voor <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag" rel="noopener">zorgtoeslag</a>, <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/content/maximaal-vermogen-huurtoeslag" rel="noopener">huurtoeslag</a> en <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/kindgebonden-budget/content/maximaal-vermogen-kindgebonden-budget" rel="noopener">kindgebonden budget</a>. Automatisch gecontroleerd.</p>
${voorVermogen()}
${alleCheckLink}`,
    faq: [
      [`Hoeveel spaargeld mag je hebben voor zorgtoeslag in ${HJ}?`, `${euro(ZV.vermogensgrensAlleen)} als je alleen bent, ${euro(ZV.vermogensgrensPartner)} samen met je toeslagpartner. Het gaat om je vermogen op 1 januari ${HJ}.${ZV.vermogensgrensAlleen < Z.vermogensgrensAlleen ? ` In ${HJ - 1} was dat nog ${euro(Z.vermogensgrensAlleen)}.` : ''}`],
      [`Hoeveel spaargeld mag je hebben voor huurtoeslag in ${HJ}?`, `${euro(HN.vermogensgrensPerPersoon)} per persoon, ${euro(HN.vermogensgrensPerPersoon * 2)} samen met je toeslagpartner. Elke andere medebewoner mag zelf ook niet meer dan ${euro(HN.vermogensgrensPerPersoon)} hebben.`],
      [`Wat moet ik doen als mijn vermogen in ${HJ} boven de grens zit?`, `Stop die toeslag zelf in Mijn toeslagen of de app Toeslagen. Krijg je hem toch, dan moet je hem na afloop van het jaar terugbetalen.`],
      ...(HJ === 2027 ? [['Gaat de vermogensgrens voor zorgtoeslag in 2028 omlaag?', `Dat wil het kabinet: naar ${euro(PLAN_2028.alleen)} als je alleen bent en ${euro(PLAN_2028.partner)} samen. Het is een wetsvoorstel van 17 december 2026. De Tweede en Eerste Kamer moeten het nog goedkeuren. <a href="/vermogensgrens-toeslagen/#plan-2028">Lees wat er verandert</a>.`]] : []),
      ['Telt mijn auto mee als vermogen?', 'Een auto voor eigen gebruik telt meestal niet mee als vermogen in box 3.'],
    ],
  },
  {
    slug: '/toeslagpartner/',
    kort: 'Toeslagpartner',
    title: 'Wie is mijn toeslagpartner? De nieuwe regels van 2027',
    description: 'Vanaf 1 januari 2027 ben je minder snel toeslagpartner. Lees wanneer iemand meetelt, wat er is veranderd en wat dat met je toeslag doet.',
    h1: 'Wie is je toeslagpartner?',
    intro: 'Van je toeslagpartner tellen het inkomen en vermogen mee. Dat bepaalt voor een groot deel hoeveel toeslag je krijgt. Vanaf 2027 zijn de regels eenvoudiger.',
    body: () => `
<h2>Je bent altijd toeslagpartners als je:</h2>
<ul>
<li>getrouwd bent, of</li>
<li>een geregistreerd partnerschap hebt.</li>
</ul>
<h2>Als je samenwoont zonder te trouwen</h2>
<p>Staan jullie op hetzelfde adres en zijn jullie allebei 18 jaar of ouder? Dan ben je toeslagpartners als een van deze dingen klopt:</p>
<ul>
<li>Jullie hebben een samenlevingscontract bij de notaris.</li>
<li>Jullie hebben samen een kind, of een van jullie heeft het kind van de ander erkend.</li>
<li>Een van jullie is partner voor de pensioenregeling van de ander.</li>
<li>Jullie hebben samen een koopwoning en wonen daar allebei.</li>
</ul>
<p>Klopt geen van deze dingen? Dan zijn jullie geen toeslagpartners, ook niet als je een relatie hebt. Je kunt maar één toeslagpartner hebben.</p>
<p><a class="knop" href="/samenwonen-toeslagen/">Reken uit wat samenwonen met je toeslag doet</a></p>
<h2 id="nieuw-2027">Wat is er veranderd in 2027?</h2>
<p>Twee regels zijn vervallen. Tot en met 2026 was je ook toeslagpartners als:</p>
<ul>
<li>je met een andere volwassene samenwoonde en een van jullie een minderjarig kind had op dat adres;</li>
<li>jullie het jaar ervoor al toeslagpartners waren.</li>
</ul>
<p>Was dat bij jou de enige reden? Dan telt vanaf 1 januari 2027 alleen nog je eigen inkomen en vermogen mee voor zorgtoeslag, kindgebonden budget en kinderopvangtoeslag. Veel mensen krijgen daardoor <strong>meer toeslag, of voor het eerst</strong>. Dienst Toeslagen stuurde eind november een brief als dit voor jou geldt. Woon je bijvoorbeeld als alleenstaande ouder bij een vriend, broer of nieuwe partner in? <a href="/#check">Doe de check dan opnieuw</a>, zonder toeslagpartner.</p>
<h2>Vanaf wanneer tel je mee?</h2>
<p>Vanaf de 1e van de maand nadat je situatie is veranderd. Trouw je op 14 mei 2027, dan ben je vanaf 1 juni 2027 toeslagpartners. Voor de huurtoeslag telt je partner pas mee als jullie op hetzelfde adres staan ingeschreven. Het vermogen van je partner telt pas mee vanaf 1 januari van het volgende jaar.</p>
<h2>Huisgenoot of medebewoner</h2>
<p>Woon je met iemand samen die geen toeslagpartner is, zoals een volwassen kind of een huisgenoot? Dan is die persoon een <strong>medebewoner</strong>. Voor de huurtoeslag tellen het inkomen en vermogen van medebewoners wel mee. Voor de andere toeslagen niet.</p>
<p class="let-op">Twijfel je? Kijk in Mijn toeslagen of bel gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Een verkeerde partner is een van de meest voorkomende redenen om later te moeten terugbetalen.</p>
<p class="bron">Bronnen: <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/toeslagpartner" rel="noopener">Dienst Toeslagen, toeslagpartner</a> · <a href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/berichten/nieuws/toeslagen/regels-toeslagpartners-eenvoudiger-vanaf-1-januari-2027" rel="noopener">Dienst Toeslagen, regels eenvoudiger vanaf 2027</a> · <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/vanaf-welk-moment-zijn-wij-toeslagpartners" rel="noopener">vanaf welk moment</a> (gecontroleerd op 25 december 2026).</p>`,
    faq: [
      ['Is mijn vriend of vriendin mijn toeslagpartner?', 'Alleen als jullie getrouwd of geregistreerd partner zijn, of samenwonen en een samenlevingscontract, een kind samen, een koopwoning samen of een partnerpensioen hebben. Alleen samenwonen is niet genoeg.'],
      ['Wat verandert er in 2027 voor toeslagpartners?', 'Je bent geen toeslagpartners meer alleen omdat er een minderjarig kind op jullie adres staat, of omdat jullie dat vorig jaar al waren. Daardoor telt voor meer mensen alleen het eigen inkomen mee.'],
      ['Kan ik kiezen of iemand mijn toeslagpartner is?', 'Nee, het volgt uit de regels. Zonder trouwen, samenlevingscontract, kind samen, koopwoning samen of partnerpensioen ben je geen toeslagpartners.'],
      ['Is mijn huisgenoot, broer of zus mijn toeslagpartner?', 'Meestal niet. Alleen als een van de situaties op deze pagina klopt, bijvoorbeeld als jullie samen een koopwoning hebben. Voor de huurtoeslag telt een huisgenoot wel mee als medebewoner.'],
    ],
  },
  {
    slug: '/toeslagen-aanvragen/',
    kort: 'Toeslagen aanvragen',
    get title() { return `Toeslagen aanvragen ${HJ}, of alsnog over ${new Date().getFullYear() - 1}`; },
    get description() { const j = new Date().getFullYear() - 1; return `Zo vraag je toeslag aan voor ${HJ}, in 5 stappen. Zorgtoeslag of huurtoeslag over ${j} gemist? Dat kun je nog aanvragen tot en met ${aanvraagTot(j)}.`; },
    h1: 'Toeslagen aanvragen: zo werkt het',
    intro: 'Toeslagen vraag je aan bij Dienst Toeslagen, online met je DigiD. Met dit stappenplan ben je in 15 minuten klaar.',
    body: () => `
${laatsteKans()}<h2>Wat heb je nodig?</h2>
<ul>
<li>Je DigiD (met sms-controle of de DigiD-app).</li>
<li>Een schatting van je inkomen voor dit jaar (en dat van je toeslagpartner). <a href="/toetsingsinkomen/">Bereken je toetsingsinkomen</a>.</li>
<li>Een Nederlands bankrekeningnummer op jouw naam.</li>
<li>Voor huurtoeslag: je kale huur en de gegevens van je medebewoners.</li>
<li>Voor kinderopvangtoeslag: het registratienummer (LRK) van de opvang, de uurprijs en het aantal uren.</li>
</ul>
<h2>Stappenplan</h2>
<ol>
<li>Reken eerst uit waar je recht op hebt met de <a href="/#check">toeslagen-check</a>.</li>
<li>Ga naar <a href="https://www.toeslagen.nl" rel="noopener">toeslagen.nl</a> en log in bij Mijn toeslagen.</li>
<li>Kies 'Toeslag aanvragen' en vul je gegevens in.</li>
<li>Controleer je gegevens en verstuur de aanvraag.</li>
<li>Je krijgt een brief (beschikking) met de hoogte van je voorschot. Daarna wordt het elke maand uitbetaald. Snap je de brief niet? <a href="/brief-uitleggen/">Laat hem uitleggen</a>.</li>
</ol>
<h2>Wanneer krijg je het geld?</h2>
<p>Dienst Toeslagen betaalt het voorschot elke maand, meestal rond de 20e van de maand. Na afloop van het jaar, als je inkomen definitief bekend is, wordt je toeslag definitief berekend. Heb je te weinig gekregen, dan krijg je bij. Te veel gekregen? Dan moet je terugbetalen.</p>
<p>Alle data staan op <a href="/uitbetaaldatum-toeslagen/">wanneer wordt je toeslag uitbetaald</a>.</p>
<h2 id="terug">Toeslag over ${new Date().getFullYear() - 1} alsnog aanvragen: tot wanneer kan dat?</h2>
<p>Zorgtoeslag, huurtoeslag en kindgebonden budget kun je tot en met 31 december van het jaar erna aanvragen. Je krijgt dan alsnog het hele jaar, ook als je de toeslag nooit eerder had. Zorgtoeslag en huurtoeslag krijg je niet automatisch: je vraagt ze zelf aan.</p>
${tabel(['Toeslag over', 'Aanvragen kan tot en met'], [new Date().getFullYear() - 1, new Date().getFullYear()].map((j) => [String(j), aanvraagTot(j)]), 'Uiterste datum voor zorgtoeslag, huurtoeslag en kindgebonden budget')}
<ul>
<li><strong>Kinderopvangtoeslag:</strong> binnen 3 maanden na de start van de opvang. Begint de opvang op 1 mei, dan moet je aanvraag er uiterlijk 31 juli zijn.</li>
<li><strong>Uitstel voor je belastingaangifte?</strong> Dan heb je langer de tijd: tot de datum waarop je uitstel afloopt.</li>
</ul>
<p>Het jaar ${new Date().getFullYear() - 1} is voorbij, dus je weet wat je toen verdiende. De kans dat je later moet terugbetalen is dan klein. Maak voor dat jaar de <a href="https://www.belastingdienst.nl/rekenhulpen/toeslagen/" rel="noopener">proefberekening van Dienst Toeslagen</a>, en vraag de toeslag aan in <a href="https://www.toeslagen.nl" rel="noopener">Mijn toeslagen</a>.</p>
<p class="bron">Bron: <a href="${AANVRAGEN_BRON}" rel="noopener">Dienst Toeslagen, tot wanneer kan ik een toeslag aanvragen?</a>, <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/hoe-moet-ik-zorgtoeslag-aanvragen" rel="noopener">hoe moet ik zorgtoeslag aanvragen?</a> en <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/huurtoeslag/content/hoe-moet-ik-huurtoeslag-aanvragen" rel="noopener">hoe moet ik huurtoeslag aanvragen?</a> (gecontroleerd op 26 december 2026).</p>`,
    faq: [
      ['Kan ik toeslagen aanvragen zonder DigiD?', 'Je kunt een machtiging geven aan iemand anders, bijvoorbeeld een familielid of hulpverlener, of hulp vragen bij een Informatiepunt Digitale Overheid in de bibliotheek.'],
      ['Wordt zorgtoeslag of huurtoeslag automatisch uitbetaald?', 'Nee. Zorgtoeslag en huurtoeslag vraag je zelf aan in Mijn toeslagen. Vraag je niets aan, dan krijg je ook niets, zelfs als je er recht op hebt.'],
      ['Loop ik zorgtoeslag of huurtoeslag mis?', `Doe de toeslagen-check op ToeslagBuddy. Je ziet dan op welke toeslagen je recht hebt. Krijg je er een nog niet? Vraag hem aan in Mijn toeslagen. Over ${new Date().getFullYear() - 1} kan dat nog tot en met ${aanvraagTot(new Date().getFullYear() - 1)}.`],
      ['Kan ik met terugwerkende kracht toeslag aanvragen?', `Ja. Zorgtoeslag, huurtoeslag en kindgebonden budget over ${new Date().getFullYear() - 1} kun je nog aanvragen tot en met ${aanvraagTot(new Date().getFullYear() - 1)}. Over ${new Date().getFullYear()} kan het tot en met ${aanvraagTot(new Date().getFullYear())}.`],
      ...netVoorbij(),
    ],
  },
  {
    slug: '/toeslag-terugbetalen/',
    kort: 'Terugbetalen voorkomen',
    title: 'Toeslag terugbetalen? Zo voorkom je het',
    description: 'Waarom moet je toeslag terugbetalen en hoe voorkom je het? Tips om je voorschot goed in te stellen, en wat je kunt doen als je moet terugbetalen.',
    h1: 'Toeslag terugbetalen voorkomen',
    intro: 'Een terugvordering van honderden of duizenden euro’s is een flinke klap. Met deze tips voorkom je het.',
    body: () => `
<h2>Waarom moet je terugbetalen?</h2>
<p>Je toeslag is een voorschot op basis van een schatting. Klopt die schatting achteraf niet, dan wordt het bedrag aangepast. De meest voorkomende oorzaken:</p>
<ul>
<li>Je inkomen was hoger dan je had doorgegeven (loonsverhoging, bonus, nieuwe baan, afstuderen).</li>
<li>Je kreeg een toeslagpartner of je partnerschap eindigde.</li>
<li>Er kwam een medebewoner bij met eigen inkomen (huurtoeslag).</li>
<li>Je vermogen was op 1 januari hoger dan de grens.</li>
<li>Je kinderopvanguren of uurprijs veranderden.</li>
</ul>
<h2>5 tips om terugbetalen te voorkomen</h2>
<ol>
<li><strong>Geef veranderingen binnen 4 weken door</strong> via Mijn toeslagen of de app Toeslagen.</li>
<li><strong>Schat je inkomen liever iets te hoog.</strong> Te weinig gekregen krijg je later alsnog.</li>
<li><strong>Check je voorschot elk jaar in januari</strong>, als de nieuwe bedragen ingaan.</li>
<li><strong>Controleer je vermogen op 1 januari</strong>, vooral na een erfenis of verkoop van een huis.</li>
<li><strong>Reken na met ToeslagBuddy</strong> als je situatie verandert.</li>
</ol>
<h2>Moet je toch terugbetalen?</h2>
<p>Je mag in één keer betalen, of in delen in maximaal 24 maanden. Daarvoor hoef je niet te bellen: betaal het eerste maandbedrag vóór de datum in de brief. Over wat nog openstaat, betaal je sinds 1 januari 2026 rente (4,3% per jaar). Lukt 24 maanden niet, omdat je dan te weinig overhoudt om van te leven? Vraag dan een persoonlijke betalingsregeling aan. Klopt de definitieve berekening niet? Maak bezwaar binnen 6 weken na de datum op de brief.</p>
${briefBuddyBlok({ kop: 'Brief over terugbetalen gekregen?', tekst: 'BriefBuddy legt je brief uit en maakt je bezwaar als het bedrag niet klopt. Betalen in delen? <a href="/brief-van-toeslagen/#regeling">Reken je betalingsregeling uit</a>.', wat: 'klopt', maak: 'Maak je bezwaarbrief' })}
<h2 id="affaire">Gedupeerd door de toeslagenaffaire?</h2>
<p>Voor ouders die gedupeerd zijn door de toeslagenaffaire (kinderopvangtoeslagaffaire) is er een eigen, officiële route. Die loopt via de Uitvoeringsorganisatie Herstel Toeslagen (UHT), niet via ToeslagBuddy.</p>
<ul>
<li><strong>Aanmelden als ouder kan niet meer.</strong> Dat kon tot en met 31 december 2023.</li>
<li><strong>Heb je je op tijd aangemeld?</strong> Stel je vraag aan de UHT, via <a href="https://herstel.toeslagen.nl/" rel="noopener">herstel.toeslagen.nl</a>.</li>
<li><strong>Erkend als gedupeerde ouder?</strong> Dan heb je recht op herstel, zoals een compensatie van € 30.000 en kwijtschelding van schulden aan de overheid. Je gemeente kan ook helpen, bijvoorbeeld bij schulden, wonen of zorg.</li>
<li><strong>Praten met andere ouders?</strong> Bel Lotgenotencontact: <a href="tel:0304420000">030 44 20 000</a> (kies optie 1).</li>
</ul>
<p class="bron">Bron: <a href="https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/kinderopvangtoeslag/ik-ben-ook-gedupeerd-door-kinderopvangtoeslag.-met-wie-kan-ik-contact-opnemen" rel="noopener">Rijksoverheid, met wie kan ik contact opnemen als gedupeerde ouder?</a> en <a href="https://www.rijksoverheid.nl/themas/familie-zorg-en-gezondheid/jeugdbescherming/hulp-ouders-toeslagenaffaire-uithuisgeplaatst-kind" rel="noopener">hulp voor gedupeerde ouders</a> (gecontroleerd op 26 december 2026).</p>`,
    faq: [
      ['Hoe lang heb ik om een toeslag terug te betalen?', 'Je mag in delen terugbetalen, in maximaal 24 maanden. Houd je dan te weinig over om van te leven, vraag dan een persoonlijke betalingsregeling aan.'],
      ['Kan ik mij nog aanmelden als gedupeerde ouder van de toeslagenaffaire?', 'Nee, aanmelden kon tot en met 31 december 2023. Heb je je toen aangemeld of heb je vragen? Neem contact op met de Uitvoeringsorganisatie Herstel Toeslagen (UHT), via herstel.toeslagen.nl.'],
      ['Moet ik rente betalen over een terugvordering?', 'Ja, als je in delen terugbetaalt. Sinds 1 januari 2026 is de invorderingsrente 4,3% per jaar over het bedrag dat nog openstaat. Betaal je in één keer en op tijd, dan betaal je geen rente.'],
    ],
  },
  {
    slug: '/toeslagen-2027/',
    kort: `Toeslagen ${VOLGEND}`,
    title: `Toeslagen ${VOLGEND}: de nieuwe bedragen en wat er verandert`,
    description: `Toeslagen ${VOLGEND}: zorgtoeslag maximaal ${euro(ZORGTOESLAG_2027_ALLEEN[0][1])} (alleen) of ${euro(ZORGTOESLAG_2027_PARTNER[0][1])} (samen) per maand, huurtoeslag tot een huur van ${eur2(H27.maximaleHuurgrens)}. Alle bedragen en wat er verandert.`,
    h1: `Toeslagen ${VOLGEND}: wat verandert er?`,
    intro: `De officiële bedragen voor ${VOLGEND} zijn bekend. Dit verandert er per 1 januari ${VOLGEND} aan de zorgtoeslag, de huurtoeslag, het kindgebonden budget en de kinderopvangtoeslag. Wat nog niet definitief is, staat er duidelijk bij.`,
    body: () => `
<h2>Zorgtoeslag ${VOLGEND}</h2>
<p>De zorgtoeslag is in ${VOLGEND} hoger, omdat ook de zorgpremie stijgt. In ${VOLGEND} krijg je maximaal <strong>${euro(ZORGTOESLAG_2027_ALLEEN[0][1])} per maand</strong> als je alleen bent (in ${JAAR}: ${euro(Math.floor(zorgtoeslag({ inkomen: 0 }).perJaar / 12))}) en <strong>${euro(ZORGTOESLAG_2027_PARTNER[0][1])} per maand</strong> met een toeslagpartner (in ${JAAR}: ${euro(Math.floor(zorgtoeslag({ inkomen: 0, partner: true }).perJaar / 12))}). Zonder toeslagpartner krijg je zorgtoeslag tot een inkomen van ${euro(maxInkomenZorg(VOLGEND, false))}, samen tot ${euro(maxInkomenZorg(VOLGEND, true))}.</p>
${inklap(zorg2027Tabel())}
<h2>Huurtoeslag ${VOLGEND}</h2>
<ul>
<li>Over het deel van je huur boven <strong>${eur2(H27.maximaleHuurgrens)}</strong> krijg je geen huurtoeslag (in ${JAAR}: € 932,93).</li>
<li>Is iedereen in je huis jonger dan 21? Dan is die grens <strong>${eur2(H27.maximaleHuurgrensJong)}</strong> (in ${JAAR}: € 498,20).</li>
<li>Een deel van de huur betaal je altijd zelf: ongeveer <strong>€ ${HUURTOESLAG_2027.eigenDeelOngeveer}</strong> per maand.</li>
</ul>
<p class="bron">Bron: <a href="${BRON_HUURTOESLAG_2027}" rel="noopener">Belastingdienst, hoeveel huurtoeslag</a> en <a href="${H27.bronnen[0][1]}" rel="noopener">Ministerie van VRO, huurtoeslagparameters</a>. Automatisch gecontroleerd op ${datumNL(GECONTROLEERD_2027)}.</p>
<p class="let-op"><strong>Rekenen met ${VOLGEND}:</strong> onze rekenhulpen rekenen met de officiële bedragen van ${VOLGEND}. ${KG27 ? '' : `Voor het kindgebonden budget zijn de bedragen voor ${VOLGEND} nog niet gepubliceerd; daar rekenen we met ${JAAR} en dat staat bij de uitkomst.`}</p>
<h2>Lagere vermogensgrens voor zorgtoeslag en kindgebonden budget</h2>
<p>De vermogensgrens voor zorgtoeslag en kindgebonden budget is in ${VOLGEND} lager. Op 1 januari ${VOLGEND} mag je vermogen niet hoger zijn dan ${euro(Z27.vermogensgrensAlleen)} als je alleen bent, en ${euro(Z27.vermogensgrensPartner)} samen met je toeslagpartner (in ${JAAR}: ${euro(Z.vermogensgrensAlleen)} en ${euro(Z.vermogensgrensPartner)}). Voor huurtoeslag is de grens ${euro(H27.vermogensgrensPerPersoon)} per persoon, ook voor elke huisgenoot. Heb je op 1 januari meer? Stop je toeslag dan meteen in Mijn toeslagen, anders moet je later terugbetalen. <span class="bron">Bron: <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/zorgtoeslag/content/maximaal-vermogen-zorgtoeslag" rel="noopener">Dienst Toeslagen</a></span></p>
<h2>Kinderopvangtoeslag ${VOLGEND}</h2>
<p>De maximale uurprijs die meetelt is in ${VOLGEND} ${eur2(K27.maxUurprijs.dagopvang)} voor dagopvang, ${eur2(K27.maxUurprijs.bso)} voor buitenschoolse opvang en ${eur2(K27.maxUurprijs.gastouder)} voor gastouderopvang. Tot een toetsingsinkomen van ${euro(K27.inkomenMaximaalPercentage)} krijg je ${Math.round(K27.maximaalPercentage * 100)}% vergoed. <a href="/kinderopvangtoeslag-berekenen/">Reken je kinderopvangtoeslag ${VOLGEND} uit</a>. <span class="bron">Bron: <a href="${K27.bronnen[0][1]}" rel="noopener">Rijksoverheid</a></span></p>
${KG27 ? `<h2>Kindgebonden budget ${VOLGEND}</h2>
<p>Je krijgt maximaal <strong>${euro(KG27.bedragPerKind)} per kind per jaar</strong> (in ${JAAR}: ${euro(K.bedragPerKind)}). Is je kind 12 tot en met 15, dan is het ${euro(KG27.bedragPerKind + KG27.extra12tot15)}. Is je kind 16 of 17, dan is het ${euro(KG27.bedragPerKind + KG27.extra16tot17)}. Alleenstaande ouders krijgen er maximaal ${euro(KG27.alleenstaandeOuderkop)} bij (in ${JAAR}: ${euro(K.alleenstaandeOuderkop)}). Je krijgt het hoogste bedrag tot een inkomen van ${euro(KG27.drempelinkomenAlleen)}, of ${euro(KG27.drempelinkomenPartner)} met een toeslagpartner. Daarboven gaat er ${pct(KG27.afbouwpercentage)} van je extra inkomen af. <a href="/kindgebonden-budget-berekenen/">Reken je kindgebonden budget ${VOLGEND} uit</a>. <span class="bron">Bron: <a href="${KG27.bronnen[0][1]}" rel="noopener">Staatscourant</a></span></p>` : ''}
<h2>Kinderbijslag</h2>
<p>Vanaf 1 januari ${VOLGEND} krijg je per kwartaal <strong>${e2(B.jaren[VOLGEND].tot6)}</strong> voor een kind tot en met 5 jaar, <strong>${e2(B.jaren[VOLGEND].tot12)}</strong> voor een kind van 6 tot en met 11 jaar en <strong>${e2(B.jaren[VOLGEND].tot18)}</strong> voor een kind van 12 tot en met 17 jaar. Je krijgt dit voor het eerst op ${B.betaaldagen.dagen[1][0]}. <a href="/kinderbijslag-berekenen/">Reken je kinderbijslag ${VOLGEND} uit</a>. <span class="bron">Bron: <a href="${B.bronnen[0][1]}" rel="noopener">Staatscourant</a></span></p>
<p>Er lag een plan om de kinderbijslag extra te verhogen en het kindgebonden budget te verlagen. Dat plan gaat voorlopig niet door: het kabinet werkt aan een nieuw voorstel. <span class="bron">Bron: <a href="https://zoek.officielebekendmakingen.nl/kst-36923-9.html" rel="noopener">brief van de minister aan de Tweede Kamer, 18 september 2026</a></span></p>
<h2>Wie is je toeslagpartner in ${VOLGEND}?</h2>
<p>Woon je met iemand samen en staat er een minderjarig kind van een van jullie op je adres? Vanaf 1 januari 2027 ben je daardoor geen toeslagpartners meer. Je kunt nog wel om een andere reden toeslagpartners zijn. <a href="/toeslagpartner/">Kijk wie jouw toeslagpartner is</a>. <span class="bron">Bron: <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen-2027/topics/veranderingen-toeslagen-2027" rel="noopener">Dienst Toeslagen</a></span></p>
<h2>Belangrijke data</h2>
${tabel(['Wanneer', 'Wat'], [
  ['12 november', 'Zorgverzekeraars maken premies bekend; overstappen kan tot en met 31 december'],
  ['Eind november en begin december', `Officiële bedragen van de toeslagen voor ${VOLGEND} gepubliceerd`],
  ['Begin december', `Brief met je voorschot voor ${VOLGEND}. Snap je hem niet? <a href="/brief-uitleggen/">Laat BriefBuddy hem uitleggen</a>`],
  [`1 januari ${VOLGEND}`, 'Nieuwe bedragen gaan in; peildatum voor je vermogen'],
])}
${alleCheckLink}
${partnerBlok('energie', 'toeslagen-2027')}`,
    faq: [
      [`Hoeveel zorgtoeslag krijg ik in ${VOLGEND}?`, `Maximaal € ${ZORGTOESLAG_2027_ALLEEN[0][1]} per maand als je alleen bent en € ${ZORGTOESLAG_2027_PARTNER[0][1]} met een toeslagpartner. Hoeveel jij krijgt, hangt af van je inkomen: zie de officiële tabel op deze pagina.`],
      [`Wat is de maximale huur voor huurtoeslag in ${VOLGEND}?`, 'Over het deel van je huur boven € 959,71 krijg je geen huurtoeslag. Is iedereen in je huis jonger dan 21, dan is die grens € 517,14.'],
      [`Wanneer zijn de toeslagbedragen voor ${VOLGEND} bekend?`, `De bedragen voor zorgtoeslag, huurtoeslag${KG27 ? ', kindgebonden budget' : ''}, kinderopvangtoeslag en kinderbijslag in ${VOLGEND} zijn bekend. Je vindt ze op deze pagina. In december kreeg je een brief met je nieuwe voorschot.`],
    ],
  },
  {
    slug: '/beheer/',
    kort: 'Beheer',
    noindex: true,
    pro: true,
    beheer: true,
    title: 'Beheer – ToeslagBuddy',
    description: 'Beheeromgeving van ToeslagBuddy: proeven, abonnementen en berichten.',
    h1: 'Beheer',
    intro: 'Alleen voor beheerders. Inloggen gaat met een code per e-mail én een code uit je authenticator-app.',
    script: ['beheer.js'],
    body: () => `
<div data-beheer>
<p data-beheer-laden class="subtiel">Laden…</p>
<div class="let-op" data-beheer-demo hidden><strong>Demo-modus:</strong> voorbeeldgegevens in deze browser. De code is altijd 123456.</div>
<p class="formulier-status" data-beheer-status role="status" aria-live="polite"></p>

<section data-beheer-scherm="niet-actief" hidden>
<p class="let-op">Supabase is nog niet ingesteld. Volg het stappenplan in <code>docs/pro-accounts.md</code>. Bekijk intussen de <a href="/beheer/?demo=1">demo</a>.</p>
</section>

<section data-beheer-scherm="inloggen" hidden>
<h2>Stap 1: inloggen met een code per e-mail</h2>
<form class="aanvraag smal" data-beheer-email novalidate>
<div class="veld"><label for="bh-mail">E-mailadres</label><input id="bh-mail" name="email" type="email" required autocomplete="email"></div>
<button class="knop" type="submit">Stuur code</button>
</form>
<form class="aanvraag smal" data-beheer-code hidden novalidate>
<div class="veld"><label for="bh-code">Code uit de e-mail (6 cijfers)</label><input id="bh-code" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
<button class="knop" type="submit">Inloggen</button>
</form>
</section>

<section data-beheer-scherm="mfa-inschrijven" hidden>
<h2>Stap 2: authenticator-app koppelen</h2>
<p>Scan de QR-code met je authenticator-app (bijvoorbeeld die van je wachtwoordkluis) of typ de sleutel over. Bewaar de sleutel ook in je wachtwoordkluis: raak je je telefoon kwijt, dan heb je hem nodig (zie docs/pro-accounts.md).</p>
<p><img data-beheer-qr alt="QR-code om je authenticator-app te koppelen" width="200" height="200" hidden></p>
<p>Sleutel: <code data-beheer-geheim></code></p>
<form class="aanvraag smal" data-beheer-mfa-inschrijven novalidate>
<div class="veld"><label for="bh-mfa1">Code uit je authenticator-app</label><input id="bh-mfa1" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
<button class="knop" type="submit">Koppelen</button>
</form>
</section>

<section data-beheer-scherm="mfa" hidden>
<h2>Stap 2: code uit je authenticator-app</h2>
<form class="aanvraag smal" data-beheer-mfa novalidate>
<div class="veld"><label for="bh-mfa2">Code uit je authenticator-app</label><input id="bh-mfa2" name="code" inputmode="numeric" autocomplete="one-time-code" maxlength="6" required></div>
<button class="knop" type="submit">Controleren</button>
</form>
</section>

<section data-beheer-scherm="geen-toegang" hidden>
<p class="let-op">Dit account heeft geen beheerdersrechten.</p>
<p><button type="button" class="knop-licht" data-beheer-uitloggen>Uitloggen</button></p>
</section>

<section data-beheer-scherm="dashboard" hidden>
<div class="pro-balk"><p class="pro-welkom">Ingelogd als <strong data-beheer-wie></strong></p>
<p class="pro-knoppen"><button type="button" class="knop-licht" data-beheer-vernieuwen>Vernieuwen</button> <button type="button" class="knop-licht" data-beheer-uitloggen>Uitloggen</button></p></div>
<h2>Noodstop en post</h2>
<p class="subtiel">Berichten die de agents zelf sturen aan redacties die om nieuws vragen, en wat er terugkomt. Met de noodstop stopt alles meteen.</p>
<div data-beheer-post></div>
<h2>Controleur</h2>
<p class="subtiel">Kijkt elk uur los van de agents of alles klopt. De agents kunnen een bevinding niet wijzigen of wissen. Bij iets ernstigs stopt hij de mail of de agents zelf, en krijg jij bericht.</p>
<div data-beheer-controle></div>
<h2>Agents</h2>
<p class="subtiel">Wat de AI-agents vonden en wat jij deze week doet. Bel of schrijf alleen; mail een organisatie pas als die daar ja op zei.</p>
<div data-beheer-agents></div>
<h2>Cijfers</h2>
<div class="tegels" data-beheer-tegels></div>
<h2>Controles per week</h2>
<div data-beheer-weken></div>
<h2>Overeenkomst voor kantoren</h2>
<p class="subtiel">Kantoren zetten gegevens van cliënten in het CRM. Daarvoor eist de privacywet een overeenkomst. Je tekent hem één keer, daarna loopt elke aanmelding vanzelf.</p>
<div data-beheer-overeenkomst></div>
<h2>Organisaties</h2>
<p class="subtiel">Verleng een proef tot een pilot van 30 dagen, of zet het abonnement op actief (vergt een KvK-nummer) of opgezegd. Elke actie komt in het auditlog.</p>
<div data-beheer-organisaties></div>
<h2>Berichten</h2>
<p class="subtiel">Berichten van de formulieren, de laatste 200. Na 90 dagen worden ze gewist. “Niet doorgestuurd” betekent dat de mail nog niet is verstuurd; de server probeert het elk kwartier opnieuw.</p>
<div data-beheer-berichten></div>
<h2>Beoordelingen</h2>
<p class="subtiel">Teksten die wachten staan bovenaan. Verbergen haalt alleen de tekst weg, de score blijft tellen. Verwijder alleen nep en misbruik, nooit kritiek. Wijzigingen staan de volgende ochtend op de site.</p>
<div data-beheer-beoordelingen></div>
</section>
</div>`,
  },

  // ───────────────────────────── ZZP ─────────────────────────────
  {
    slug: '/zzp-toeslagen/',
    kort: 'Toeslagen voor zzp’ers',
    title: `Toeslagen voor zzp'ers – voorkom terugbetalen`,
    description: 'Wisselende winst? Check in 2 minuten of je toeslagvoorschot nog klopt, hoeveel je gaat terugbetalen of bijkrijgen, en welk inkomen je moet opgeven.',
    h1: 'Toeslagbewaker voor zzp’ers',
    intro: 'Als zzp’er schommelt je winst, en daarmee je toeslag. Vul je winst tot nu toe in en zie of je voorschot nog klopt, vóórdat je een terugvordering krijgt.',
    calc: 'zzp',
    script: 'zzp-dashboard.js',
    body: ({ config }) => `
<section id="mijn-overzicht" class="aanvraag" hidden>
<h2>Mijn toeslagbewaker</h2>
<p class="subtiel">Je bewaarde checks staan alleen op dit apparaat. Wij kunnen ze niet zien.</p>
<div data-overzicht></div>
<p class="pro-knoppen"><button type="button" class="knop-licht" data-export>Exporteren</button>
<label class="knop-licht" style="cursor:pointer">Importeren<input type="file" accept="application/json" data-import hidden></label>
<button type="button" class="knop-licht" data-wis>Alles wissen</button></p>
</section>
<h2>Waarom zzp’ers vaak terugbetalen</h2>
<p>Je toeslag is een voorschot op basis van het inkomen dat je aan het begin van het jaar hebt geschat. Loopt je bedrijf beter dan verwacht, dan krijg je te veel en betaal je volgend jaar terug. Loopt het slechter, dan krijg je nu te weinig. Uit onderzoek van het CPB blijkt ook dat zelfstandigen vaker toeslagen laten liggen dan werknemers.</p>
<h2>Hoe rekent de toeslagbewaker?</h2>
<ol>
<li>Je winst tot nu toe wordt doorgetrokken naar een heel jaar (of we gebruiken je eigen schatting).</li>
<li>Daar gaat de zelfstandigenaftrek af (${HJ > JAAR && ZELFSTANDIGENAFTREK[HJ] ? `${euro(ZELFSTANDIGENAFTREK[HJ])} in ${HJ}, ${euro(ZELFSTANDIGENAFTREK[JAAR])} in ${JAAR}` : `${euro(ZZP.zelfstandigenaftrek)} in ${JAAR}`}, als je aan het urencriterium voldoet) en daarna de mkb-winstvrijstelling (${(ZZP.mkbWinstvrijstelling * 100).toLocaleString('nl-NL')}% in 2026${HJ > 2026 ? `; de Belastingdienst noemt nog geen percentage voor ${HJ}, dus daar rekenen we met hetzelfde` : ''}).</li>
<li>Samen met je andere inkomen (en dat van je partner) is dat je verwachte toetsingsinkomen.</li>
<li>We berekenen je toeslagen met dat inkomen én met het inkomen dat nu in Mijn toeslagen staat, en laten het verschil zien.</li>
</ol>
<p class="let-op"><strong>Tip:</strong> doe deze check elke maand. Met de knop “herinnering in mijn agenda” krijg je op de 1e van elke maand een seintje.</p>
${vergelijkerBlok('boekhouden', 'zzp')}
<h2 id="wachtlijst">Binnenkort: automatisch vanuit je boekhouding</h2>
<p>We werken aan een koppeling met boekhoudpakketten zoals Moneybird en e-Boekhouden, zodat je automatisch een seintje krijgt als je voorschot niet meer klopt.</p>
${formulier('zzp-wachtlijst', 'Wachtlijst toeslagbewaker zzp', [['email', 'E-mail', 'email', true, 'email'], ['boekhoudpakket', 'Welk boekhoudpakket gebruik je?', 'text']], 'Zet me op de wachtlijst')}
${voorZzp()}
${alleCheckLink}`,
    faq: [
      ['Telt mijn omzet of mijn winst voor toeslagen?', 'Je winst, na aftrek van de ondernemersaftrek en de mkb-winstvrijstelling. Niet je omzet.'],
      ['Wat als mijn inkomen per maand erg wisselt?', 'Voor toeslagen telt alleen je inkomen over het hele jaar. Een drukke of rustige maand maakt dus niet uit, zolang je jaarschatting klopt.'],
      ['Wanneer moet ik een nieuw inkomen doorgeven?', 'Zodra je verwacht dat je jaarinkomen duidelijk anders uitvalt dan je hebt opgegeven. Hoe eerder, hoe kleiner de terugvordering.'],
    ],
  },

  {
    slug: '/instagram/',
    kort: 'Instagram',
    noindex: true,
    title: 'ToeslagBuddy op Instagram – snel naar je berekening',
    description: 'Vanaf Instagram direct naar de juiste rekenhulp: alle toeslagen, zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag.',
    h1: 'Hoi! Wat wil je uitrekenen?',
    intro: 'Kies hieronder. Gratis, anoniem en zonder DigiD – je gegevens blijven op je telefoon.',
    body: () => `
<div class="kaarten">
<a href="/?utm_source=instagram&utm_medium=bio#check"><strong>Alle toeslagen in één check</strong><span>In 2 minuten je totaalbedrag</span></a>
<a href="/zorgtoeslag-berekenen/?utm_source=instagram&utm_medium=bio"><strong>Zorgtoeslag</strong><span>Tot ${euro(Math.floor(zorgtoeslag({ inkomen: 0 }).perJaar / 12))} per maand</span></a>
<a href="/huurtoeslag-berekenen/?utm_source=instagram&utm_medium=bio"><strong>Huurtoeslag</strong><span>Nieuwe regels ${JAAR}</span></a>
<a href="/kindgebonden-budget-berekenen/?utm_source=instagram&utm_medium=bio"><strong>Kindgebonden budget</strong><span>Ook voor alleenstaande ouders</span></a>
<a href="/kinderopvangtoeslag-berekenen/?utm_source=instagram&utm_medium=bio"><strong>Kinderopvangtoeslag</strong><span>Wat kost opvang netto?</span></a>
<a href="/toeslagen-2027/?utm_source=instagram&utm_medium=bio"><strong>Toeslagen ${VOLGEND}</strong><span>Wat verandert er?</span></a>
<a href="/toeslag-terugbetalen/?utm_source=instagram&utm_medium=bio"><strong>Terugbetalen voorkomen</strong><span>5 tips</span></a>
</div>`,
  },

  {
    slug: '/zorgverzekering-overstappen/',
    kort: `Zorgverzekering ${MOMENT.voor}`,
    title: MOMENT.titel,
    description: `Zorgverzekering 2027: gemiddeld € 173 per maand, eigen risico € 400. Overstappen kan elk jaar tot en met 31 december. Zo bespaar je en houd je je zorgtoeslag.`,
    h1: `Zorgverzekering ${MOMENT.voor}: overstappen en besparen`,
    intro: MOMENT.intro,
    body: ({ config }) => `
<section class="helder-blok" aria-labelledby="zv-nu">
<h2 id="zv-nu">${MOMENT.kop}</h2>
${MOMENT.uitleg}
<p class="mb-knoppen">${MOMENT.fase === 'open' ? '<a class="knop" href="#vergelijken">Zo vergelijk je</a>' : '<a class="knop" href="/mijn-buddy/">Zet de datum in mijn agenda</a>'} <a href="${BRON_OVERSTAP}" rel="noopener">Bron: Rijksoverheid</a></p>
</section>
${partnerBlok('zorgverzekering')}
<h2>In het kort</h2>
<ul>
<li><strong>Wanneer?</strong> Elk jaar van half november tot en met 31 december. Verzekeraars maken hun nieuwe premies uiterlijk 12 november bekend.</li>
<li><strong>Opzeggen?</strong> Hoeft meestal niet. Sluit je vóór 1 januari een nieuwe verzekering af, dan zegt je nieuwe verzekeraar je oude verzekering voor je op (de overstapservice).</li>
<li><strong>Zorgtoeslag?</strong> Blijft gewoon doorlopen. Je zorgtoeslag hangt af van je inkomen, niet van je verzekeraar. Geef alleen een nieuw inkomen door als dat verandert.</li>
<li><strong>Kinderen</strong> tot 18 jaar zijn gratis verzekerd. Zet ze bij je nieuwe verzekeraar op je polis.</li>
</ul>

<h2>Zo bespaar je op je zorgverzekering</h2>
<ol>
<li><strong>Kijk wat je echt gebruikt.</strong> Betaal je voor een aanvullende verzekering (tandarts, fysio, bril) die je bijna niet gebruikt? Dat kan vaak tientallen euro’s per maand schelen.</li>
<li><strong>Vergelijk de basisverzekering.</strong> De basisverzekering dekt bij iedere verzekeraar hetzelfde, maar de prijs verschilt. Let wel op de vergoeding bij zorgverleners zonder contract (naturapolis of restitutiepolis).</li>
<li><strong>Laag inkomen?</strong> Vraag bij je gemeente naar de <a href="/regelingen-laag-inkomen/#gemeentepolis">gemeentepolis</a>: vaak goedkoop, met een goede aanvullende dekking en soms hulp bij het eigen risico.</li>
<li><strong>Eigen risico:</strong> je kunt het eigen risico vaak in termijnen betalen. Kies alleen een hoger vrijwillig eigen risico als je dat bedrag in één keer kunt missen. <a href="/eigen-risico-berekenen/">Reken uit of een vrijwillig eigen risico loont</a>.</li>
</ol>

<h2 id="vergelijken">Waar kun je vergelijken?</h2>
<p>${config.partners.zorgverzekering.url ? 'Hierboven staat een partnerlink naar een vergelijker. Kijk ook op een andere vergelijkingssite: niet elke site laat alle verzekeringen zien.' : 'ToeslagBuddy heeft geen vergelijker voor zorgverzekeringen. Wij verdienen dus niets aan je keuze. Kijk op de sites van verzekeraars zelf, of op meer dan één vergelijkingssite.'} De ACM, de toezichthouder, legt uit <a href="https://consument.acm.nl/vergelijken-en-overstappen/zorg-en-zorgverzekeringen/zorgverzekering-kiezen-tips" rel="noopener">waar je op let</a>.</p>

<h2>Wat kost de zorgverzekering in 2027?</h2>
<p class="bijgewerkt-op">Bijgewerkt op 28 november 2026, nadat alle verzekeraars hun premies bekend hadden gemaakt.</p>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Tabel"><table>
<thead><tr><td></td><th scope="col">2026</th><th scope="col">2027</th></tr></thead>
<tbody>
<tr><th scope="row">Gemiddelde basispremie per maand</th><td>€&nbsp;158</td><td>ongeveer €&nbsp;173</td></tr>
<tr><th scope="row">Verplicht eigen risico per jaar</th><td>€&nbsp;385</td><td>€&nbsp;400</td></tr>
<tr><th scope="row">Maximale zorgtoeslag per maand (alleenstaand)</th><td>€&nbsp;129</td><td>ongeveer €&nbsp;140</td></tr>
</tbody>
</table></div>
<p>De premie stijgt dus meer dan de zorgtoeslag. Het verschil tussen de goedkoopste en de duurste basisverzekering is volgens vergelijkingssites ruim € 600 per jaar, voor dezelfde basisdekking. Vergelijken loont dus.</p>
<p><small>Bronnen: eigen risico en verwachte zorgtoeslag: Rijksoverheid (Prinsjesdag, 15 september 2026). Gemiddelde premie: ongewogen gemiddelde van alle polissen, berekend door vergelijkingssites; het kabinet rekende met € 169. De definitieve zorgtoeslag voor 2027 staat op toeslagen.nl. <a href="/toeslagen-2027/">Alles over toeslagen ${VOLGEND}</a>.</small></p>

<h2>Zelf opgezegd? Dan heb je tot 1 februari</h2>
<p>Heb je je oude verzekering zelf vóór 1 januari opgezegd, dan heb je tot en met 31 januari om een nieuwe af te sluiten. Die gaat met terugwerkende kracht in op 1 januari. Doe dat op tijd, anders ben je onverzekerd. Zeg je niet op, dan loopt je oude verzekering gewoon door.</p>

<h2>Check ook je zorgtoeslag</h2>
<p>Veel mensen die hun zorgverzekering vergelijken, blijken ook recht te hebben op zorgtoeslag – en krijgen het nog niet. <a href="/zorgtoeslag-berekenen/">Bereken je zorgtoeslag</a> in 1 minuut.</p>
${partnerBlok('zorgverzekering')}
${alleCheckLink}`,
    faq: [
      [`Tot wanneer kan ik overstappen van zorgverzekering?`, MOMENT.antwoord],
      ['Hoe hoog is het eigen risico in 2027?', `€ 400 per jaar, € 15 meer dan in 2026. Je kunt het bij de meeste verzekeraars in termijnen betalen.`],
      ['Wat kost een zorgverzekering in 2027?', `Gemiddeld ongeveer € 173 per maand voor de basisverzekering. De goedkoopste en de duurste schelen ruim € 600 per jaar.`],
      ['Moet ik mijn oude zorgverzekering zelf opzeggen?', 'Meestal niet. Als je vóór 1 januari overstapt, zegt je nieuwe verzekeraar je oude basisverzekering voor je op.'],
      ['Verandert mijn zorgtoeslag als ik overstap?', 'Nee. Je zorgtoeslag hangt af van je inkomen en vermogen, niet van je verzekeraar of je premie.'],
      ['Kan ik overstappen als ik een betalingsachterstand heb?', 'Niet altijd: bij een betalingsachterstand kan je verzekeraar het opzeggen weigeren. Vraag je gemeente om hulp; schuldhulp is gratis.'],
    ],
  },

  {
    slug: '/alle-regelingen/',
    kort: 'Alle regelingen',
    title: `Alle toeslagen en regelingen ${HJ} – compleet overzicht`,
    description: `Overzicht van ${regelingen.length} toeslagen, uitkeringen, kortingen en regelingen van Dienst Toeslagen, SVB, UWV, DUO, Belastingdienst en gemeenten. Filter op jouw situatie.`,
    h1: 'Alle toeslagen en regelingen in Nederland',
    intro: 'Van zorgtoeslag tot kwijtschelding: hier staat alles waar je in Nederland recht op kunt hebben. Kies je situatie om te filteren.',
    body: () => `
<div class="filter-balk" data-filter-balk>
<label class="skip" for="reg-zoek">Zoek een regeling</label>
<input id="reg-zoek" type="search" placeholder="Zoek, bijvoorbeeld ‘huur’ of ‘studie’" data-filter-zoek>
<div class="filter-chips" role="group" aria-label="Filter op situatie">${DOELGROEPEN.map(([k, n], i) => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
<p class="subtiel" aria-live="polite"><span data-filter-teller>${regelingen.length}</span> regelingen · laatst gecontroleerd ${datumNl(REG_GECONTROLEERD)}</p>
</div>
<div class="regelingen" data-filter-lijst>
${regelingen
  .map(
    (r) => `<article class="regeling" data-doelgroepen="${r.doelgroepen.join(' ')}" data-zoek="${escN((r.naam + ' ' + r.wat + ' ' + r.uitvoerder + ' ' + r.categorie).toLowerCase())}">
<p class="regeling-bron">${escN(r.uitvoerder)} · ${escN(r.categorie)}</p>
<h2>${escN(r.naam)}</h2>
<p>${escN(r.wat)}</p>
<p class="subtiel"><strong>Voor wie:</strong> ${escN(r.voorWie)}</p>
<p class="subtiel"><strong>Aanvragen:</strong> ${escN(r.aanvragen)}</p>
<p class="regeling-links">${r.rekenhulp ? `<a class="knop-licht" href="${r.rekenhulp}">Bereken →</a>` : ''}${r.meer ? `<a href="${r.meer}">Meer uitleg</a>` : ''}<a href="${r.link}" rel="noopener" target="_blank">Officiële website</a></p>
</article>`,
  )
  .join('')}
</div>
<p class="let-op">Staat een regeling er niet bij, of is iets veranderd? <a href="/contact/">Laat het ons weten</a>. We controleren de bronnen dagelijks automatisch op wijzigingen.</p>
${alleCheckLink}`,
    faq: [
      ['Welke toeslagen zijn er in Nederland?', 'Dienst Toeslagen keert vier toeslagen uit: zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag. Daarnaast zijn er kinderbijslag (SVB), uitkeringen en aanvullingen (UWV, SVB, gemeente) en belastingkortingen.'],
      ['Waar vind ik de regelingen van mijn gemeente?', '<a href="/regelingen-gemeente/">Zoek op je postcode</a>, of kijk op de website van je gemeente onder ‘inkomen’, ‘minima’ of ‘geldzaken’. Bijna elke gemeente heeft bijzondere bijstand, kwijtschelding, een individuele inkomenstoeslag en een meedoenregeling.'],
    ],
  },

  {
    slug: '/nieuws/',
    css: 'nieuws',
    kort: 'Nieuws',
    title: 'Nieuws over toeslagen, energie en geld: wat betekent het?',
    description: 'Elke dag het nieuws over toeslagen, energie en regelingen, met bij elk onderwerp de vraag die telt: geldt dit voor mij, en wat moet ik nu doen?',
    h1: 'Wat speelt er nu, en wat moet jij doen?',
    intro: 'Nieuws over geld is vaak vaag. Wij zoeken elke dag uit voor wie het geldt en wat je kunt doen. Het belangrijkste staat bovenaan.',
    body: ({ themas = [] } = {}) => `
${themas.length ? `<h2 id="themas">Het belangrijkste eerst</h2>
<ul class="thema-lijst">${themas.map((t) => themaKaart(t, { groot: true })).join('\n')}</ul>` : ''}
<h2 id="berichten">Laatste nieuws</h2>
${nieuws.bijgewerkt ? `<p class="subtiel">Laatst bijgewerkt: ${datumNl(nieuws.bijgewerkt)}. Volg het nieuws via <a href="/nieuws/feed.xml">RSS</a>.</p>` : ''}
${nieuws.items.length ? nieuwsLijst(nieuws.items) : '<p>Nog geen nieuws. Kom morgen terug.</p>'}
<h2>Hoe bepalen we wat belangrijk is?</h2>
<p>We tellen vier dingen op: hoeveel mensen het raakt, om hoeveel geld het gaat, of er een datum aankomt en hoe vaak het in het nieuws is. Onze uitleg en stappen schrijven we zelf, met de officiële bron. Bedragen nemen we nooit over uit een nieuwsbericht.</p>
<p class="hint">Titels en samenvattingen bij het laatste nieuws komen van de genoemde bron. Klik door voor het hele bericht.</p>
${briefBuddyBlok({ kop: 'Brief over een wijziging gekregen?', tekst: 'BriefBuddy legt uit wat de brief voor jou betekent, vóór welke datum je iets moet doen, en maakt zo nodig je antwoord.' })}
${alleCheckLink}`,
  },

  // ───────────────────────────── OVER / JURIDISCH ─────────────────────────────
  {
    slug: '/bronnen/',
    kort: 'Bronnen en rekenregels',
    title: 'Bronnen en rekenregels',
    description: `Welke bronnen en bedragen gebruikt ToeslagBuddy? Alle rekenregels voor ${HJ} en ${JAAR} met links naar Dienst Toeslagen, Rijksoverheid en SVB.`,
    h1: 'Bronnen en rekenregels',
    intro: 'Onze berekeningen zijn gebaseerd op de officiële regels en bedragen. Hieronder zie je welke bronnen we gebruiken en wanneer we ze voor het laatst hebben gecontroleerd.',
    bronnen: true,
    body: ({ bronnen }) => `
${bronnen}
<h2>Hoe nauwkeurig is ToeslagBuddy?</h2>
<p>Voor zorgtoeslag, huurtoeslag, kindgebonden budget en kinderbijslag volgen we de officiële formules. Kleine verschillen door afronding zijn mogelijk. Voor kinderopvangtoeslag gebruiken we voor ${JAAR} en ${HJ} de volledige officiële tabel.</p>
<p>Zie je een fout? Mail ons via de <a href="/over/">contactgegevens</a>, dan passen we het zo snel mogelijk aan.</p>`,
  },
  {
    slug: '/over/',
    kort: 'Over ToeslagBuddy',
    title: 'Over ToeslagBuddy: wie erachter zit en hoe we geld verdienen',
    description: 'ToeslagBuddy is gratis en onafhankelijk. Lees wie erachter zit, hoe de site geld verdient, hoe we de bedragen controleren en waar je een klacht kwijt kunt.',
    h1: 'Over ToeslagBuddy',
    intro: 'Wij vinden dat niemand geld moet laten liggen of moet terugbetalen omdat de regels te ingewikkeld zijn. Hier lees je eerlijk hoe ToeslagBuddy werkt.',
    body: ({ config }) => `
<p>ToeslagBuddy is een onafhankelijke, gratis hulp bij toeslagen, regelingen, brieven en vaste lasten. In gewone taal, zonder account, en je gegevens blijven op je eigen apparaat.</p>
<h2 id="missie">Onze missie</h2>
<p><strong>Niemand laat geld liggen of komt in de problemen omdat de regels te ingewikkeld zijn.</strong></p>
<p>Hulp die niemand kan vinden, helpt niemand. Wie het geld het hardst nodig heeft, heeft vaak de minste tijd en rust om alles uit te zoeken. Daarom brengen wij het bij elkaar: van toeslag tot energiesteun, van een brief van de overheid tot een regeling van je gemeente.</p>
<h2>Waar we naartoe willen</h2>
<p>Een Nederland waarin je in een paar minuten ziet waar je recht op hebt, het meteen kunt regelen en het ook mag houden. Zonder angst voor een blauwe envelop.</p>
<p>Het woord ‘toeslag’ nemen we daarom ruim: alles wat je extra kunt krijgen. En een ‘buddy’ laat je niet alleen met een bedrag op een scherm, maar helpt tot het geregeld is.</p>
<h3>Zo werken we daaraan</h3>
<ul>
<li><strong>Vinden:</strong> met de <a href="/kansen/">kansencheck</a> zie je alles wat bij jouw situatie past, ook van <a href="/regelingen-gemeente/">je gemeente</a>.</li>
<li><strong>Begrijpen:</strong> bij elk <a href="/nieuws/">nieuwsbericht</a> zeggen we voor wie het geldt en wat je moet doen.</li>
<li><strong>Regelen:</strong> we zetten brieven en vragen klaar en rekenen je uiterste datum uit.</li>
<li><strong>Houden:</strong> we helpen je wijzigingen op tijd door te geven, zodat je niets hoeft terug te betalen.</li>
</ul>
<h2 id="maker">Wie zit erachter?</h2>
${config.bedrijf?.particulier ? `<p><strong>${config.bedrijf.naam}</strong> begon in september 2026 met ToeslagBuddy. ${config.bedrijf.naam.split(' ')[0]} kreeg zelf toeslag en hielp ook anderen op weg. ${config.bedrijf.naam.split(' ')[0]} bepaalt wat er op de site komt en is ervoor verantwoordelijk.</p>
` : ''}<p>ToeslagBuddy is een particulier initiatief${config.bedrijf?.naam ? ` van ${config.bedrijf.naam}` : ''}, geen bedrijf en geen onderdeel van de overheid, de Belastingdienst of Dienst Toeslagen.</p>
<p>Er zijn meer websites met ‘Buddy’ in de naam. Daar horen wij niet bij: ToeslagBuddy staat op zichzelf. Je herkent ons aan het groene €-teken en het adres <strong>www.toeslagbuddy.nl</strong>.</p>
<p>Liever een verhaal dan regels? Lees <a href="/verhalen/">onze korte verhalen over gedoe met geld</a>, en hoe het te voorkomen was.</p>
<p>Ben je journalist? <a href="/pers/">Hier staan onze cijfers met de bron erbij</a>.</p>
<h2 id="mail">Mail van ons gekregen? Zo zie je of hij echt is</h2>
<p>Oplichters doen zich vaak voor als Dienst Toeslagen of een site over toeslagen. Zo herken je onze mail:</p>
<ul>
<li><strong>Je hebt er zelf om gevraagd.</strong> Wij sturen alleen herinneringen die je zelf aanzette, antwoord op je eigen bericht, en nieuws aan redacties die daarom vragen.</li>
<li><strong>We vragen nooit iets van je.</strong> Geen DigiD, geen BSN, geen bankgegevens en geen geld.</li>
<li><strong>Er zit nooit een bijlage bij.</strong></li>
<li><strong>Elke link eindigt op www.toeslagbuddy.nl.</strong> Bij een herinnering gaat de knop eerst langs Brevo, de dienst die onze mail verstuurt.</li>
<li><strong>De afzender klopt.</strong> Herinneringen en antwoorden komen van info@toeslagbuddy.nl. Alleen nieuws aan redacties komt van een Gmail-adres met de naam ToeslagBuddy. Die cijfers staan ook altijd op de <a href="/pers/">perspagina</a>.</li>
</ul>
<p>Twijfel je? Klik dan nergens op. Typ zelf www.toeslagbuddy.nl in, of vraag het via <a href="/contact/">het contactformulier</a>. Heb je al gegevens ingevuld op een nepsite? <a href="https://www.rijksoverheid.nl/onderwerpen/cybercrime-en-cybersecurity/vraag-en-antwoord/phishing" rel="noopener">Lees wat je dan moet doen</a>.</p>
<h2>Wat maakt ToeslagBuddy anders?</h2>
<p>Een bedrag uitrekenen is het begin. Wij helpen ook met wat daarna komt: <a href="/toeslagen-aanvragen/">aanvragen</a>, <a href="/brief-uitleggen/">een brief begrijpen</a>, <a href="/brief-maken/">bezwaar maken of in delen terugbetalen</a> en <a href="/herinneringen/">op tijd aan alles denken</a>. Alles draait om één vraag: hoe hou jij meer over?</p>
<h2>Wat kost het? Niets.</h2>
${tabel(['Wat', 'Prijs'], [
  ['Alle rekenhulpen en de toeslagencheck', 'Gratis'],
  ['BriefBuddy: brieven begrijpen en maken', 'Gratis'],
  ['Mijn Buddy (je deadlines in je agenda)', 'Gratis'],
  ['Helder (vraag het in gewone taal)', 'Gratis'],
  ['Cliëntenlijst controleren voor hulpverleners', 'Gratis'],
  ['CRM voor kantoren van hulpverleners', `Vanaf € ${PRIJS.klein} per maand, ${GRATIS_TEKST}`],
])}
<p>Voor bezoekers is alles gratis, zonder abonnement en zonder proefperiode. Alleen kantoren die met het <a href="/hulpverleners/#prijs">CRM voor hulpverleners</a> werken, betalen een vast bedrag. Soms vragen we met een knop of je voor een uitbreiding zou betalen; dat is alleen een peiling. Je koopt dan niets.</p>
<h2>Hoe verdienen we geld?</h2>
<ul>
<li><strong>Partnerlinks.</strong> Op pagina's over vaste lasten staan links naar vergelijkers en aanbieders van bijvoorbeeld energie, internet en zorgverzekeringen. Sluit je via zo'n link iets af, dan krijgen wij een vergoeding van die partner. Jij betaalt daar niets extra voor. Zulke links staan altijd bij het woord <strong>Partnerlink</strong>.</li>
<li><strong>Advertenties</strong> van Google AdSense, herkenbaar als advertentie. Niet op de pagina's voor ouders en zorg.</li>
</ul>
<p>Partners hebben <strong>geen invloed</strong> op de berekeningen, op de uitleg of op welke tips je krijgt. We kiezen partners eerst op onderwerp, en een vergelijker met meer aanbieders gaat voor. Pas tussen partners die even goed passen, telt de vergoeding mee. Onder een berekening kan een partnerlink staan over bijvoorbeeld energie of internet, nooit voor het aanvragen van je toeslag: dat is altijd gratis via Dienst Toeslagen.</p>
<h2 id="controle">Hoe controleren we de bedragen?</h2>
<p>De officiële bedragen halen we automatisch op bij Dienst Toeslagen, de Rijksoverheid en het Ministerie van VRO, en we controleren ze elke 6 uur. Elke rekenregel is getest met voorbeelden uit de officiële tabellen. Bij elke berekening staat de bron. Alle bronnen staan op de pagina <a href="/bronnen/">bronnen</a>.</p>
<h3>Zo ontstaat een pagina</h3>
<ol>
<li><strong>Eerst de bron.</strong> We lezen de wet, de Staatscourant of de uitleg van de dienst zelf. Nieuwsberichten zijn een seintje, geen bron.</li>
<li><strong>Dan gewone taal.</strong> We schrijven op wat het voor jou betekent, met een voorbeeld in euro’s. Bij het schrijven en bouwen gebruiken we AI als hulpmiddel. Een bedrag of regel komt pas online als die bij de bron is nagekeken.</li>
<li><strong>Dan narekenen.</strong> De rekenvoorbeelden komen uit dezelfde rekenmotor als de check. Zo kan de uitleg nooit iets anders zeggen dan je uitkomst.</li>
<li><strong>Daarna bijhouden.</strong> Verandert een bedrag, dan past de site zich aan. Ging er iets mis, dan zeggen we dat. Zo waren sommige bedragen voor het kindgebonden budget te laag, tot we dat op 25 december 2026 herstelden. Dat staat bij de <a href="/bronnen/">bronnen</a>.</li>
</ol>
<h2>Klopt er iets niet, of heb je een klacht?</h2>
<ol>
<li>Meld het via het <a href="/contact/">contactformulier</a>. We reageren meestal binnen één werkdag en passen fouten zo snel mogelijk aan.</li>
<li>Gaat het over een advertentie of partnerlink? Dan kun je ook een klacht indienen bij de <a href="https://www.reclamecode.nl/" rel="noopener">Stichting Reclame Code</a>.</li>
<li>Gaat het over je persoonsgegevens? Lees de <a href="/privacy/">privacyverklaring</a>; je kunt ook terecht bij de Autoriteit Persoonsgegevens.</li>
</ol>
<p class="let-op"><strong>Let op:</strong> wij kunnen niet in je persoonlijke toeslagdossier kijken. Daarvoor bel je de BelastingTelefoon Toeslagen: <a href="tel:08000543">0800 0543</a> (gratis).</p>`,
    faq: [
      ['Is ToeslagBuddy van de overheid?', 'Nee. ToeslagBuddy is een onafhankelijk, particulier initiatief. Je toeslag aanvragen of wijzigen doe je altijd zelf bij Dienst Toeslagen.'],
      ['Waarom is ToeslagBuddy gratis?', 'De site wordt betaald met partnerlinks en advertenties, die altijd herkenbaar zijn. Je betaalt nooit iets aan ToeslagBuddy.'],
    ],
  },
  {
    slug: '/beoordelingen/',
    css: 'beoordelingen',
    kort: 'Beoordelingen',
    toonScore: true,
    title: 'Beoordelingen van ToeslagBuddy: ervaringen van bezoekers',
    description: 'Wat vinden bezoekers van ToeslagBuddy? Lees de beoordelingen, hoog en laag, en geef zelf je mening.',
    h1: 'Beoordelingen van ToeslagBuddy',
    intro: 'Heb je iets aan deze site gehad, of juist niet? Geef je mening. Ook kritiek laten we staan.',
    script: ['beoordelen.js'],
    body: ({ config, beoordelingen }) => beoordelingenPagina(beoordelingen, { minimum: config.reviews.minimum, trustpilot: config.reviews.trustpilot }),
  },
  {
    slug: '/contact/',
    kort: 'Contact',
    title: 'Contact',
    description: 'Stel een vraag, geef een tip of meld een fout aan ToeslagBuddy. We antwoorden meestal binnen één werkdag. Liever meteen antwoord? Vraag het Helder.',
    h1: 'Contact',
    intro: 'Vraag, tip of een fout gevonden? Laat een bericht achter. We reageren meestal binnen één werkdag.',
    body: () => `
<p class="helder-link"><a href="/vraag/" data-helder><img src="/img/helder.svg" alt="" width="36" height="36"><span>Vraag over toeslagen, een brief of je vaste lasten? <strong>Helder antwoordt meteen</strong></span></a></p>
${formulier('contact', 'Bericht via ToeslagBuddy', [['naam', 'Naam', 'text', true, 'name'], ['email', 'E-mail (om je te kunnen antwoorden)', 'email', true, 'email'], ['bericht', 'Je bericht', 'textarea', true]], 'Verstuur bericht')}
<p>Werk je bij een krant of omroep? <a href="/pers/">Bekijk de cijfers voor de pers</a>.</p>
<p class="let-op"><strong>Let op:</strong> wij kunnen niet in je persoonlijke toeslagdossier kijken. Voor vragen over je eigen toeslag bel je gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Stuur ons nooit je BSN of DigiD-gegevens.</p>`,
  },
  {
    slug: '/privacy/',
    kort: 'Privacy',
    title: 'Privacyverklaring en cookies',
    description: 'Privacy bij ToeslagBuddy: berekeningen blijven op je apparaat, geen trackingcookies. Welke gegevens we wel verwerken, hoe lang, en wat je rechten zijn.',
    h1: 'Privacyverklaring',
    intro: 'Wat je invult in de rekenhulpen, blijft op je eigen apparaat. Hieronder staat precies welke gegevens we wél verwerken, waarom en hoe lang.',
    script: ['meetellen.js'],
    leesbaarZonderJs: true,
    body: privacyBody,
  },
  {
    slug: '/disclaimer/',
    kort: 'Disclaimer',
    title: 'Disclaimer',
    description: 'Disclaimer van ToeslagBuddy: de berekeningen zijn een indicatie, je kunt er geen rechten aan ontlenen.',
    h1: 'Disclaimer',
    intro: 'We doen ons best om alles juist en actueel te houden, maar de uitkomsten blijven een indicatie.',
    body: () => `
<p>ToeslagBuddy is een onafhankelijke rekenhulp en is <strong>geen</strong> onderdeel van de Belastingdienst, Dienst Toeslagen, de SVB, het UWV of een gemeente.</p>
<p>De berekeningen zijn een indicatie op basis van de rekenregels en bedragen voor ${JAAR}${HJ > JAAR ? ` en ${HJ}` : ''}, en op basis van de gegevens die je zelf invult. Je kunt er geen rechten aan ontlenen. Alleen Dienst Toeslagen stelt vast of en hoeveel toeslag je krijgt.</p>
<p>We zijn niet aansprakelijk voor schade die ontstaat door het gebruik van deze website of de berekeningen, tenzij de wet dat wel vereist, bijvoorbeeld bij opzet of grove schuld. Neem bij twijfel contact op met de BelastingTelefoon Toeslagen of een onafhankelijke adviseur, zoals het Juridisch Loket of een sociaal raadslieden.</p>
<p class="kleine-letters" id="fotos">De foto’s van mensen op deze site en in onze berichten zijn gemaakt met AI. Deze mensen bestaan niet.</p>`,
  },

  // ───────────────────────────── STAP 3, MIJN BUDDY, HULPVERLENERS ─────────────────────────────
  ...stappenPaginas,
  ...hulpPaginas,
  ...briefSoorten,
  ...organisatiePaginas,
  ...radarPaginas,
  ...belastingPaginas,
  ...gemeentePaginas,
  persPagina,
  ...verhalenPaginas,
  ...gemeenteHulpPaginas,
  ...onbenutPaginas,
  ...kansenPaginas,
  ...momentPaginas,

  // ───────────────────────────── JURIDISCH (nieuw) ─────────────────────────────
  ...juridischePaginas,
];
