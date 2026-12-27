// ToeslagenRadar (/toeslagenradar/): één intake voor alles wat bij je situatie
// kan passen. De vragen staan in de HTML (ook leesbaar zonder JavaScript);
// public/js/radar-app.js toont ze één voor één en maakt de uitslag met
// src/calc/radar.js. Niets verlaat het apparaat.
import { icoon } from './layout.js';
import { NIEUWSTE_JAAR } from '../calc/params-officieel.js';
import { SPEELT, KRIJGT, ZEKERHEID, spaarKeuzes } from '../calc/radar.js';

const J = NIEUWSTE_JAAR;
const keuze = (type, naam, waarde, tekst, extra = '') => `<label class="rd-keuze"><input type="${type}" name="${naam}" value="${waarde}"${extra}><span>${tekst}</span></label>`;
const groep = (legend, hint, inhoud, id) => `<fieldset class="rd-groep"><legend>${legend}</legend>${hint ? `<p class="hint" id="${id}">${hint}</p>` : ''}<div class="rd-keuzes">${inhoud}</div></fieldset>`;
const veld = (id, naam, label, hint, attrs, voor = '', na = '') => `<div class="rd-veld"><label for="${id}">${label}</label>${hint ? `<p class="hint" id="${id}-h">${hint}</p>` : ''}<div class="rd-invoer">${voor ? `<span aria-hidden="true">${voor}</span>` : ''}<input id="${id}" name="${naam}" ${attrs}${hint ? ` aria-describedby="${id}-h"` : ''}>${na ? `<span aria-hidden="true">${na}</span>` : ''}</div></div>`;
const GELD = 'type="text" inputmode="decimal" autocomplete="off"';
const TAL = (min, max) => `type="number" inputmode="numeric" min="${min}" max="${max}" autocomplete="off"`;

