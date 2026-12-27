// Pagina's die een zoekvraag beantwoorden en daarna naar de ToeslagenRadar leiden:
//   /toeslagen-mislopen/     welke toeslagen mis ik? Officiële cijfers over geld dat blijft liggen
//   /toeslagen-met-kinderen/ alles wat je met kinderen kunt krijgen, met voorbeelden per gezin
//   /toeslagen-per-inkomen/  tabel: hoeveel toeslag bij welk inkomen
// Alle bedragen komen uit de rekenmotor (src/calc), de cijfers over niet-gebruik uit
// data/niet-gebruik.json (monitor in opdracht van Dienst Toeslagen).
import { readFileSync } from 'node:fs';
import { icoon } from './layout.js';
import { allesCheck, euro } from '../calc/toeslagen.js';
import { NIEUWSTE_JAAR } from '../calc/params-officieel.js';
import { IACK } from '../calc/iack.js';
import { aanvraagTot } from '../calc/jaarstrook.js';
import { beeldBlok } from './beelden.js';
import { samenSchuif, inklap } from './inkomensschuif.js';

export const ONBENUT = JSON.parse(readFileSync(new URL('../../data/niet-gebruik.json', import.meta.url), 'utf8'));
const J = NIEUWSTE_JAAR;
const pct = (x) => `${String(x).replace('.', ',')}%`;
const duizend = (n) => `${Math.round(n / 1000).toLocaleString('nl-NL')}.000`;
const miljard = (mln) => `€ ${(mln / 1000).toLocaleString('nl-NL', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} miljard`;
const maand = (r) => (r?.recht && r.perMaand >= 1 ? euro(r.perMaand) : '–');
const bron = (lijst) => `<p class="bron">Bronnen: ${lijst.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(' · ')}.</p>`;
const tabel = (kop, rijen, bijschrift) => `<div class="tabel-scroll" tabindex="0" role="group" aria-label="${bijschrift}"><table><caption>${bijschrift}</caption><thead><tr>${kop.map((k) => (k ? `<th scope="col">${k}</th>` : '<td></td>')).join('')}</tr></thead>
<tbody>${rijen.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
const radarBlok = (kop, tekst) => `<section class="helder-blok">
<h2>${kop}</h2>
<p>${tekst}</p>
<p><a class="knop" href="/toeslagenradar/">Start de ToeslagenRadar</a></p>
<p class="subtiel">Zes vragen, gratis en zonder account. Je antwoorden blijven op je apparaat.</p>
</section>`;

// Over vorig jaar en dit jaar kun je nog aanvragen; schuift na de jaarwisseling vanzelf mee
const NU = new Date().getFullYear();
const T = ONBENUT.toeslagen;
const totaal = T.reduce((s, t) => s + t.miljoen, 0);
const mensen = T.reduce((s, t) => s + t.mist, 0);
const gemiddeld = (t) => Math.round((t.miljoen * 1e6) / t.mist / 10) * 10;
const [ZT, HT] = T;

/** Voorbeeldgezinnen; de huur is in elk voorbeeld gelijk, zodat alleen inkomen en gezin verschillen. */
const HUUR = 700;
const reken = (gezin, inkomen) => allesCheck({ jaar: J, vermogen: 0, leeftijd: 35, huurt: true, kaleHuur: HUUR, kinderen: [], opvang: [], ...gezin, inkomen });
export const INKOMENS = [15000, 20000, 25000, 30000, 35000, 40000, 45000, 50000, 60000];
const GEZINNEN = [
  ['alleen', 'Je woont alleen', { partner: false }],
  ['ouder', 'Je bent alleen met een kind van 6', { partner: false, kinderen: [6] }],
  ['samen', 'Je woont samen, zonder kinderen', { partner: true }],
  ['gezin', 'Je woont samen met kinderen van 6 en 9', { partner: true, kinderen: [6, 9] }],
];
/** Hoogste inkomen (op honderd euro) waarbij je nog iets krijgt. */
const tot = (gezin, welke) => { let n = 0; for (let i = 10000; i <= 160000; i += 500) if (reken(gezin, i)[welke]?.recht) n = i; return n; };

const perInkomen = ([id, naam, gezin]) => {
  const kind = !!gezin.kinderen;
  return `<div id="${id}">${inklap(tabel(['Inkomen per jaar', 'Zorgtoeslag', 'Huurtoeslag', ...(kind ? ['Kindgebonden budget'] : []), 'Samen per maand'], INKOMENS.map((i) => {
    const r = reken(gezin, i);
    const samen = [r.zorgtoeslag, r.huurtoeslag, r.kindgebondenBudget].reduce((s, x) => s + (x?.recht ? x.perMaand : 0), 0);
    return [euro(i), maand(r.zorgtoeslag), maand(r.huurtoeslag), ...(kind ? [maand(r.kindgebondenBudget)] : []), samen ? `<strong>${euro(samen)}</strong>` : '–'];
  }), `${naam}: toeslag per maand in ${J}`), 'nl', naam)}</div>`;
};

const KB = reken({ kinderen: [6] }, 30000).kinderbijslag.bedragenVan;
const gezinRij = (naam, gezin, inkomen) => {
  const r = reken(gezin, inkomen);
  return [`${naam}, inkomen ${euro(inkomen)}`, maand(r.kindgebondenBudget), maand(r.huurtoeslag), maand(r.zorgtoeslag), r.kinderbijslag?.recht ? euro(r.kinderbijslag.perKwartaal) : '–'];
};

export const onbenutPaginas = [
  {
    slug: '/toeslagen-mislopen/',
    kort: 'Welke toeslagen mis ik?',
    title: 'Welke toeslagen mis ik? 1 op de 8 mist zorgtoeslag',
    description: `Er blijft ${miljard(totaal)} aan toeslagen per jaar liggen. Zie wie het vaakst iets mist, hoeveel het gemiddeld is en hoe je het alsnog krijgt, ook over vorig jaar.`,
    h1: 'Welke toeslagen loop jij mis?',
    intro: `In ${ONBENUT.jaar} bleef er ${miljard(totaal)} aan toeslagen liggen. Mensen hadden er recht op, maar vroegen het niet aan. Kijk of jij er ook bij hoort.`,
    body: () => `
