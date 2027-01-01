// /pers/: de cijfers uit onze nieuwsberichten, met de bron bij elk bedrag. Een redactie moet alles kunnen
// controleren zonder ons te bellen. Dezelfde selectie als in de berichten zelf (persFeiten).
import { readFileSync } from 'node:fs';
import { persFeiten } from '../calc/gemeentefeiten.js';
import { euro } from '../calc/toeslagen.js';
import { lokaalUrl } from '../calc/lokaal.js';
import { inklap, spreiding } from './inkomensschuif.js';
import { toonNaam } from './gemeente-pages.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../../data/${p}.json`, import.meta.url), 'utf8'));
const FEITEN = lees('gemeente-feiten'), { provincies } = lees('agents/media');
const JAAR = Number(FEITEN.norm.vanaf.slice(0, 4));
const lijst = persFeiten(FEITEN), laag = lijst[0], hoog = lijst[lijst.length - 1], midden = lijst[Math.floor(lijst.length / 2)];
const bedrag = (x) => `${x.geschat ? 'ongeveer ' : ''}${euro(x.bedrag)}`;
const tabel = (kop, rijen, bijschrift) => `<div class="tabel-scroll"><table><caption>${bijschrift}</caption><thead><tr>${kop.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${rijen.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const gelezen = new Date(`${FEITEN.bijgewerkt}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const perProvincie = Object.entries(provincies).map(([p, g]) => [p, lijst.filter((x) => g.includes(x.g))]).filter(([, r]) => r.length).sort((a, b) => a[0].localeCompare(b[0], 'nl'));
const keer = Math.floor(hoog.bedrag / laag.bedrag);

export const persPagina = {
  slug: '/pers/',
  kort: 'Pers',
  title: `Voor de pers: inkomenstoeslag per gemeente ${JAAR}`,
  description: `Van ${bedrag(laag)} tot ${bedrag(hoog)} per jaar: zo verschilt de individuele inkomenstoeslag per gemeente. Alle cijfers met de officiële bron, vrij te gebruiken.`,
  h1: 'Cijfers voor de pers',
  intro: `Wie al jaren van een laag inkomen leeft, krijgt van de ene gemeente veel meer extra geld dan van de andere. Hier staan alle bedragen, met de officiële bron erbij.`,
  body: () => `
<section class="helder-blok" aria-labelledby="pers-kort">
<h2 id="pers-kort">Het nieuws in het kort</h2>
<p>De individuele inkomenstoeslag is een bedrag dat gemeenten één keer per jaar geven aan mensen die al langer een laag inkomen hebben. Elke gemeente kiest zelf hoeveel. Iemand die alleen woont, krijgt in ${toonNaam(laag.g)} ${bedrag(laag)} en in gemeente ${toonNaam(hoog.g)} ${bedrag(hoog)}. Dat is ruim ${keer} keer zoveel.</p>
${spreiding([[`Het minst, in ${toonNaam(laag.g)}`, laag.bedrag], ['Het midden', midden.bedrag], [`Het meest, in gemeente ${toonNaam(hoog.g)}`, hoog.bedrag]])}
<p>Je krijgt het meestal niet vanzelf: je moet het zelf aanvragen. Ook mensen met een baan kunnen er recht op hebben.</p>
<p class="bh-acties"><a class="knop" href="/data/individuele-inkomenstoeslag.csv" download>Download alle cijfers (Excel)</a> <a class="knop-licht" href="/individuele-inkomenstoeslag/">Zoek één gemeente op</a></p>
</section>
<h2>De verschillen per provincie</h2>
${tabel(['Provincie', 'Gemeenten in de lijst', 'Laagste bedrag', 'Hoogste bedrag'], perProvincie.map(([p, r]) => [p, r.length, `${toonNaam(r[0].g)}: ${bedrag(r[0])}`, r.length > 1 ? `${toonNaam(r[r.length - 1].g)}: ${bedrag(r[r.length - 1])}` : '–']), 'Per jaar, voor iemand die alleen woont')}
<h2 id="bedragen">Alle bedragen met de bron</h2>
${inklap(tabel(['Gemeente', 'Per jaar', 'Bedrag van', 'Officiële regel'], lijst.map((x) => [toonNaam(x.g), bedrag(x), x.jaar, `<a href="${lokaalUrl(x.n)}" rel="noopener">Bekijk<span class="skip"> de regel van ${toonNaam(x.g)}</span></a>`]), `Van laag naar hoog, voor iemand die alleen woont. Gelezen op ${gelezen}`), 'nl', `Bekijk de tabel met ${lijst.length} gemeenten`)}
<h2>Ook vergeleken: kwijtschelding en bijzondere bijstand</h2>
<p>We legden ook de regels voor kwijtschelding van gemeentebelasting en voor bijzondere bijstand naast elkaar. Vooral voor mensen met een eigen huis zijn de verschillen groot. <a href="/gemeenten-vergelijken/">Bekijk de vergelijking per provincie en per gemeente</a>.</p>
<h2>Zo zijn de cijfers gemaakt</h2>
<ul>
<li>We lazen de verordeningen en beleidsregels die gemeenten publiceren op <a href="https://lokaleregelgeving.overheid.nl/" rel="noopener">lokaleregelgeving.overheid.nl</a>.</li>
<li>In deze lijst staan alleen gemeenten waarvan we het bedrag van nu goed konden vaststellen: ${lijst.length} van de 342. De andere gemeenten hebben de toeslag ook.</li>
<li>‘Ongeveer’ betekent dat de gemeente een percentage van de bijstandsnorm noemt. Dat rekenden we om met de <a href="${FEITEN.norm.bron}" rel="noopener">norm van ${JAAR}</a>.</li>
<li>Een gemeente kan een bedrag net hebben aangepast. Vraag het vóór publicatie na bij de gemeente.</li>
</ul>
<h2>Gebruiken mag</h2>
<p>Je mag de cijfers en de tabel gratis gebruiken, met een link naar deze pagina. Noem als bron: ToeslagBuddy.</p>
<h2>Over ToeslagBuddy</h2>
<p>ToeslagBuddy is een gratis website die mensen helpt om toeslagen en regelingen te vinden, te begrijpen en aan te vragen. Het is een particulier initiatief en geen onderdeel van de overheid. <a href="/over/">Lees wie erachter zit en hoe de site geld verdient</a>.</p>
<h2>Vragen?</h2>
<p>Mail naar <a href="mailto:info@toeslagbuddy.nl?subject=Vraag%20van%20de%20pers">info@toeslagbuddy.nl</a>. We antwoorden schriftelijk. Kreeg je een nieuwstip van ons? <a href="/over/#mail">Zo zie je of die echt is</a>.</p>`,
};
