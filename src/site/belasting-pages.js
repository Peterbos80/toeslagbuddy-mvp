// Geld dat je via je belastingaangifte krijgt:
//   /combinatiekorting-berekenen/  de IACK volgens de tabel, en wat je er echt aan overhoudt (src/calc/iack.js)
//   /belasting-terugvragen/        over de afgelopen 5 jaar; de jaren en einddata schuiven vanzelf mee
// Alle regels komen van belastingdienst.nl en rijksoverheid.nl.
import { tabel } from './tabellen.js';
import { euro } from '../calc/toeslagen.js';
import { iack, IACK, IACK_JAREN, IACK_MAX, iackTabel } from '../calc/iack.js';

const BD = 'https://www.belastingdienst.nl/wps/wcm/connect';
const IB = `${BD}/bldcontentnl/belastingdienst/prive/inkomstenbelasting`;
const HK = `${IB}/heffingskortingen_boxen_tarieven/heffingskortingen`;
const bron = (lijst) => `<p class="bron">Bronnen: ${lijst.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(' · ')} (gecontroleerd op 27 december 2026).</p>`;
const procent = (x) => `${(x * 100).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 3 })}%`;

/** De vijf jaren waarover je nu nog aangifte kunt doen, oudste eerst. */
export function terugJaren(nu = new Date()) {
  const j = nu.getFullYear();
  return Array.from({ length: 5 }, (_, i) => ({ jaar: j - 5 + i, tot: j + i }));
}

const J = Math.max(...IACK_JAREN);
const T = IACK[J];
const inkomens = [10000, 15000, 20000, 25000, 30000, 35000, 45000];
const rijJaar = (j) => { const t = IACK[j]; return [String(j), euro(t.drempel), procent(t.perc), euro(t.max), `vanaf ${euro(t.vol)}`]; };

function iackFormulier() {
  const chips = (naam, legend, opties, hint = '') => `<fieldset class="mb-vraag"><legend>${legend}</legend>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="mb-chips">${opties.map(([w, t, aan]) => `<label class="mb-chip"><input type="radio" name="${naam}" value="${w}"${aan ? ' checked' : ''}><span>${t}</span></label>`).join('')}</div></fieldset>`;
  const veld = (id, naam, label, hint) => `<div class="mb-veld"><label for="${id}">${label}</label><input id="${id}" name="${naam}" inputmode="numeric" autocomplete="off" aria-describedby="${id}-h"><p class="hint" id="${id}-h">${hint}</p></div>`;
  return `<section class="helder-blok" data-iack aria-labelledby="ia-kop">
<h2 id="ia-kop">Hoeveel combinatiekorting krijg je?</h2>
<form novalidate>
${chips('jaar', 'Voor welk jaar?', [...IACK_JAREN].reverse().map((j) => [j, j, j === J]))}
${chips('kind', 'Heb je een kind dat op 1 januari van dat jaar jonger was dan 12?', [['ja', 'Ja', true], ['nee', 'Nee']])}
${chips('thuis', 'Hoort je kind minstens 6 maanden bij jouw huishouden, of ben je co-ouder?', [['ja', 'Ja', true], ['nee', 'Nee']], 'Co-ouder: je kind is minstens 156 dagen per jaar bij elke ouder.')}
<div class="mb-velden">${veld('ia-inkomen', 'inkomen', 'Jouw loon per jaar, bruto', 'Met vakantiegeld. Het staat op je jaaropgaaf.')}</div>
${chips('partner', 'Heb je langer dan 6 maanden een fiscale partner?', [['nee', 'Nee', true], ['ja', 'Ja']], 'Bijvoorbeeld als je getrouwd bent, of samenwoont en samen een kind hebt.')}
<div class="mb-velden" data-partner hidden>${veld('ia-partner', 'inkomenPartner', 'Loon van je partner per jaar, bruto', 'De korting is voor degene die het minst verdient.')}</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-iack-uit aria-live="polite"></div>
</section>`;
}