${radarBlok('Kijk wat jij kunt krijgen', 'Vertel hoe je woont en wat je verdient. Je ziet meteen welke toeslagen en regelingen bij je passen, met het bedrag en hoe je het aanvraagt.')}
<h2>Hoeveel mensen missen toeslag?</h2>
${beeldBlok('een-op-acht')}
${tabel(['Toeslag', 'Mist het', 'Hoeveel', 'Gemiddeld per jaar'], T.map((t) => [`<a href="${t.pagina}">${t.naam}</a>`, `${pct(t.procent)} van wie er recht op heeft`, `${duizend(t.mist)} ${t.eenheid}`, `ongeveer ${euro(gemiddeld(t))}`]), `Toeslag die niet is aangevraagd in ${ONBENUT.jaar}`)}
<p>Het gemiddelde rekenden we zelf uit: het totale bedrag gedeeld door het aantal ${ZT.eenheid} of ${HT.eenheid}. Voor kinderopvangtoeslag zijn er geen cijfers. Het zijn schattingen van onderzoekers, in opdracht van Dienst Toeslagen.</p>
<h2>Wie mist het vaakst iets?</h2>
${beeldBlok('wie-mist')}
<ul>
${ONBENUT.groepen.map((g) => `<li><strong>${g.wie}:</strong> ${g.wat.replace('{p}', pct(g.procent))} <a href="${g.pagina}">${g.link}</a></li>`).join('\n')}
</ul>
<p>Mis je er één, dan mis je er vaak meer. Van de mensen die hun huurtoeslag niet aanvragen, mist ook ${pct(ONBENUT.ook.huurEnZorg)} de zorgtoeslag. Bij mensen die wél huurtoeslag krijgen is dat maar ${pct(ONBENUT.ook.metHuur)}.</p>
<h2>Waarom vragen mensen het niet aan?</h2>
<ul>
<li><strong>Ze weten het niet.</strong> De grenzen veranderen. Had je vorig jaar geen recht, dan kan dat nu anders zijn. Ook in 2027 gelden er <a href="/toeslagen-2027/">nieuwe grenzen voor inkomen en spaargeld</a>.</li>
<li><strong>Ze zijn bang om terug te betalen.</strong> Dat risico maak je klein: <a href="/toeslag-terugbetalen/">schat je inkomen goed en geef veranderingen door</a>.</li>
<li><strong>Het lijkt weinig.</strong> Een klein bedrag per maand is toch honderden euro’s per jaar.</li>
</ul>
<h2 id="alsnog">Kun je het alsnog krijgen?</h2>
<p>Ja. Toeslag over ${NU - 1} kun je aanvragen tot en met ${aanvraagTot(NU - 1)}. Over ${NU} kan het tot en met ${aanvraagTot(NU)}. Voor kinderopvangtoeslag geldt een kortere termijn. <a href="/toeslagen-aanvragen/">Zo vraag je toeslag aan</a>.</p>
<h2>Niet alleen toeslagen blijven liggen</h2>
<ul>
<li><a href="/individuele-inkomenstoeslag/">Inkomenstoeslag van je gemeente</a>: elk jaar een bedrag als je al langer weinig verdient.</li>
<li><a href="/belasting-terugvragen/">Belasting terugvragen</a>: kan tot vijf jaar terug.</li>
<li><a href="/regelingen-gemeente/">Kwijtschelding en bijzondere bijstand</a>: zoek op je postcode.</li>
<li><a href="/noodfonds-energie/">Noodfonds Energie</a>: als je veel van je inkomen kwijt bent aan energie.</li>
</ul>
<p>${icoon('gebruiker', 'klein')} Help je iemand anders, zoals je ouders of buren? <a href="/toeslagenradar/">Vul de Radar samen in</a>. Je hebt geen DigiD nodig om te kijken.</p>
${bron([[ONBENUT.bron.titel, ONBENUT.bron.url], ['Belastingdienst: tot wanneer kan ik toeslag aanvragen?', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/tot-wanneer-kan-ik-toeslag-aanvragen']])}`,
    faq: [
      ['Hoeveel geld blijft er liggen aan toeslagen?', `In ${ONBENUT.jaar} was dat ongeveer ${miljard(totaal)}: ${T.map((t) => `€ ${t.miljoen} miljoen ${t.naam.toLowerCase()}`).join(', ').replace(/, ([^,]*)$/, ' en $1')}.`],
      ['Krijg ik toeslag vanzelf?', 'Meestal niet. Zorgtoeslag, huurtoeslag en kinderopvangtoeslag vraag je zelf aan. Kindgebonden budget krijg je soms vanzelf als je al een andere toeslag hebt.'],
      ['Kan ik gemiste toeslag van vorig jaar nog krijgen?', `Ja, tot en met 31 december van het jaar erna. Over ${NU - 1} kan dat dus tot en met ${aanvraagTot(NU - 1)}. Voor kinderopvangtoeslag is de termijn korter.`],
      ['Hoe weet ik zeker welke toeslagen ik mis?', 'Doe de ToeslagenRadar en vergelijk de lijst met Mijn toeslagen. Staat er een toeslag in de Radar die je niet krijgt, vraag hem dan aan. Dienst Toeslagen beslist.'],
    ],
  },
  {
    slug: '/toeslagen-met-kinderen/',
    kort: 'Toeslagen met kinderen',
    title: `Welke toeslagen krijg je met kinderen in ${J}?`,
    description: `Van kinderbijslag tot kindgebonden budget en opvang: alles wat je met kinderen kunt krijgen in ${J}. Met voorbeelden per gezin, en of het vanzelf gaat of niet.`,
    h1: `Welke toeslagen krijg je met kinderen in ${J}?`,
    intro: 'Met kinderen heb je vaak recht op meer dan je denkt. Sommige dingen komen vanzelf. Andere moet je zelf aanvragen, bij verschillende loketten.',
    body: () => `
<h2>Alles op een rij</h2>
${tabel(['Wat', 'Voor wie', 'Gaat het vanzelf?', 'Waar'], [
      ['<a href="/kinderbijslag-berekenen/">Kinderbijslag</a>', 'Elk kind tot 18 jaar. Je inkomen maakt niet uit', 'Bij de geboorte krijg je een brief. Daarna komt het elk kwartaal', 'SVB'],
      ['<a href="/kindgebonden-budget-berekenen/">Kindgebonden budget</a>', 'Kinderen tot 18 jaar, als je inkomen en spaargeld niet te hoog zijn', 'Soms. Krijg je nog geen andere toeslag, vraag het dan zelf aan', 'Mijn toeslagen'],
      ['<a href="/kinderopvangtoeslag-berekenen/">Kinderopvangtoeslag</a>', 'Jij en je partner werken of studeren, en je kind gaat naar een geregistreerde opvang', 'Nee. Vraag het aan binnen drie maanden', 'Mijn toeslagen'],
      ['<a href="/huurtoeslag-berekenen/">Huurtoeslag</a>', 'Je huurt. Met kinderen mag je inkomen vaak hoger zijn', 'Nee', 'Mijn toeslagen'],
      ['<a href="/combinatiekorting-berekenen/">Combinatiekorting</a>', `Je werkt en hebt een kind jonger dan 12. Hoogstens ${euro(IACK[J].max)} in ${J}`, 'Via je belastingaangifte', 'Mijn Belastingdienst'],
      ['<a href="/regelingen-gemeente/">Hulp voor school en sport</a>', 'Je hebt weinig geld. De regels verschillen per gemeente', 'Nee', 'Je gemeente'],
    ], `Regelingen voor ouders in ${J}`)}
${radarBlok('Wat geldt voor jouw gezin?', 'De Radar rekent alles in één keer uit, ook de hulp van je gemeente.')}
<h2>Voorbeelden: wat krijgt een gezin?</h2>
${beeldBlok('per-gezin', { pagina: '/toeslagen-met-kinderen/' })}
<p>In deze voorbeelden is de kale huur ${euro(HUUR)} per maand en is er weinig spaargeld.</p>
${tabel(['Gezin', 'Kindgebonden budget', 'Huurtoeslag', 'Zorgtoeslag', 'Kinderbijslag per kwartaal'], [
      gezinRij('Alleen, kind van 4', { partner: false, kinderen: [4] }, 22000),
      gezinRij('Alleen, kinderen van 8 en 13', { partner: false, kinderen: [8, 13] }, 32000),
      gezinRij('Samen, kind van 2', { partner: true, kinderen: [2] }, 38000),
      gezinRij('Samen, kinderen van 6 en 9', { partner: true, kinderen: [6, 9] }, 45000),
      gezinRij('Samen, drie kinderen van 5, 9 en 14', { partner: true, kinderen: [5, 9, 14] }, 60000),
    ], `Per maand in ${J}, behalve de kinderbijslag`)}
${KB < J ? `<p class="subtiel">De kinderbijslag voor ${J} is nog niet bekend. In de tabel staat het bedrag van ${KB}.</p>` : ''}
<p>Heb je een ander inkomen? <a href="/toeslagen-per-inkomen/">Bekijk de tabel met meer inkomens</a>.</p>
<h2>Momenten waarop je iets moet doen</h2>
<ul>
<li><strong>Je krijgt een kind:</strong> geef de geboorte aan bij de gemeente. Daarna vraag je kinderbijslag aan bij de SVB.</li>
<li><strong>Je kind gaat naar de opvang:</strong> vraag de toeslag aan binnen drie maanden. Ben je later, dan mis je de eerste maanden.</li>
<li><strong>Je gaat <a href="/uit-elkaar-toeslagen/">uit elkaar</a> of <a href="/samenwonen-toeslagen/">samenwonen</a>:</strong> geef het door binnen vier weken.</li>
<li><strong>Je kind wordt 18:</strong> kindgebonden budget en kinderbijslag stoppen. Je kind kan dan zelf <a href="/zorgtoeslag-berekenen/">zorgtoeslag</a> krijgen.</li>
</ul>
<p>Sta je er alleen voor? Dan krijg je meer. <a href="/toeslagen-alleenstaande-ouder/">Bekijk de toeslagen voor alleenstaande ouders</a>.</p>
${bron([['Belastingdienst: kindgebonden budget', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/kindgebonden-budget/kindgebonden-budget'], ['Belastingdienst: kinderopvangtoeslag', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/kinderopvangtoeslag/kinderopvangtoeslag'], ['SVB: kinderbijslag', 'https://www.svb.nl/nl/kinderbijslag']])}`,
    faq: [
      ['Welke toeslagen kan ik krijgen met kinderen?', 'Kindgebonden budget, kinderopvangtoeslag als je werkt en opvang gebruikt, en huurtoeslag en zorgtoeslag als je inkomen niet te hoog is. Daarnaast krijg je kinderbijslag van de SVB.'],
      ['Is kinderbijslag hetzelfde als kindgebonden budget?', 'Nee. Kinderbijslag krijgt iedereen met een kind tot 18, van de SVB. Kindgebonden budget hangt af van je inkomen en spaargeld en komt van Dienst Toeslagen. Je kunt ze allebei krijgen.'],
      ['Telt kinderbijslag mee als inkomen voor toeslagen?', 'Nee. Kinderbijslag, kindgebonden budget en kinderalimentatie tellen niet mee voor je inkomen.'],
    ],
  },
  {
    slug: '/toeslagen-per-inkomen/',
    kort: 'Toeslagen per inkomen',
    title: `Hoeveel toeslag krijg ik bij mijn inkomen? Tabel ${J}`,
    description: `Zoek je inkomen op en zie hoeveel zorgtoeslag, huurtoeslag en kindgebonden budget je in ${J} per maand krijgt. Voor alleenstaanden, stellen en gezinnen.`,
    h1: `Hoeveel toeslag krijg je bij jouw inkomen?`,
    intro: `Sleep naar je inkomen en zie meteen wat je in ${J} ongeveer per maand krijgt, met de officiële bedragen.`,
    body: () => `
${samenSchuif(J, HUUR, [['Alleen', GEZINNEN[0][2]], ['Alleen, 1 kind', GEZINNEN[1][2]], ['Samen', GEZINNEN[2][2]], ['Samen, 2 kinderen', GEZINNEN[3][2]]])}
<h2>Alle bedragen in een tabel</h2>
<p>Huur je niet, dan vervalt de huurtoeslag. Het inkomen is bruto per jaar, en van jullie samen als je een toeslagpartner hebt.</p>
${GEZINNEN.map(perInkomen).join('\n')}
<h2>Deel dit overzicht</h2>
${beeldBlok('per-inkomen')}
${radarBlok('Is jouw situatie anders?', 'Met jouw huur, spaargeld en kinderen wordt het precies. En je ziet ook wat je gemeente nog geeft.')}
<h2>Tot welk inkomen krijg je iets?</h2>
${tabel(['Situatie', 'Zorgtoeslag tot', `Huurtoeslag tot (huur ${euro(HUUR)})`], GEZINNEN.map(([, naam, g]) => [naam, `ongeveer ${euro(tot(g, 'zorgtoeslag'))}`, `ongeveer ${euro(tot(g, 'huurtoeslag'))}`]), `Grenzen in ${J}, afgerond op € 500`)}
<p>De precieze grenzen staan bij <a href="/inkomensgrenzen-toeslagen/">inkomensgrenzen per toeslag</a>. Weet je niet welk inkomen telt? Lees wat je <a href="/toetsingsinkomen/">toetsingsinkomen</a> is.</p>
<h2>Verdien je meer in de loop van het jaar?</h2>
<p>Dan gaat je toeslag omlaag. Geef het meteen door, dan hoef je later niets terug te betalen. <a href="/hoger-inkomen-toeslag/">Bereken wat een hoger inkomen doet met je toeslag</a>.</p>
${bron([[`Belastingdienst: toeslagen ${J}`, `https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen-${J}/topics/veranderingen-toeslagen-${J}`]])}
<p class="subtiel">Alle bedragen zijn uitgerekend met dezelfde <a href="/bronnen/">officiële cijfers</a> als onze rekenhulpen.</p>`,
    faq: [
      [`Hoeveel zorgtoeslag krijg ik met een inkomen van € 30.000 in ${J}?`, `Woon je alleen, dan is het ongeveer ${maand(reken({ partner: false }, 30000).zorgtoeslag)} per maand. Met een toeslagpartner en samen € 30.000 is het ongeveer ${maand(reken({ partner: true }, 30000).zorgtoeslag)} per maand.`],
      ['Is dit mijn bruto of netto inkomen?', 'Bruto per jaar, met vakantiegeld. Officieel heet het je toetsingsinkomen. Heb je een toeslagpartner, dan tel je jullie inkomens op.'],
      ['Waarom staat er in de tabel iets anders dan bij mijn eigen berekening?', 'De schuif en de tabel gaan uit van een huur van € 700 en weinig spaargeld. Bij jou kan dat anders zijn. Vul je eigen gegevens in bij de ToeslagenRadar of een rekenhulp.'],
    ],
  },
];
