// Voor hulpverleners (/hulpverleners/).
//
// Doel, vanuit wat deze groep nodig heeft: in een minuut weten of een cliënt geld
// misloopt of straks moet terugbetalen, wat je dan moet doen, en dat meteen voor
// het dossier hebben. Eerst de uitkomst laten zien, dan pas iets vragen; één
// cliënt is de gewone route, een hele lijst uit Excel de tweede.
// Onderbouwing: docs/validatie-bewindvoerders.md.
import { KGB_JAAR } from '../calc/params-officieel.js';
import { icoon, formulier, uitlegVideo } from './layout.js';
import { tabel } from './tabellen.js';
import { KOLOMMEN, checkClient, oordeel, controlemomenten } from '../calc/pro.js';
import { REKENJAREN, euro } from '../calc/toeslagen.js';

const NIEUW = REKENJAREN[0];

// Voorbeelden: de bedragen komen bij elke bouw uit de rekenmotor, nooit met de hand
const VOORBEELDEN = [
  {
    wie: 'Vrouw van 42, woont alleen',
    situatie: `Inkomen ${euro(18500)}, huur ${euro(690)}. Krijgt alleen zorgtoeslag.`,
    rij: { leeftijd: '42', inkomen: '18500', vermogen: '1200', huurt: 'ja', kale_huur: '690', voorschot_zorgtoeslag: '140' },
    doen: 'Huurtoeslag aanvragen',
  },
  {
    wie: 'Gezin met twee kinderen',
    situatie: `Inkomen steeg van ${euro(36000)} naar ${euro(47000)}. De toeslagen bleven gelijk.`,
    rij: { leeftijd: '38', partner: 'ja', inkomen: '47000', vermogen: '5000', huurt: 'ja', kale_huur: '880', personen: '4', volwassenen: '2', kinderen: '4/9', voorschot_zorgtoeslag: '211', voorschot_huurtoeslag: '421', voorschot_kgb: '430' },
    doen: 'Nieuw inkomen doorgeven',
  },
  {
    wie: 'Echtpaar van 71 met AOW',
    situatie: `Inkomen ${euro(28000)}, huur ${euro(720)}. Krijgt zorgtoeslag en huurtoeslag.`,
    rij: { leeftijd: '71', partner: 'ja', aow: 'ja', inkomen: '28000', vermogen: '9000', huurt: 'ja', kale_huur: '720', personen: '2', volwassenen: '2', voorschot_zorgtoeslag: '270', voorschot_huurtoeslag: '438' },
    doen: 'Niets. Notitie in het dossier',
  },
];

function voorbeelden() {
  return VOORBEELDEN.map((v) => {
    const c = checkClient(v.rij, { jaar: NIEUW });
    const { soort } = oordeel(c);
    const [label, bedrag] = {
      mist: ['Mist geld', `${euro(c.gemistPerJaar / 12)} per maand`],
      terug: ['Krijgt te veel', `${euro(c.risicoPerJaar / 12)} per maand`],
    }[soort] || ['Klopt', 'Geen verschil'];
    return `<li class="hv-vb hv-${soort}"><p class="hv-wie"><strong>${v.wie}</strong><span>${v.situatie}</span></p><p class="hv-uit"><span class="hv-label">${label}</span><strong>${bedrag}</strong></p><p class="hv-doen">${icoon(soort === 'klopt' ? 'vink' : 'pijl', 'klein')} ${v.doen}</p></li>`;
  }).join('\n');
}

const janee = (naam, vraag, hint = '') => `<fieldset class="veld"><legend>${vraag}</legend>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="keuze"><input type="radio" id="hv-${naam}-ja" name="${naam}" value="ja"><label for="hv-${naam}-ja">Ja</label><input type="radio" id="hv-${naam}-nee" name="${naam}" value="nee" checked><label for="hv-${naam}-nee">Nee</label></div></fieldset>`;
const geld = (naam, vraag, hint = '') => `<div class="veld"><label for="hv-${naam}">${vraag}</label>${hint ? `<p class="hint" id="hv-${naam}-h">${hint}</p>` : ''}<div class="euro"><span aria-hidden="true">€</span><input id="hv-${naam}" name="${naam}" inputmode="decimal" autocomplete="off"${hint ? ` aria-describedby="hv-${naam}-h"` : ''}></div></div>`;
const kort = (naam, vraag, hint = '', extra = '') => `<div class="veld"><label for="hv-${naam}">${vraag}</label>${hint ? `<p class="hint" id="hv-${naam}-h">${hint}</p>` : ''}<input id="hv-${naam}" name="${naam}" class="kort" autocomplete="off"${hint ? ` aria-describedby="hv-${naam}-h"` : ''} ${extra}></div>`;
const cijfer = 'inputmode="numeric"';