const S = spaarKeuzes(false, J);
const STAPPEN = [
  ['Over jou', `${groep('Heb je een toeslagpartner?', 'Je bent getrouwd, of je woont samen en hebt bijvoorbeeld samen een kind of een huis.', keuze('radio', 'partner', 'nee', 'Nee, ik ben alleen') + keuze('radio', 'partner', 'ja', 'Ja, we zijn met z’n tweeën'), 'rd-h-partner')}
${veld('rd-leeftijd', 'leeftijd', 'Hoe oud ben je?', '', TAL(16, 110), '', 'jaar')}`],
  ['Je woning', `${groep('Hoe woon je?', '', keuze('radio', 'wonen', 'huur', 'Huurwoning') + keuze('radio', 'wonen', 'kamer', 'Kamer') + keuze('radio', 'wonen', 'koop', 'Koopwoning') + keuze('radio', 'wonen', 'anders', 'Bij iemand in huis'), 'rd-h-wonen')}
<div data-als="wonen=huur" hidden>
${veld('rd-huur', 'kaleHuur', 'Wat is je kale huur per maand?', 'Zonder servicekosten, gas, water en licht. Het staat in je huurbrief.', GELD, '€')}
${veld('rd-mede', 'medebewoners', 'Wonen er nog andere volwassenen bij je in huis?', 'Tel jezelf, je partner en kinderen onder de 18 niet mee.', TAL(0, 10))}
<div data-als="medebewoners>0" hidden>${veld('rd-inkmede', 'inkomenMedebewoners', 'Wat verdienen zij samen per jaar?', 'Bruto. Weet je het niet precies, schat het dan.', GELD, '€')}</div>
</div>`],
  ['Kinderen', `${groep('Hoeveel kinderen onder de 18 heb je?', '', ['Geen', 1, 2, 3, 4, 5, 6].map((x, i) => keuze('radio', 'aantal', i, x)).join(''), 'rd-h-kind')}
<div data-als="aantal>0" hidden>
<fieldset class="rd-groep"><legend>Hoe oud zijn ze?</legend><div class="rd-leeftijden" data-leeftijden></div></fieldset>
${groep('Gaan ze naar de opvang?', 'Kinderdagverblijf, buitenschoolse opvang of een gastouder.', keuze('radio', 'opvang', 'nee', 'Nee') + keuze('radio', 'opvang', 'ja', 'Ja'), 'rd-h-opv')}
<div data-als="opvang=ja" hidden>${veld('rd-uren', 'opvangUren', 'Hoeveel uur opvang per kind per maand?', 'Twee dagen dagopvang is ongeveer 95 uur per maand. Drie middagen bso is ongeveer 45 uur.', TAL(1, 230), '', 'uur')}</div>
</div>`],
  ['Inkomen en spaargeld', `${veld('rd-inkomen', 'inkomen', 'Wat is je bruto inkomen?', 'Loon, uitkering, AOW, pensioen of winst. Met een toeslagpartner: van jullie samen. Een schatting is goed genoeg.', GELD, '€')}
${groep('Is dat bedrag per jaar of per maand?', '', keuze('radio', 'periode', 'jaar', 'Per jaar', ' checked') + keuze('radio', 'periode', 'maand', 'Per maand'), 'rd-h-per')}
<p class="rd-omgerekend" data-omgerekend role="status"></p>
${groep('Hoeveel spaargeld en beleggingen heb je op 1 januari?', 'Je eigen huis telt niet mee. Met een toeslagpartner: van jullie samen.', ['laag', 'midden', 'hoog'].map((x) => keuze('radio', 'spaargeld', x, `<span data-spaar="${x}">${S.tekst[x]}</span>`)).join(''), 'rd-h-spaar')}`],
  ['Wat speelt er?', groep('Kies alles wat bij je past', 'Past er niets? Ga dan verder.', Object.entries(SPEELT).map(([k, t]) => keuze('checkbox', 'speelt', k, t)).join(''), 'rd-h-speelt')],
  ['Bijna klaar', `${groep('Welke toeslagen krijg je nu al?', 'Dan zien we wat je misschien laat liggen.', Object.entries(KRIJGT).map(([k, t]) => keuze('checkbox', 'krijgt', k, t)).join('') + keuze('checkbox', 'krijgt', 'geen', 'Ik krijg nog niets'), 'rd-h-krijgt')}
${veld('rd-plaats', 'plaats', 'Wat is je postcode of gemeente? (mag je overslaan)', 'Dan zoeken we ook de regels van je gemeente erbij. De vier cijfers zijn genoeg.', 'type="text" autocomplete="off" placeholder="bijv. 3511 of Utrecht"')}
<p class="melding" data-plaats-fout role="alert" hidden></p>`],
];

export const radarBeeld = `<svg class="rd-beeld" viewBox="0 0 320 320" aria-hidden="true" focusable="false"><g class="rd-ringen"><circle cx="160" cy="160" r="150"/><circle cx="160" cy="160" r="112"/><circle cx="160" cy="160" r="74"/><circle cx="160" cy="160" r="36"/><path d="M160 10v300M10 160h300"/></g><g class="rd-straal"><path d="M160 160V10a150 150 0 0 1 106 44z"/></g><g data-stippen></g><circle class="rd-jij" cx="160" cy="160" r="13"/><text class="rd-jij-t" x="160" y="164" text-anchor="middle">jij</text></svg>`;

// Blok op de startpagina: de Radar als de volledige versie van de snelle check
export const radarHome = `<section class="rd-band" aria-labelledby="rd-band-kop">
<div class="rd-band-beeld">${radarBeeld.replace('<g data-stippen></g>', '<g class="rd-stippen"><circle class="s-erbij" cx="196" cy="128" r="9"/><circle class="s-erbij" cx="118" cy="196" r="9"/><circle class="s-lager" cx="236" cy="206" r="8"/><circle class="s-erbij" cx="92" cy="96" r="8"/><circle class="s-let-op" cx="188" cy="262" r="7"/><circle class="s-lager" cx="54" cy="176" r="7"/></g>')}</div>
<div><p class="rd-label">ToeslagenRadar ${J}</p>
<h2 id="rd-band-kop">Laat geen geld liggen</h2>
<p>Zes korte vragen, daarna zie je alles op één scherm: je toeslagen in euro’s, hulp bij je energierekening, geld van je gemeente en subsidies. Met wat je moet doen en hoe zeker het is.</p>
<p class="rd-band-knoppen"><a class="knop" href="/toeslagenradar/">Start de ToeslagenRadar</a> <a class="knop-licht" href="/regelingen-gemeente/">Alleen je gemeente bekijken</a></p>
<p class="rd-klein">Gratis, zonder account. Je antwoorden blijven op je apparaat.</p></div>
</section>`;