export const belastingPaginas = [
  {
    slug: '/combinatiekorting-berekenen/',
    kort: 'Combinatiekorting',
    title: `Combinatiekorting (IACK) ${J} berekenen: wat hou je over?`,
    description: `Werk je en heb je een kind jonger dan 12? Bereken je combinatiekorting voor ${J} en ${J - 1}, en zie hoeveel je er echt van overhoudt. Met de tabel en de afbouw.`,
    h1: `Combinatiekorting ${J} berekenen`,
    intro: `Werk je en heb je een kind jonger dan 12 jaar? Dan betaal je minder belasting: in ${J} hoogstens ${euro(T.max)}. Hier zie je ook wat je er echt van overhoudt.`,
    script: ['iack-app.js'],
    body: () => `
${iackFormulier()}
<h2>Hoeveel is het bij jouw inkomen?</h2>
<p>Een korting gaat van je belasting af. Betaal je weinig belasting, dan krijg je niet de hele korting. Daarom staat in de laatste kolom wat er echt overblijft voor iemand met alleen loon.</p>
${tabel(['Loon per jaar', `Korting volgens de tabel ${J}`, 'Wat je echt overhoudt'], inkomens.map((x) => { const r = iack({ jaar: J, inkomen: x }); return [euro(x), euro(Math.round(iackTabel(x, J))), euro(r.recht ? r.voordeel : 0)]; }), `Combinatiekorting ${J} per inkomen`)}
<h2 id="voorwaarden">Wanneer krijg je de combinatiekorting?</h2>
<ul>
<li>Je kind is op 1 januari jonger dan 12 jaar. Voor ${J}: geboren na 31 december ${J - 13}.</li>
<li>Je kind hoort minstens 6 maanden van het jaar bij jouw huishouden, of je bent co-ouder.</li>
<li>Je verdient met werk meer dan ${euro(T.drempel)} in ${J}.</li>
<li>Je hebt geen fiscale partner, of je verdient minder dan je partner.</li>
</ul>
<p>Voor een pleegkind waarvoor je een pleegvergoeding krijgt, geldt de korting niet.</p>
<h2 id="afbouw">De korting wordt vanaf 2027 kleiner</h2>
<p>De combinatiekorting verdwijnt in 9 stappen, voor alle ouders. 2027 is de eerste stap.</p>
${tabel(['Jaar', 'Je verdient meer dan', 'Percentage', 'Hoogstens', 'Het hoogste bedrag krijg je'], IACK_JAREN.map(rijJaar), 'De combinatiekorting per jaar')}
<p>In 2025 was het hoogstens ${euro(IACK_MAX[2025])}. De bedragen zijn voor mensen die nog geen AOW krijgen. Met AOW is de korting ongeveer de helft.</p>
<h2 id="aanvragen">Zo krijg je het geld</h2>
<ol>
<li><strong>Achteraf:</strong> doe belastingaangifte. De korting wordt dan vanzelf berekend. Je hoeft hem niet apart aan te vragen.</li>
<li><strong>Nu al, elke maand:</strong> vraag een <a href="${BD}/nl/voorlopige-aanslag/voorlopige-aanslag" rel="noopener">voorlopige aanslag</a> aan. Dan komt het geld verdeeld over het jaar.</li>
<li><strong>Vergeten in eerdere jaren?</strong> Je kunt tot 5 jaar terug nog aangifte doen. <a href="/belasting-terugvragen/">Zo vraag je het terug</a>.</li>
</ol>
<h2 id="arbeidskorting">Arbeidskorting en algemene heffingskorting</h2>
<p>Die twee kortingen verrekent je werkgever al met je loon. Bij de combinatiekorting gebeurt dat niet. Daarom missen ouders die nooit aangifte doen vooral deze.</p>
${tabel(['Korting', `Hoogstens in ${J}`, 'Wordt kleiner vanaf'], [['Algemene heffingskorting', euro(T.ahk.max), euro(T.ahk.vanaf)], ['Arbeidskorting', euro(T.ak[3][1]), euro(T.ak[3][3])], ['Combinatiekorting', euro(T.max), 'niet, je houdt het hoogste bedrag']], `Heffingskortingen in ${J}`)}
<h2>Kijk ook wat je aan toeslagen krijgt</h2>
<p>Met jonge kinderen heb je vaak ook recht op kindgebonden budget, en op kinderopvangtoeslag als je werkt. De <a href="/toeslagenradar/">ToeslagenRadar</a> zoekt alles in één keer voor je op.</p>
${bron([[`Tabel combinatiekorting ${J}`, `${HK}/inkomensafhankelijke_combikorting/inkomensafhankelijke-combinatiekorting-${J}`], ['Voorwaarden', `${BD}/nl/aftrek-en-kortingen/content/voorwaarden-inkomensafhankelijke-combinatiekorting`], ['Tarieven en kortingen', `${BD}/nl/voorlopige-aanslag/content/voorlopige-aanslag-tarieven-en-heffingskortingen`], ['Rijksoverheid, afbouw', 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/inkomstenbelasting/wat-is-een-heffingskorting-en-welke-heffingskortingen-zijn-er']])}`,
    faq: [
      ['Moet ik de combinatiekorting aanvragen?', 'Nee, niet apart. Je vult je belastingaangifte in en de Belastingdienst rekent de korting zelf uit. Doe je geen aangifte, dan krijg je hem meestal niet.'],
      ['Wie krijgt de combinatiekorting: ik of mijn partner?', 'De partner met het laagste inkomen uit werk. Diegene moet wel meer verdienen dan de ondergrens. Zijn jullie korter dan 6 maanden fiscale partners, dan telt je partner niet mee.'],
      ['Waarom krijg ik minder dan in de tabel staat?', 'Omdat een korting nooit hoger is dan de belasting die je betaalt. Bij een laag loon gaat er door de andere kortingen al veel belasting af. Dan blijft er weinig over om mee te verrekenen.'],
      ['Verandert mijn toeslag door de combinatiekorting?', 'Nee. De korting verlaagt je belasting, niet je inkomen. Je toetsingsinkomen blijft dus hetzelfde.'],
      ['Verdwijnt de combinatiekorting?', 'Ja, stap voor stap. Vanaf 2027 gaat het hoogste bedrag in 9 stappen omlaag, voor alle ouders.'],
    ],
  },
  {
    slug: '/belasting-terugvragen/',
    kort: 'Belasting terugvragen',
    get title() { const j = terugJaren()[0]; return `Belasting terugvragen over ${j.jaar} tot ${j.jaar + 4}: zo doe je het`; },
    get description() { const j = terugJaren()[0]; return `Nooit aangifte gedaan? Je kunt tot 5 jaar terug belasting terugkrijgen. Over ${j.jaar} kan dat tot en met 31 december ${j.tot}. Zie of je kans maakt en wat je nodig hebt.`; },
    h1: 'Belasting terugvragen over de afgelopen 5 jaar',
    get intro() { const j = terugJaren()[0]; return `Kreeg je geen brief van de Belastingdienst? Dan kun je toch geld terugkrijgen. Over ${j.jaar} kan dat alleen nog tot en met 31 december ${j.tot}.`; },
    body: () => {
      const r = terugJaren();
      return `
<section class="helder-blok"><p class="bd-kop">Eerste einddatum</p><p class="bd-datum">31 december ${r[0].tot}</p><p>Dan moet je aangifte over ${r[0].jaar} binnen zijn. Daarna krijg je over dat jaar niets meer terug.</p>
<p><a class="knop" href="https://mijn.belastingdienst.nl" rel="noopener">Naar Mijn Belastingdienst</a></p></section>
${tabel(['Belasting over', 'Aangifte uiterlijk binnen op'], r.map((x) => [String(x.jaar), `31 december ${x.tot}`]), 'Tot wanneer kun je nog aangifte doen?')}
<p>Dit geldt als je géén brief kreeg dat je aangifte moet doen. Kreeg je die wel, dan geldt de datum in de brief. Snap je de brief niet? <a href="/brief-uitleggen/">BriefBuddy legt hem uit</a>.</p>
<h2 id="kans">Wanneer maak je kans?</h2>
<p>Je werkgever houdt elke maand belasting in alsof je het hele jaar hetzelfde verdient. Klopt dat niet, dan heb je vaak te veel betaald.</p>
<ul>
<li><strong>Je had een bijbaan of vakantiebaan</strong> naast je studie. De Belastingdienst noemt dat zelf een grote kans.</li>
<li><strong>Je begon of stopte dat jaar met werken,</strong> bijvoorbeeld na je studie.</li>
<li><strong>Je werkt en hebt een kind jonger dan 12.</strong> Dan kun je <a href="/combinatiekorting-berekenen/">combinatiekorting</a> krijgen. Je werkgever verrekent die niet met je loon.</li>
<li><strong>Je had aftrekposten,</strong> zoals <a href="/familie/rekenhulp/zorgkosten/">zorgkosten</a> die niet vergoed zijn, giften of hypotheekrente.</li>
<li><strong>Je kreeg dat jaar voor het eerst AOW.</strong></li>
<li><strong>Je woonde maar een deel van het jaar in Nederland</strong> en kreeg hier loon of een uitkering.</li>
</ul>
<h2 id="stappen">Zo doe je het</h2>
<ol>
<li><strong>Log in met je DigiD</strong> op Mijn Belastingdienst en kies het jaar.</li>
<li><strong>Controleer wat er al is ingevuld.</strong> Pak je jaaropgaaf erbij. Vul aan wat er ontbreekt, zoals aftrekposten.</li>
<li><strong>Kijk naar het bedrag onderaan.</strong> Je ziet meteen of je geld terugkrijgt. Zolang je niets verstuurt, heb je nog geen aangifte gedaan.</li>
<li><strong>Krijg je geld terug? Verstuur de aangifte.</strong> Heel kleine bedragen betaalt de Belastingdienst niet uit. Over 2025 krijg je geld vanaf € 19.</li>
<li><strong>Doe hetzelfde voor de andere jaren.</strong> Elk jaar is een aparte aangifte.</li>
</ol>
<p class="let-op"><strong>Zie je dat je moet bijbetalen?</strong> Boven een klein bedrag ben je verplicht om aangifte te doen, ook zonder brief. Over 2025 is dat vanaf € 58.</p>
<h2 id="hulp">Kom je er niet uit?</h2>
<p>Er is gratis hulp, bijvoorbeeld bij de sociaal raadslieden in je gemeente of in de bibliotheek. Ben je lid van een vakbond of ouderenbond? Vraag het daar ook. Of bel de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Vraagt iemand een deel van je teruggave als betaling? Kijk dan eerst zelf: de aangifte invullen kost niets.</p>
<h2 id="toeslagen">Ook toeslag kun je nog over vorig jaar krijgen</h2>
<p>Toeslag over ${r[0].tot - 1} vraag je aan tot en met 31 december ${r[0].tot}. <a href="/toeslagen-aanvragen/">Zo werkt dat</a>. Aftrekposten verlagen je <a href="/toetsingsinkomen/">toetsingsinkomen</a>, en dat telt weer mee voor je toeslag.</p>
<p><a class="knop-licht" href="/toeslagenradar/">Zoek ook je toeslagen en regelingen</a></p>
${bron([['Belastingdienst, tot 5 jaar terug', `${IB}/hoe_werkt_inkomstenbelasting/aangifte_doen/hoeveel-jaar-terug-belastingaangifte-doen`], ['Belastingdienst, wanneer terugvragen', `${IB}/belasting_betalen_terugvragen/check_of_u_belasting_terugkrijgt/wanneer_belasting_terug`], ['Belastingdienst, moet ik aangifte doen', `${BD}/nl/belastingaangifte/content/moet_ik_aangifte_doen`], ['Belastingdienst, bijbaan', `${BD}/nl/jongeren/content/ik-heb-een-bijbaantje-of-vakantiebaantje-gehad-krijg-ik-geld-terug`]])}`;
    },
    get faq() {
      const r = terugJaren();
      return [
        ['Hoeveel jaar terug kan ik belasting terugvragen?', `Vijf jaar. In ${r[0].tot} kun je dus nog aangifte doen over ${r[0].jaar}. Die moet uiterlijk 31 december ${r[0].tot} binnen zijn.`],
        ['Krijg ik een boete als ik zo laat aangifte doe?', 'Niet als je geen brief kreeg en geld terugkrijgt. Kreeg je wel een brief, dan moest je aangifte doen voor de datum in die brief.'],
        ['Kan ik kijken zonder iets te versturen?', 'Ja. Je vult de aangifte in en ziet wat je terugkrijgt. Pas als je hem verstuurt, heb je aangifte gedaan.'],
        ['Wat heb ik nodig?', 'Je DigiD, je jaaropgaaf van dat jaar en je rekeningnummer. Jaaropgaaf kwijt? Vaak staat je loon al ingevuld. Je kunt hem ook opvragen bij je werkgever.'],
      ];
    },
  },
];