function controle() {
  return `<section class="rekenkaart hv" aria-label="Controle">
<div class="hv-boven">
<div class="hv-keuze" role="group" aria-label="Wat wil je controleren?">
<button type="button" data-hv="een" aria-pressed="true">Eén cliënt</button>
<button type="button" data-hv="lijst" aria-pressed="false">Een hele lijst</button>
</div>
<p class="hv-jaar"><label for="hv-jaar">Toeslagjaar</label><select id="hv-jaar">${REKENJAREN.map((j) => `<option value="${j}">${j}</option>`).join('')}</select></p>
</div>
<form id="hv-een" novalidate>
<h3>1. De situatie</h3>
<div class="hv-velden">
${kort('leeftijd', 'Leeftijd van je cliënt', '', cijfer)}
${janee('partner', 'Is er een toeslagpartner?')}
${geld('inkomen', 'Verwacht inkomen dit hele jaar', 'Bruto per jaar, samen met een partner. Tip: kijk op de uitkeringsspecificatie of loonstrook.')}
${geld('vermogen', 'Spaargeld en ander vermogen', 'Op 1 januari, samen met een partner.')}
${kort('kinderen', 'Leeftijd van kinderen onder 18', 'Bijvoorbeeld: 4 en 9. Geen kinderen? Laat leeg.')}
${janee('huurt', 'Huurt je cliënt een zelfstandige woning?', 'Met een eigen voordeur, keuken en wc.')}
</div>
<div class="hv-velden" data-hv-huur hidden>
${geld('kale_huur', 'Kale huur per maand', 'Zonder servicekosten, gas, water en licht.')}
${kort('volwassenen', 'Hoeveel volwassenen wonen er?', 'Je cliënt telt mee.', `${cijfer} value="1"`)}
${geld('inkomen_medebewoners', 'Inkomen van andere bewoners per jaar', 'Zonder je cliënt en de toeslagpartner. Niemand? Laat leeg.')}
${janee('aow', 'Heeft iemand in huis de AOW-leeftijd?')}
</div>
<h3>2. Wat krijgt je cliënt nu per maand?</h3>
<p class="hint">Het staat in Mijn toeslagen en in de brief ‘Voorschotbeschikking’. Krijgt je cliënt het niet? Laat leeg.</p>
<div class="hv-velden hv-drie">
${geld('voorschot_zorgtoeslag', 'Zorgtoeslag')}
${geld('voorschot_huurtoeslag', 'Huurtoeslag')}
${geld('voorschot_kgb', 'Kindgebonden budget')}
</div>
<details class="hv-meer"><summary>Meer invullen (hoeft niet)</summary>
<div class="hv-velden">
${kort('clientnr', 'Eigen cliëntnummer', 'Voor in je dossier. Geen naam en geen BSN.')}
${janee('langdurig_laag_inkomen', 'Is het inkomen al 3 jaar of langer laag?', 'Dan is er vaak een extra bedrag van de gemeente.')}
</div></details>
<div data-hv-fout></div>
<p><button class="knop" type="submit">Controleer deze cliënt</button></p>
</form>
<div id="hv-lijst" hidden>
<p>Kopieer de rijen uit Excel en plak ze hier. De bovenste rij heeft de kolomnamen. Je ziet daarna per cliënt wat er moet gebeuren.</p>
<div class="pro-knoppen">
<button type="button" class="knop-licht" id="pro-voorbeeld">Bekijk een voorbeeld</button>
<button type="button" class="knop-licht" id="pro-sjabloon">Lege lijst voor Excel</button>
<label class="knop-licht" style="cursor:pointer">Bestand kiezen (CSV)<input type="file" id="pro-bestand" accept=".csv,text/csv" hidden></label>
</div>
<label for="pro-invoer" class="label">Je lijst</label>
<textarea id="pro-invoer" spellcheck="false" placeholder="clientnr;inkomen;huurt;kale_huur …"></textarea>
<p><button type="button" class="knop" id="pro-controleer">Controleer de lijst</button></p>
<details class="faq"><summary>Welke kolommen kan ik gebruiken?</summary><div><p>Je hoeft niet alles te vullen. Met alleen <code>clientnr</code>, <code>inkomen</code>, <code>huurt</code> en <code>kale_huur</code> krijg je al een uitkomst. Andere kolommen slaan we over.</p>${tabel(['Kolom', 'Wat vul je in?'], KOLOMMEN.map(([k, b]) => [`<code>${k}</code>`, b]))}</div></details>
</div>
<p class="privacy-noot">Alles wordt op je eigen computer berekend. Cliëntgegevens gaan niet naar ons of naar iemand anders.</p>
</section>
<div id="hv-uitkomst" aria-live="polite"></div>
<div id="pro-uitkomst" aria-live="polite"></div>`;
}