// Op elke pagina over geld of een regeling: de weg naar de Radar, met de situatie van die pagina
// alvast ingevuld. Wat achter # staat, blijft in de browser en gaat niet mee naar een server.
const RADAR_OP = {
  '/toeslagen-aanvragen/': ['Weet je al wat je kunt aanvragen?', 'Je ziet per toeslag het bedrag, de papieren en waar je hem aanvraagt.'],
  '/samenwonen-toeslagen/': ['Wat krijgen jullie samen?', 'Samenwonen verandert je toeslagen. Zie in één keer wat er overblijft en wat erbij komt.', 'partner=ja'],
  '/uit-elkaar-toeslagen/': ['Waar heb je nu alleen recht op?', 'Na een scheiding krijg je vaak meer toeslag. Zie alles wat bij je nieuwe situatie past.', 'partner=nee'],
  '/toeslagpartner/': ['Reken alles door, met of zonder toeslagpartner', 'Je ziet meteen al je toeslagen, niet maar één.'],
  '/toeslagen-alleenstaande-ouder/': ['Krijg je alles voor jou en je kinderen?', 'De Radar telt je toeslagen op en zoekt ook geld van je gemeente.', 'partner=nee&kinderen=1'],
  '/toeslagen-aow/': ['Kijk ook naar de rest', 'Naast toeslagen zijn er de AIO-aanvulling, kwijtschelding en hulp van je gemeente.'],
  '/toeslagen-student/': ['Waar heb jij als student recht op?', 'Zie je toeslagen in euro’s en wat je gemeente nog doet.', 'speelt=student'],
  '/hoger-inkomen-toeslag/': ['Wat blijft er over als je meer verdient?', 'Vul je nieuwe inkomen in en zie al je toeslagen opnieuw.', 'speelt=inkomen'],
  '/toetsingsinkomen/': ['Weet je je inkomen? Kijk wat je krijgt', 'Met dat ene bedrag zoekt de Radar al je toeslagen en regelingen op.'],
  '/toeslag-terugbetalen/': ['Misschien laat je ergens anders geld liggen', 'Moet je terugbetalen? Kijk dan ook wat je nog níet krijgt.'],
  '/uitbetaaldatum-toeslagen/': ['Krijg je alles waar je recht op hebt?', 'Kijk of er een toeslag of regeling bij hoort die je nu nog mist.'],
  '/verhuizen-checklist/': ['Nieuw huis, andere toeslag', 'Een andere huur of gemeente verandert wat je krijgt. Reken het opnieuw uit.'],
  '/noodfonds-energie/': ['Er is meer dan het Noodfonds', 'Kijk ook naar je toeslagen, kwijtschelding en hulp van je gemeente.', 'speelt=energie'],
  '/warmterekening-niet-betalen/': ['Meer inkomen helpt ook', 'Kijk of je een toeslag of hulp van je gemeente mist.', 'speelt=energie,warmtenet'],
  '/energie-besparen/': ['Hulp bij je energierekening', 'Zie of je toeslagen mist en welke hulp er voor je energiekosten is.', 'speelt=energie'],
  '/energiesubsidie/': ['Zoek ook je andere regelingen op', 'De Radar zet subsidies, toeslagen en hulp van je gemeente in één lijst.', 'speelt=verbouwen&wonen=koop'],
  '/laadpaal-vergoeding/': ['Zoek ook je andere regelingen op', 'De Radar zet vergoedingen, subsidies en toeslagen in één lijst.', 'speelt=laadpaal'],
  '/einde-salderen-thuisbatterij/': ['Zoek ook je andere regelingen op', 'De Radar zet subsidies, toeslagen en hulp van je gemeente in één lijst.', 'speelt=zon'],
  '/regelingen-gemeente/': ['Krijg je ook alles van het Rijk?', 'De Radar zet je gemeente en je toeslagen in één lijst, met bedragen.'],
  '/individuele-inkomenstoeslag/': ['Al jaren weinig geld? Er is vaak meer', 'Kijk ook naar je toeslagen, kwijtschelding en bijzondere bijstand.', 'speelt=lang'],
  '/eigen-risico-berekenen/': ['Betaal je veel aan zorg?', 'Kijk of je zorgtoeslag, belasting of hulp van je gemeente mist.', 'speelt=zorgkosten'],
  '/brief-uitleggen/': ['Is je brief duidelijk? Kijk dan of je alles krijgt', 'Wie één regeling mist, mist er vaak meer.'],
  '/brief-van-toeslagen/': ['Is je brief duidelijk? Kijk dan of je alles krijgt', 'Wie één regeling mist, mist er vaak meer.'],
  '/besparen/': ['Minder betalen is de helft. Krijg je ook alles?', 'Kijk welke toeslagen en regelingen bij je passen.'],
};
export const RADAR_PAGINAS = Object.keys(RADAR_OP);
export function naarRadar(slug, body = '') {
  const r = RADAR_OP[slug];
  // Heeft de pagina zelf al een knop naar de Radar, dan geen tweede
  if (!r || /class="knop"[^>]*href="\/toeslagenradar\//.test(body)) return '';
  return `<section class="naar-radar" aria-labelledby="naar-radar"><h2 id="naar-radar">${r[0]}</h2><p>${r[1]} Zes vragen, gratis en zonder account.</p>
<p><a class="knop" href="/toeslagenradar/${r[2] ? `#${r[2].replace(/&/g, '&amp;')}` : ''}">Start de ToeslagenRadar</a></p></section>`;
}

export const radarPaginas = [
  {
    slug: '/toeslagenradar/',
    kort: 'ToeslagenRadar',
    title: `Waar heb ik recht op? Doe de ToeslagenRadar ${J}`,
    description: `Zes korte vragen en je ziet welke toeslagen en regelingen bij je passen in ${J}: met bedragen, papieren en stappen. Gratis, zonder account of DigiD.`,
    h1: 'Waar heb jij recht op?',
    intro: `Laat geen geld liggen. Beantwoord zes korte vragen en zie welke toeslagen en regelingen in ${J} mogelijk bij jouw situatie passen, met het bedrag en de volgende stap.`,
    script: ['radar-app.js'],
    zonderZij: true,
    body: () => `
<section class="rd" data-radar aria-labelledby="rd-kop">
<h2 class="skip" id="rd-kop">ToeslagenRadar</h2>
<div class="rd-vak" data-radar-vragen>
<div class="rd-links">
<div class="rd-voortgang" data-voortgang hidden><p role="status">Vraag <b data-nu>1</b> van ${STAPPEN.length}</p><div class="rd-balk"><i></i></div></div>
<form data-radar-form novalidate>
${STAPPEN.map(([kop, html], i) => `<div class="rd-stap" data-stap="${i + 1}"><h3 tabindex="-1">${kop}</h3>
${html}</div>`).join('\n')}
<p class="melding" data-fout role="alert" hidden></p>
<div class="rd-knoppen"><button type="button" class="knop-licht" data-terug hidden>${icoon('pijl-terug', 'klein')} Terug</button><button type="submit" class="knop" data-verder>Bekijk mijn uitslag</button></div>
<p class="rd-klein">${icoon('slot', 'klein')} Je antwoorden blijven op je apparaat. Overslaan mag, dan is de uitslag minder precies.</p>
</form>
<noscript><p class="melding">De Radar rekent in je browser en heeft JavaScript nodig. Zonder JavaScript kun je <a href="/alle-regelingen/">alle regelingen op een rij</a> bekijken.</p></noscript>
</div>
<aside class="rd-rechts" aria-hidden="true">${radarBeeld}<p class="rd-teller" data-teller>Je Radar is nog leeg. Bij elke vraag komt er meer in beeld.</p></aside>
</div>
<div data-radar-uit></div>
</section>
<h2>Hoe zeker is de uitslag?</h2>
<p>Niet alles is uit te rekenen. Daarom staat bij elke regeling hoe zeker het is.</p>
<dl class="rd-zeker">${Object.entries(ZEKERHEID).map(([k, z]) => `<div><dt><span class="rd-merk m-${k}">${z.naam}</span></dt><dd>${z.uitleg}</dd></div>`).join('')}</dl>
<h2>Wat zit er in de ToeslagenRadar?</h2>
<ul>
<li><strong>Toeslagen in euro’s:</strong> <a href="/zorgtoeslag-berekenen/">zorgtoeslag</a>, <a href="/huurtoeslag-berekenen/">huurtoeslag</a>, <a href="/kindgebonden-budget-berekenen/">kindgebonden budget</a>, <a href="/kinderopvangtoeslag-berekenen/">kinderopvangtoeslag</a> en <a href="/kinderbijslag-berekenen/">kinderbijslag</a>.</li>
<li><strong>Je energierekening:</strong> vanaf welk bedrag je kans maakt op het <a href="/noodfonds-energie/">Noodfonds Energie</a>, en <a href="/energiesubsidie/">subsidie voor je woning</a>.</li>
<li><strong>Je gemeente:</strong> <a href="/regelingen-gemeente/">inkomenstoeslag, bijzondere bijstand en kwijtschelding</a>, met de regels van de gemeente waar je woont.</li>
<li><strong>Voorkomen dat je terugbetaalt:</strong> een seintje als <a href="/hoger-inkomen-toeslag/">je inkomen</a> of <a href="/vermogensgrens-toeslagen/">je spaargeld</a> verandert.</li>
</ul>
<p>Wil je maar één toeslag uitrekenen? Dan is de <a href="/#check">gewone rekenhulp</a> sneller. Kom je er niet uit? <a href="/vraag/" data-helder>Vraag het Helder</a>.</p>
<p class="bron">De bedragen komen van Dienst Toeslagen, de Rijksoverheid en de SVB en worden elke dag gecontroleerd. <a href="/bronnen/">Bekijk alle bronnen</a>. Partnerlinks hebben geen invloed op de uitslag: ze staan er niet in. <a href="/over/">Zo verdienen we geld</a>.</p>`,
    faq: [
      ['Welke toeslagen heb ik recht op?', 'Dat hangt af van je inkomen, je spaargeld, je woning en je gezin. De bekendste zijn zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag. De ToeslagenRadar rekent ze alle vier uit en zoekt ook naar hulp van je gemeente en voor je energierekening.'],
      ['Weet ik na de Radar zeker dat ik geld krijg?', 'Nee. De Radar geeft een indicatie met de officiële regels. Dienst Toeslagen, je gemeente of een andere instantie beslist. Bij elke regeling staat hoe zeker de uitslag is.'],
      ['Wat gebeurt er met mijn antwoorden?', 'Ze blijven op je eigen apparaat en gaan niet naar ons of iemand anders. Je kunt je uitslag bewaren in je browser. Dat gebeurt alleen als je daar zelf op klikt, en je kunt alles weer wissen.'],
      ['Hoe vaak moet ik de check doen?', 'Eén keer per jaar in januari is een goed begin, want dan veranderen de bedragen. Doe hem ook als je inkomen, je huur of je gezin verandert.'],
      ['Kan ik nog geld krijgen over een eerder jaar?', 'Ja, vaak wel. Zorgtoeslag, huurtoeslag en kindgebonden budget kun je aanvragen tot en met 31 december van het jaar erna. De Radar laat zien voor welk jaar dat nog kan.'],
    ],
  },
];