const RO = 'https://www.rijksoverheid.nl/actueel/nieuws/2025/07/02/dienst-toeslagen-wijst-mensen-op-recht-toeslag';
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/wijzigingen_doorgeven/wijzigingen_doorgeven';

export const hulpverlenersPagina = {
  slug: '/hulpverleners/',
  css: 'hulpverleners',
  kort: 'Voor hulpverleners',
  afgeschermd: true,
  zonderZij: true, // de zijbalk gaat over de bezoeker zelf, niet over cliënten
  title: 'Toeslagen van je cliënten controleren, gratis',
  description: 'Mist je cliënt een toeslag, of dreigt een terugbetaling? Zie in een minuut wat klopt en wat je moet doen. Voor bewindvoerders en budgetcoaches.',
  h1: 'Mist je cliënt geld, of dreigt een terugbetaling?',
  intro: 'Vul de situatie van je cliënt in. Je ziet wat klopt, wat je moet doen en wat je in het dossier zet. Gratis, voor bewindvoerders, budgetcoaches, schuldhulpverleners en sociaal raadslieden.',
  script: ['pro-app.js'],
  body: () => `
<h2>Dit zie je na een minuut</h2>
<ul class="hv-vbs">
${voorbeelden()}
</ul>
<p class="subtiel">Voorbeelden, berekend met de regels van ${NIEUW}.</p>

<h2 id="check">Controleer je cliënt</h2>
${controle()}

<h2>Vier vaste momenten per jaar</h2>
<p>Met deze vier controles zie je de meeste problemen op tijd.</p>
<ul class="hv-momenten">
${['januari', 'juni', 'november', 'december'].map((m) => controlemomenten(new Date()).find((x) => x.maand.toLowerCase() === m)).map((x) => `<li><strong>${x.maand}</strong><span>${x.titel}</span></li>`).join('\n')}
</ul>
<p><button type="button" class="knop-licht" data-hv-agenda>${icoon('kalender', 'klein')} Zet ze in mijn agenda</button></p>

<h2>Waarom deze controle helpt</h2>
<ul>
<li><strong>Veel geld blijft liggen.</strong> Van de mensen met recht op zorgtoeslag vroeg ongeveer 12% die niet aan. Bij huurtoeslag was dat 11% en bij kindgebonden budget 8%. <a href="${RO}" rel="noopener">Bron: Rijksoverheid, over 2021</a>.</li>
<li><strong>Een wijziging moet snel worden doorgegeven.</strong> Dat moet binnen 4 weken. Gebeurt het niet, dan loopt het te hoge voorschot door en moet je cliënt terugbetalen. <a href="${BD}" rel="noopener">Bron: Belastingdienst</a>.</li>
<li><strong>Je kunt laten zien wat je hebt gecontroleerd.</strong> De notitie bevat de datum, wat je hebt ingevuld, de uitkomst en de actie.</li>
</ul>

${uitlegVideo('pro')}

<h2>Hulp bij wat eruit komt</h2>
<ul>
<li><strong>Moet je cliënt terugbetalen of klopt een beslissing niet?</strong> <a href="/brief-maken/">Maak een brief met BriefBuddy</a>: bezwaar, een betalingsregeling of uitstel bij schuldhulp.</li>
<li><strong>Een brief die je cliënt niet begrijpt?</strong> <a href="/brief-uitleggen/">Laat BriefBuddy de brief uitleggen</a>: wat staat er, wat moet je doen en vóór welke datum. Met <strong>Druk deze uitleg af</strong> geef je die mee op één A4, met vakjes om af te vinken. Handig aan de balie of bij een inloopspreekuur. Er staan geen kenmerken of andere nummers op.</li>
<li><strong>Laag inkomen?</strong> Bekijk de <a href="/regelingen-gemeente/">regelingen van de gemeente</a>, zoals bijzondere bijstand en kwijtschelding.</li>
<li><strong>Kinderopvang?</strong> Die zit niet in deze controle. Gebruik de <a href="/kinderopvangtoeslag-berekenen/">rekenhulp voor kinderopvangtoeslag</a>.</li>
<li><strong>Willen cliënten zelf iets nakijken?</strong> Zet de <a href="/widget/">snelcheck op de website van je organisatie</a>.</li>
</ul>

<h2>Privacy</h2>
<ul>
<li>De berekening gebeurt in je eigen browser. We krijgen niets te zien van wat je invult.</li>
<li>Sluit je de pagina, dan is alles weg. Kopieer of download dus eerst je notitie of lijst.</li>
<li>Gebruik een cliëntnummer en geen naam. Kolommen met namen of een burgerservicenummer (BSN) slaan we over.</li>
</ul>

<h2 id="pilot">Help mee om dit beter te maken</h2>
<p><strong>De controle hierboven werkt nu al.</strong> In een pilot willen we hem beter maken. Daarvoor zoeken we hulpverleners die hem vier weken gebruiken en vertellen wat er mist. Het is gratis. Je krijgt antwoord op je vragen en je ziet nieuwe onderdelen als eerste. Stuur geen gegevens van cliënten mee.</p>
${formulier('pilot', 'Pilot hulpverleners', [['naam', 'Naam', 'text', true, 'name'], ['email', 'E-mail', 'email', true, 'email'], ['organisatie', 'Organisatie of praktijk', 'text', false, 'organization'], ['clienten', 'Ongeveer hoeveel cliënten heb je?', 'text', false], ['tijd', 'Welk deel van je werk rond toeslagen kost nu de meeste tijd?', 'textarea', false], ['waarde', 'Wat zou zo’n controle je per maand waard zijn? (alleen een peiling)', 'text', false]], 'Meld je aan', 'Je krijgt hoogstens drie e-mails over de pilot, elk met een afmeldlink.')}`,
  faq: [
    ['Ik ben budgetcoach of bewindvoerder. Wat heb ik hieraan?', 'Je ziet per cliënt of er een toeslag mist of een terugbetaling dreigt, wat je moet doen en wat je in het dossier zet. Dat scheelt opzoeken en narekenen.'],
    ['Kost dit iets?', 'Nee. Je hebt geen account of abonnement nodig.'],
    ['Waarom staat dit op ToeslagBuddy?', 'Mensen die een toeslag missen of moeten terugbetalen, hebben vaak een hulpverlener. Met deze controle help je jouw cliënten met dezelfde rekenregels als de rest van de website.'],
    ['Welke toeslagen controleer je?', 'Zorgtoeslag, huurtoeslag en kindgebonden budget. Je krijgt ook een seintje over kinderbijslag, vermogen vlak onder de grens, kinderen die 18 worden en regelingen van de gemeente.'],
    ['Hoe nauwkeurig is de controle?', `We rekenen met de officiële bedragen van ${NIEUW}.${KGB_JAAR < NIEUW ? ` De bedragen van kindgebonden budget voor ${NIEUW} zijn nog niet bekend, daarom rekenen we daar met ${KGB_JAAR}.` : ''} Het is een indicatie: Dienst Toeslagen beslist.`],
    ['Ben ik verantwoordelijk voor de gegevens die ik invul?', 'Ja, jij blijft verantwoordelijk voor de gegevens van je cliënten. Wij ontvangen niets en zijn daarom geen verwerker.'],
  ],
};
