// Voor hulpverleners (/hulpverleners/).
//
// Doel, vanuit wat deze groep nodig heeft: in een minuut weten of een cliënt geld
// misloopt of straks moet terugbetalen, wat je dan moet doen, en dat meteen voor
// het dossier hebben. Eerst de uitkomst laten zien, dan pas iets vragen; één
// cliënt is de gewone route, een hele lijst uit Excel de tweede.
// Onderbouwing: docs/validatie-bewindvoerders.md.
import { KGB_JAAR } from '../calc/params-officieel.js';
import { esc, icoon, formulier, uitlegVideo } from './layout.js';
import { tabel } from './tabellen.js';
import { KOLOMMEN, checkClient, oordeel, controlemomenten } from '../calc/pro.js';
import { REKENJAREN, euro } from '../calc/toeslagen.js';
import { GRATIS_TEKST, PLANNEN, PLANVRAAG, PRIJS } from '../../agents/prijzen.js';
import { aanvraagTot } from '../calc/jaarstrook.js';
import { DELEN, TITEL, VERSIE } from '../calc/overeenkomst.js';
import { vraagAanClient } from '../calc/delen.js';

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

/** Het voorbeeld dat ook op de startpagina en op /samen-regelen/ staat: overal dezelfde persoon en hetzelfde bedrag. */
export const VOORBEELD = VOORBEELDEN[0];
export const voorbeeldUitkomst = () => euro(checkClient(VOORBEELD.rij, { jaar: NIEUW }).gemistPerJaar / 12);

/** Dezelfde vier stappen voor bezoeker en hulpverlener. */
export const STAPPEN4 = [
  { id: 'samen', naam: 'Invullen', jij: 'Je beantwoordt de vragen van de ToeslagenRadar. Weet je iets niet? Dan sla je het over.', hulp: 'Hoeft niets over te typen. Vraagt het jou, of vult het zelf in.', kort: 'Door je cliënt of door jou' },
  { id: 'check', naam: 'Controleren', jij: 'Je ziet waar je kans op maakt. Met ‘Deel met mijn hulpverlener’ stuur je je antwoorden mee.', hulp: 'Opent je link. Ziet welke toeslag je mist en welke te hoog is.', kort: 'Wat mist er, wat is te hoog?' },
  { id: 'regelen', naam: 'Regelen', jij: 'Een brief gekregen? BriefBuddy legt hem uit.', hulp: 'Vraagt aan wat je mist en maakt met BriefBuddy een bezwaar of een betalingsregeling.', kort: 'Aanvragen en brieven' },
  { id: 'bijhouden', naam: 'Bijhouden', jij: 'Mijn Buddy zet je datums in je agenda. Verandert er iets? Deel je antwoorden opnieuw.', hulp: 'Bewaart de notitie in het dossier en controleert op vaste momenten opnieuw.', kort: 'Eén cliënt of je hele kantoor' },
];
// De vier stappen als kleine navigatie boven aan de pagina
const vierStappen = () => `<nav class="hv-vier" aria-label="Zo werk je samen met je cliënt"><ol>${STAPPEN4.map((x) => `<li><a href="#${x.id}"><strong>${x.naam}</strong><span>${x.kort}</span></a></li>`).join('')}</ol></nav>`;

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
<button type="button" id="lijst" data-hv="lijst" aria-pressed="false">Een hele lijst</button>
</div>
<p class="hv-jaar"><label for="hv-jaar">Toeslagjaar</label><select id="hv-jaar">${REKENJAREN.map((j) => `<option value="${j}">${j}</option>`).join('')}</select></p>
</div>
<div data-hv-gedeeld aria-live="polite"></div>
<form id="hv-een" novalidate>
<h3>De situatie</h3>
<div class="hv-velden">
${kort('leeftijd', 'Leeftijd van je cliënt', '', cijfer)}
${janee('partner', 'Is er een toeslagpartner?')}
${geld('inkomen', 'Verwacht inkomen dit hele jaar', 'Bruto per jaar, samen met een partner. Tip: kijk op de uitkeringsspecificatie of loonstrook.')}
${geld('netto_maand', 'Of: netto inkomen per maand', 'Alleen als je het bruto bedrag niet weet. Zonder toeslagen en vakantiegeld, vóór beslag.')}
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
<h3>Wat krijgt je cliënt nu per maand?</h3>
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
${kort('gemeente', 'Gemeente', 'Dan zie je hoeveel deze gemeente geeft, als we het bedrag kennen.')}
</div></details>
<div data-hv-fout></div>
<p><button class="knop" type="submit">Controleer deze cliënt</button></p>
</form>
<div id="hv-lijst" hidden>
<p>Kies je Excel-bestand. Je ziet daarna per cliënt wat er moet gebeuren. Het bestand blijft op je computer.</p>
<div class="pro-knoppen">
<button type="button" class="knop" id="pro-kies">Kies je Excel-bestand</button><input type="file" id="pro-bestand" accept=".xlsx,.csv,text/csv" hidden>
<button type="button" class="knop-licht" id="pro-voorbeeld">Bekijk een voorbeeld</button>
<button type="button" class="knop-licht" id="pro-sjabloon">Lege lijst voor Excel</button>
</div>
<label for="pro-invoer" class="label">Of plak je lijst hier, met de kolomnamen bovenaan</label>
<textarea id="pro-invoer" spellcheck="false" placeholder="clientnr;inkomen;huurt;kale_huur …"></textarea>
<p><button type="button" class="knop-licht" id="pro-controleer">Controleer de geplakte lijst</button></p>
<details class="faq"><summary>Welke kolommen kan ik gebruiken?</summary><div><p>Je hoeft niet alles te vullen. Met alleen <code>clientnr</code>, <code>inkomen</code>, <code>huurt</code> en <code>kale_huur</code> krijg je al een uitkomst. Weet je alleen wat er per maand netto binnenkomt? Gebruik dan <code>netto_maand</code> in plaats van <code>inkomen</code>. Reken zonder toeslagen en vakantiegeld, en tel een beslag weer mee. Andere kolommen slaan we over. Een naam die erop lijkt mag ook, zoals ‘Dossiernummer’ of ‘Verzamelinkomen’.</p>${tabel(['Kolom', 'Wat vul je in?'], KOLOMMEN.map(([k, b]) => [`<code>${k}</code>`, b]))}</div></details>
</div>
<p class="privacy-noot">Alles wordt op je eigen computer berekend. Cliëntgegevens gaan niet naar ons of naar iemand anders.</p>
</section>
<div id="hv-uitkomst" aria-live="polite"></div>
<div id="pro-uitkomst" aria-live="polite"></div>`;
}

const RO = 'https://www.rijksoverheid.nl/actueel/nieuws/2025/07/02/dienst-toeslagen-wijst-mensen-op-recht-toeslag';
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/wijzigingen_doorgeven/wijzigingen_doorgeven';

// Eén aanmeldformulier. De prijsvraag heeft vaste antwoorden, zodat we alleen kunnen tellen (agents/taken/verkoop.js, budgetVan)
const aanmelden = () => formulier('pilot', 'Pilot hulpverleners', [['naam', 'Naam', 'text', true, 'name'], ['email', 'E-mail', 'email', true, 'email'], ['organisatie', 'Organisatie of praktijk', 'text', false, 'organization'], ['clienten', 'Hoeveel cliënten heeft je organisatie ongeveer?', 'keuze', false, ['1 tot 25', '26 tot 100', '101 tot 500', 'Meer dan 500']], ['tijd', 'Welk deel van je werk rond toeslagen kost nu de meeste tijd?', 'textarea', false], ['budget', PLANVRAAG, 'keuze', false, PLANNEN]], 'Begin gratis', 'Je zit nergens aan vast. Je krijgt hoogstens drie e-mails, elk met een afmeldlink.');

export const hulpverlenersPagina = {
  slug: '/hulpverleners/',
  css: 'hulpverleners',
  kort: 'Voor hulpverleners',
  afgeschermd: true,
  zonderZij: true, // de zijbalk gaat over de bezoeker zelf, niet over cliënten
  title: 'Toeslagen van al je cliënten in één keer controleren',
  description: 'Wie van je cliënten mist een toeslag en wie krijgt te veel? Controleer je hele lijst of één cliënt. Gratis voor bewindvoerders en budgetcoaches.',
  h1: 'Controleer al je cliënten op gemiste toeslagen',
  intro: 'Zie in één keer wie een toeslag mist, wie te veel krijgt en wat je moet doen. Je lijst blijft op je eigen computer. Gratis, voor bewindvoerders, budgetcoaches, schuldhulpverleners en sociaal raadslieden.',
  script: ['pro-app.js', 'herinneringen-app.js'],
  body: () => `
<p class="hv-start"><a class="knop-licht" href="#check" data-hv-start="een">Controleer één cliënt</a> <a class="hv-link" href="#lijst" data-hv-start="voorbeeld">Bekijk eerst een voorbeeld</a></p>

<h2>Dit zie je per cliënt</h2>
<ul class="hv-vbs">
${voorbeelden()}
</ul>
<p class="subtiel">Voorbeelden, berekend met de regels van ${NIEUW}.</p>

<h2>Zo werk je samen met je cliënt</h2>
<p>Je cliënt doorloopt <a href="/samen-regelen/">dezelfde vier stappen</a>, vanaf de eigen kant. Eén link verbindt jullie.</p>
${vierStappen()}

<h2 id="samen">1. Invullen: dat kan je cliënt zelf</h2>
<p>Stuur je cliënt een bericht dat al klaarstaat. Je cliënt vult de ToeslagenRadar in en stuurt je een link terug. Open je die, dan staan de antwoorden hieronder in de controle. Heb je de gegevens al? Ga dan meteen naar <a href="#check">stap 2</a>.</p>
<details class="faq"><summary>Lees het bericht</summary><div><textarea id="hv-bericht" rows="13" readonly aria-label="Bericht voor je cliënt">${esc(vraagAanClient)}</textarea></div></details>
<p><button type="button" class="knop-licht" data-hv-vraag>Kopieer het bericht voor je cliënt</button></p>

<h2 id="check">2. Controleren: zie wat er mist</h2>
${controle()}

<h3>Het past naast je eigen software</h3>
<p>Je dossiersoftware houdt betalingen en verslagen bij. Deze controle doet één ding: narekenen of de toeslagen kloppen. Je hoeft niets te koppelen of over te zetten.</p>
<ol class="kort">
<li><strong>Maak een export</strong> uit je software, met per cliënt het inkomen, de huur en wat er nu binnenkomt. Alleen netto bedragen? Dat kan ook. Namen zijn niet nodig.</li>
<li><strong>Kies het bestand</strong> hierboven. Kolommen met een naam of BSN laten we meteen weg.</li>
<li><strong>Download de actielijst</strong> en werk hem af: eerst wie geld mist of te veel krijgt.</li>
<li><strong>Bewaar de controle</strong> bij je dossiers. Kies dat bestand de volgende keer, dan zie je meteen wat is opgelost, wat nieuw is en wat nog open staat.</li>
</ol>

<h2 id="regelen">3. Regelen: wat doe je met de uitkomst?</h2>
<ul>
<li><strong>Moet je cliënt terugbetalen of klopt een beslissing niet?</strong> <a href="/brief-maken/">Maak een brief met BriefBuddy</a>: bezwaar, een betalingsregeling of uitstel bij schuldhulp.</li>
<li><strong>Een brief die je cliënt niet begrijpt?</strong> <a href="/brief-uitleggen/">Laat BriefBuddy de brief uitleggen</a>: wat staat er, wat moet je doen en vóór welke datum. Met <strong>Druk deze uitleg af</strong> geef je die mee op één A4, met vakjes om af te vinken. Handig aan de balie of bij een inloopspreekuur. Er staan geen kenmerken of andere nummers op.</li>
<li><strong>Laag inkomen?</strong> Bekijk de <a href="/regelingen-gemeente/">regelingen van de gemeente</a>, zoals bijzondere bijstand en kwijtschelding.</li>
<li><strong>Kinderopvang?</strong> Die zit niet in deze controle. Gebruik de <a href="/kinderopvangtoeslag-berekenen/">rekenhulp voor kinderopvangtoeslag</a>.</li>
<li><strong>Willen cliënten zelf iets nakijken?</strong> Zet de <a href="/widget/">snelcheck op de website van je organisatie</a>.</li>
</ul>

<h2 id="bijhouden">4. Bijhouden: één cliënt of je hele kantoor</h2>
<p>Heb je een paar cliënten? Zet dan vier momenten in je agenda. Werk je met collega’s? Dan houdt het CRM alles bij.</p>
<h3>Vier vaste momenten per jaar</h3>
<p>Met deze vier controles zie je de meeste problemen op tijd.</p>
<ul class="hv-momenten">
${['januari', 'juni', 'november', 'december'].map((m) => controlemomenten(new Date()).find((x) => x.maand.toLowerCase() === m)).map((x) => `<li><strong>${x.maand}</strong><span>${x.titel}</span></li>`).join('\n')}
</ul>
<p><button type="button" class="knop-licht" data-hv-agenda>${icoon('kalender', 'klein')} Zet ze in mijn agenda</button></p>
<form class="bm-app hv-mail" data-herinneringen novalidate aria-labelledby="hv-mail-kop">
<h4 id="hv-mail-kop">Of krijg ze per mail</h4>
<div data-hr-velden>
<p>Vier korte mails per jaar: wat controleer je nu, met de link naar deze gratis controle. Geen reclame van anderen. Afmelden kan in elke mail.</p>
<div class="mb-veld"><label for="hv-email">Je e-mailadres</label><input id="hv-email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
<input type="checkbox" name="onderwerp" value="vak" checked hidden>
<div class="skip" aria-hidden="true"><label for="hv-website">Laat dit veld leeg</label><input id="hv-website" name="website" tabindex="-1" autocomplete="off"></div>
<p class="subtiel">Je bevestigt eerst via een mail. Je adres staat alleen bij onze mailprovider Brevo (EU). Zie de <a href="/privacy/">privacyverklaring</a>.</p>
<p><button class="knop" type="submit">Stuur mij de vier momenten</button></p>
</div>
<div data-hr-status aria-live="polite"></div>
</form>

<h3 id="crm">Met je hele kantoor: het CRM</h3>
<p>Werk je met collega’s? In het CRM van ToeslagBuddy staat alles van een cliënt bij elkaar: de toeslagen, het geld, de schulden en wat er nog moet gebeuren. Op het overzicht zie je wie vandaag aandacht nodig heeft.</p>
<figure class="hv-crm"><a href="/crm/"><img src="/img/crm.webp" srcset="/img/crm-klein.webp 720w, /img/crm.webp 1360w" sizes="(max-width: 1200px) 92vw, 1120px" width="1360" height="850" loading="lazy" alt="Het overzicht van het CRM: hoeveel toeslag er ontbreekt, bij welke cliënten, en de taken van deze week"></a><figcaption>Het overzicht in de demo. De cliënten zijn verzonnen.</figcaption></figure>
<details class="faq"><summary>Bekijk alles wat erin zit</summary><div>
<ul>
<li><strong>Toeslagen.</strong> Elke cliënt wordt nagerekend zoals in de controle hierboven. Van een toeslag die mist maak je met één klik een actie.</li>
<li><strong>Budget.</strong> Wat komt erin, wat gaat eruit en is er een tekort? Een toeslag die ontbreekt, valt meteen op.</li>
<li><strong>Schulden.</strong> Alle schuldeisers op een rij, met een brief om het bedrag op te vragen of een regeling voor te stellen.</li>
<li><strong>Termijnen van de rechtbank.</strong> Boedelbeschrijving, plan van aanpak en rekening en verantwoording. Je ziet op tijd wat eraan komt.</li>
<li><strong>Brieven.</strong> Kies een foto of pdf van een ontvangen brief. Je ziet wat het is, wat je moet doen en vóór welke datum. Een antwoord maak je er meteen bij.</li>
<li><strong>Regelingen van de gemeente.</strong> Per woonplaats, met een link naar de officiële regels.</li>
<li><strong>Rekening en verantwoording.</strong> Kies de bankbestanden van een jaar. Alles wordt opgeteld tot de posten van de rechtbank.</li>
<li><strong>Stukken.</strong> Een concept voor de rechtbank, een overdracht aan een collega, of een overzicht in gewone taal voor je cliënt.</li>
<li><strong>Startlijst en klachten.</strong> Bij een nieuwe cliënt staan de eerste stappen klaar. Klachten houd je bij in een register.</li>
<li><strong>Iets per ongeluk gewist?</strong> Zet zelf een eerdere dag terug, tot 14 dagen.</li>
</ul></div></details>
<figure class="hv-crm"><a href="/crm/"><img src="/img/crm-dossier.webp" srcset="/img/crm-dossier-klein.webp 720w, /img/crm-dossier.webp 1360w" sizes="(max-width: 1200px) 92vw, 1120px" width="1360" height="850" loading="lazy" alt="Het dossier van een verzonnen cliënt: het budget per maand met een tekort, en daarnaast de huurtoeslag die nog niet is aangevraagd"></a><figcaption>Een dossier in de demo. Deze cliënt komt elke maand geld tekort, maar mist huurtoeslag.</figcaption></figure>
<h4>Minder overtypen: het werkt met wat je al hebt</h4>
<ul class="hv-momenten hv-koppel">
<li>${icoon('gebruiker')}<strong>Je cliënt vult zelf in</strong><span>Stuur een link. De antwoorden komen in het dossier. Je kijkt ze na en neemt ze met één klik over.</span></li>
<li>${icoon('camera')}<strong>Foto of pdf van een brief</strong><span>Het bedrag, het kenmerk en de datum worden gelezen. Zet de brief met één klik bij je taken of bij de schulden.</span></li>
<li>${icoon('bank')}<strong>Bestanden van je bank</strong><span>Een heel jaar wordt opgeteld tot de posten van de rechtbank. De bestanden blijven op je computer.</span></li>
<li>${icoon('document')}<strong>Je lijst uit een ander pakket</strong><span>Kies de export voor Excel. De kolommen worden herkend. Een BSN nemen we nooit over.</span></li>
<li>${icoon('kalender')}<strong>Je agenda en je mail</strong><span>Zet de termijnen in Outlook, Google of Apple. Een brief open je in je eigen mailprogramma.</span></li>
<li>${icoon('huis')}<strong>De regels van de gemeente</strong><span>Per woonplaats uit de officiële verordeningen, met een link naar de bron.</span></li>
</ul>
<h4>Dit zit er niet in</h4>
<p>Betalingen doen kan niet, en er is geen rechtstreekse koppeling met je bank of met Mijn CBM. Bestanden bewaren kan ook niet. Heb je dat nodig? Dan houd je daarvoor je eigen software.</p>
<p><a class="knop" href="/crm/" data-ev="start-crm-demo">Bekijk het CRM</a></p>
<p>Log in met gebruikersnaam <strong>test</strong> en wachtwoord <strong>test</strong>. De demo onthoudt niets, dus vul geen echte cliënten in. Wil je ermee werken met je eigen kantoor? <a href="#prijs">Bekijk de prijs</a>.</p>

<h2>Waarom deze controle helpt</h2>
<ul>
<li><strong>Toeslagen horen bij bewind.</strong> De Rechtspraak noemt het een taak van de bewindvoerder om toeslagen aan te vragen als iemand er recht op heeft. Wie dat vergeet, kan de schade moeten vergoeden. <a href="/bewindvoerder-toeslagen/">Lees wat een bewindvoerder moet regelen</a>.</li>
<li><strong>Veel geld blijft liggen.</strong> Van de mensen met recht op zorgtoeslag vroeg ongeveer 12% die niet aan. Bij huurtoeslag was dat 11% en bij kindgebonden budget 8%. <a href="${RO}" rel="noopener">Bron: Rijksoverheid, over 2021</a>.</li>
<li><strong>Een wijziging moet snel worden doorgegeven.</strong> Dat moet binnen 4 weken. Gebeurt het niet, dan loopt het te hoge voorschot door en moet je cliënt terugbetalen. <a href="${BD}" rel="noopener">Bron: Belastingdienst</a>.</li>
<li><strong>Je kunt laten zien wat je hebt gecontroleerd.</strong> De notitie bevat de datum, wat je hebt ingevuld, de uitkomst en de actie. Van een hele lijst druk je een verslag af met alle cliënten, ook die in orde zijn. Handig vlak voor je rekening en verantwoording.</li>
</ul>

${uitlegVideo('pro')}

<h2>Privacy</h2>
<ul>
<li>De berekening gebeurt in je eigen browser. We krijgen niets te zien van wat je invult.</li>
<li>Sluit je de pagina, dan is alles weg. Kopieer of download dus eerst je notitie of lijst.</li>
<li>Een bewaarde controle staat alleen op je eigen computer. Er staan cliëntnummers en bedragen in: bewaar het bestand dus net zo veilig als je dossiers.</li>
<li>Gebruik een cliëntnummer en geen naam. Kolommen met namen of een burgerservicenummer (BSN) slaan we over.</li>
</ul>

<h2 id="prijs">Eén lage prijs voor je hele kantoor</h2>
<p>Je betaalt niet per collega en niet per dossier. Werk je met tien mensen? Dan blijft de prijs gelijk.</p>
<ul class="hv-prijzen">
<li><h3>Controle</h3><p class="hv-prijs"><strong>Gratis</strong></p><p>Eén cliënt of je hele lijst nakijken op deze pagina. Zonder account.</p><p><a class="knop-licht" href="#check">Begin met controleren</a></p></li>
<li><h3>CRM klein</h3><p class="hv-prijs"><strong>€ ${PRIJS.klein}</strong> per maand</p><p>Tot ${PRIJS.tot} cliënten. Al je collega’s erbij.</p><p><a class="knop-licht" href="/crm/kantoor/" data-ev="start-crm">Maak je kantoor aan</a></p></li>
<li class="hv-beste"><h3>CRM heel kantoor</h3><p class="hv-prijs"><strong>€ ${PRIJS.kantoor}</strong> per maand</p><p>Zoveel cliënten als je wilt. Al je collega’s erbij.</p><p><a class="knop" href="/crm/kantoor/" data-ev="start-crm">Maak je kantoor aan</a></p></li>
</ul>
<ul>
<li><strong>De eerste maand is gratis.</strong> Die begint pas als je CRM opengaat. Zeg je daarna niets, dan stopt het vanzelf. Je betaalt alleen als je zelf ja zegt.</li>
<li><strong>Geen opstartkosten.</strong> Je kunt elke maand opzeggen.</li>
<li><strong>Waarom zo goedkoop?</strong> Alles gaat online en je zet je cliënten er zelf in. Er komt geen verkoper langs.</li>
</ul>

<h2 id="pilot">Begin gratis met je kantoor</h2>
<ol class="kort">
<li><strong>Maak een account.</strong> Je krijgt een code per e-mail. Daarna koppel je een app op je telefoon, zodat niemand anders erin kan.</li>
<li><strong>Teken de overeenkomst.</strong> Je krijgt een mail zodra hij voor je klaarstaat. Tekenen gaat online en daarna gaat je CRM open. Je kunt hem <a href="/hulpverleners/overeenkomst/">nu al rustig lezen</a>.</li>
<li><strong>Zet je cliënten erin.</strong> Lees je lijst in, ook als die uit een ander pakket komt. Je ziet meteen wie een toeslag mist. Weet je een inkomen niet? Dan laat je de cliënt het invullen.</li>
</ol>
<p class="bh-acties"><a class="knop" href="/crm/kantoor/" data-ev="start-crm">Maak je kantoor aan</a> <a class="knop-licht" href="/crm/" data-ev="start-crm-demo">Bekijk eerst de demo</a></p>

<h2 id="vraag">Liever eerst overleggen?</h2>
<p>Stel je vraag of meld je team aan voor de gratis controle. Je krijgt antwoord per e-mail. Stuur geen gegevens van cliënten mee. Wil je vier weken testen en meedenken? <a href="/hulpverleners/pilot/">Bekijk hoe de pilot gaat</a>.</p>
${aanmelden()}`,
  faq: [
    ['Ik ben budgetcoach of bewindvoerder. Wat heb ik hieraan?', 'Je ziet per cliënt of er een toeslag mist of een terugbetaling dreigt, wat je moet doen en wat je in het dossier zet. Dat scheelt opzoeken en narekenen.'],
    ['Kost dit iets?', `De controle is gratis en zonder account. Het CRM kost € ${PRIJS.klein} per maand tot ${PRIJS.tot} cliënten, of € ${PRIJS.kantoor} per maand voor je hele kantoor. De eerste maand is gratis.`],
    ['Kan ik meteen beginnen?', 'Met de controle en de demo wel. Voor het CRM maak je eerst een account. Je krijgt een mail zodra de overeenkomst voor je klaarstaat. Na het tekenen gaat je CRM open en begint je gratis maand.'],
    ['Betaal ik per collega?', 'Nee. Al je collega’s werken mee voor dezelfde prijs.'],
    ['Heb ik een verwerkersovereenkomst nodig?', 'Voor de controle op deze pagina niet: die draait in je eigen browser. Voor het CRM wel, want daar bewaar je gegevens van cliënten. Je maakt eerst een account en tekent hem daarna online.'],
    ['Loopt het CRM na de gratis maand vanzelf door?', 'Nee. Zeg je niets, dan stopt het en betaal je niets. Je kunt je gegevens eerst downloaden.'],
    ['Vervangt dit mijn software voor bewindvoering?', 'Voor een deel. Budget, schulden, termijnen, brieven en de optelling voor de rekening en verantwoording zitten in het CRM. Betalingen doen kan niet, en er is geen koppeling met je bank of met Mijn CBM. Heb je dat nodig? Dan houd je je eigen software ernaast.'],
    ['Kan ik een Excel-bestand gebruiken?', 'Ja, een .xlsx- of CSV-bestand. Je computer leest het zelf, er wordt niets verstuurd. Staat er boven de kolomnamen nog een titel, dan slaan we die over.'],
    ['Ik heb alleen het netto inkomen. Kan dat?', 'Ja. Vul het netto bedrag per maand in, zonder toeslagen en vakantiegeld. We rekenen dan met het laagste en het hoogste bruto inkomen dat erbij kan horen. Je ziet wat zeker is, en bij wie je het bruto inkomen nog moet opzoeken.'],
    ['Hoe zie ik wat er is veranderd sinds de vorige keer?', 'Klik na de controle op ‘Bewaar deze controle’. De volgende keer kies je dat bestand bij ‘Vergelijk met de vorige keer’. Gebruik in beide lijsten hetzelfde cliëntnummer.'],
    ['Waarom staat dit op ToeslagBuddy?', 'Mensen die een toeslag missen of moeten terugbetalen, hebben vaak een hulpverlener. Met deze controle help je jouw cliënten met dezelfde rekenregels als de rest van de website.'],
    ['Welke toeslagen controleer je?', 'Zorgtoeslag, huurtoeslag en kindgebonden budget. Je krijgt ook een seintje over kinderbijslag, vermogen vlak onder de grens, kinderen die 18 worden en regelingen van de gemeente.'],
    ['Hoe nauwkeurig is de controle?', `We rekenen met de officiële bedragen van ${NIEUW}.${KGB_JAAR < NIEUW ? ` De bedragen van kindgebonden budget voor ${NIEUW} zijn nog niet bekend, daarom rekenen we daar met ${KGB_JAAR}.` : ''} Het is een indicatie: Dienst Toeslagen beslist.`],
    ['Ben ik verantwoordelijk voor de gegevens die ik invul?', 'Ja, jij blijft verantwoordelijk voor de gegevens van je cliënten. Wij ontvangen niets en zijn daarom geen verwerker.'],
  ],
};

const RS = 'https://www.rechtspraak.nl/onderwerpen/bewind/taken-en-verplichtingen-particulier-bewindvoerder';
const UITSPRAAK = 'https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBLIM:2026:11699';
const UITSPRAAK_IIT = 'https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBOVE:2022:2478';
const INLOGGEN = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/uitleg-inloggen-op-dienst-toeslagen';

// Bewindvoerder en toeslagen: voor familie én voor kantoren. Bronnen gelezen op 30 december 2026 (docs/TOESLAGBUDDY_MARKET_RESEARCH.md)
export const bewindvoerderPagina = {
  slug: '/bewindvoerder-toeslagen/',
  sectie: 'pro',
  kort: 'Bewindvoerder en toeslagen',
  zonderZij: true,
  zonderAds: true,
  title: 'Bewindvoerder en toeslagen: wat moet je regelen?',
  description: 'Als bewindvoerder vraag je de toeslagen aan. Lees wat je moet controleren, hoe je inlogt en wanneer je een gemiste toeslag zelf moet vergoeden.',
  h1: 'Bewindvoerder? Dit moet je regelen met toeslagen',
  intro: 'Ben je bewindvoerder van een familielid of doe je dit voor je werk? Dan hoort het aanvragen van toeslagen bij je taak. Hier lees je wat je moet doen en wat er gebeurt als je iets vergeet.',
  body: () => {
    const vorig = new Date().getFullYear() - 1;
    return `
<h2>Moet een bewindvoerder toeslagen aanvragen?</h2>
<p><strong>Ja, als je bewind voert over alle geldzaken en iemand er recht op heeft.</strong> De Rechtspraak noemt twee taken: je controleert of iemand zijn inkomsten krijgt, ook de toeslagen, en je vraagt toeslagen en uitkeringen aan als iemand ervoor in aanmerking komt. <a href="${RS}" rel="noopener">Bron: Rechtspraak</a>.</p>
<p>Gaat het bewind alleen over een deel, zoals een huis of een spaarrekening? Dan staat in de uitspraak van de rechter wat jij regelt.</p>

<h2>Dit controleer je</h2>
<ol class="kort">
<li><strong>Krijgt iemand elke toeslag waar hij recht op heeft?</strong> Zorgtoeslag, huurtoeslag en met kinderen ook kindgebonden budget. <a href="/hulpverleners/#check">Controleer het per persoon of voor je hele lijst</a>.</li>
<li><strong>Klopt het inkomen dat bij Dienst Toeslagen bekend is?</strong> Kijk in Mijn toeslagen. Een hoger inkomen geef je binnen 4 weken door, anders moet er later geld terug. <a href="${BD}" rel="noopener">Bron: Belastingdienst</a>.</li>
<li><strong>Kan er nog iets over vorig jaar?</strong> Over ${vorig} vraag je zorgtoeslag, huurtoeslag en kindgebonden budget aan tot en met ${aanvraagTot(vorig)}. <a href="/toeslagen-aanvragen/">Zo vraag je een toeslag aan</a>.</li>
<li><strong>Heeft de gemeente nog iets?</strong> Denk aan bijzondere bijstand, kwijtschelding en de <a href="/individuele-inkomenstoeslag/">individuele inkomenstoeslag</a>. <a href="/regelingen-gemeente/">Bekijk de regelingen per gemeente</a>.</li>
<li><strong>Leg vast wat je hebt nagekeken.</strong> Bij onze controle krijg je een notitie met de datum en de uitkomst. Die bewaar je bij je administratie.</li>
</ol>

<h2>Wat als je een toeslag vergeet?</h2>
<p>Dan kan de rechter vaststellen dat je tekortschiet en dat je de schade zelf vergoedt.</p>
<div class="let-op"><h3>Een uitspraak van 4 november 2026</h3>
<p>Twee ouders waren bewindvoerder van hun zoon. Zij hadden geen zorgtoeslag voor hem aangevraagd. De kantonrechter liet hen de gemiste zorgtoeslag over 2021 tot en met 2024 vergoeden: samen <strong>${euro(5940)}</strong>. De rechter twijfelde niet aan hun goede bedoelingen. Hoger beroep was toen nog mogelijk. <a href="${UITSPRAAK}" rel="noopener">Lees de uitspraak van de rechtbank Limburg</a>.</p></div>
<p>Het kan ook om regelingen van de gemeente gaan. In 2022 moest een ontslagen bewindvoerder onder meer een gemiste individuele inkomenstoeslag van ${euro(378)} vergoeden. <a href="${UITSPRAAK_IIT}" rel="noopener">Lees de uitspraak van de rechtbank Overijssel</a>.</p>
<p>Elke zaak is anders. Krijg je een brief van de rechtbank, of twijfel je? Vraag hulp aan het <a href="https://www.juridischloket.nl/" rel="noopener">Juridisch Loket</a> of een advocaat.</p>

<h2>Zo log je in voor iemand anders</h2>
<ul>
<li><strong>Bewindvoerder voor familie:</strong> je gebruikt je eigen DigiD.</li>
<li><strong>Bewindvoerder voor je werk:</strong> je gebruikt eHerkenning.</li>
</ul>
<p>Kies op Mijn toeslagen voor ‘Inloggen voor iemand anders’. <a href="${INLOGGEN}" rel="noopener">Bekijk de uitleg van Dienst Toeslagen</a>.</p>

<h2>Ontdek je dat er iets is misgegaan?</h2>
<ol class="kort">
<li>Vraag de toeslag nu aan voor dit jaar, en voor vorig jaar als dat nog kan.</li>
<li>Reken uit wat er is gemist. Over jaren die voorbij zijn, reken je met de proefberekening van de Belastingdienst.</li>
<li>Meld het in je rekening en verantwoording en leg uit wat je hebt gedaan.</li>
</ol>
<p>Moet er juist geld terug? <a href="/toeslag-terugbetalen/">Zo betaal je een toeslag in delen terug</a>. Een moeilijke brief? <a href="/brief-uitleggen/">BriefBuddy legt hem uit</a>.</p>
<p><a class="knop" href="/hulpverleners/#check">Controleer de toeslagen</a></p>
<p>Werk je bij een kantoor met meer cliënten? <a href="/hulpverleners/pilot/">Test de controle vier weken met je team</a>.</p>`;
  },
  faq: [
    ['Moet een bewindvoerder zorgtoeslag aanvragen?', 'Ja, als je bewind voert over alle geldzaken en iemand recht heeft op zorgtoeslag. De Rechtspraak noemt het aanvragen van toeslagen en uitkeringen een taak van de bewindvoerder.'],
    ['Is een bewindvoerder aansprakelijk voor een gemiste toeslag?', 'Dat kan. De kantonrechter kan vaststellen dat de bewindvoerder tekortschiet en hem de schade laten vergoeden. In een zaak uit november 2026 ging het om € 5.940 aan gemiste zorgtoeslag.'],
    ['Hoe log ik als bewindvoerder in op Mijn toeslagen?', 'Kies ‘Inloggen voor iemand anders’. Bewindvoerders voor familie gebruiken hun eigen DigiD, bewindvoerders voor hun werk gebruiken eHerkenning.'],
    ['Geldt dit ook als ik mentor ben?', 'Een mentor beslist over zorg en verzorging, niet over geld. Heeft iemand een mentor en een bewindvoerder? Dan regelt de bewindvoerder de toeslagen.'],
  ],
};

// De verwerkersovereenkomst, openbaar te lezen voor je een account maakt. Zelfde tekst als in het CRM en in het beheer.
export const overeenkomstPagina = {
  slug: '/hulpverleners/overeenkomst/',
  sectie: 'pro',
  kort: 'Overeenkomst CRM',
  afgeschermd: true,
  zonderZij: true,
  title: 'Verwerkersovereenkomst voor het CRM van ToeslagBuddy',
  description: 'Lees vooraf wat we afspreken over de gegevens van je cliënten in het CRM. In gewone taal, volgens artikel 28 van de AVG. Je tekent online.',
  h1: 'De overeenkomst voor je CRM',
  intro: 'Zet je gegevens van cliënten in het CRM? Dan maken we hier afspraken over. Je leest hem hier en tekent hem online, nadat je een account hebt gemaakt.',
  body: () => `
<p><strong>Kort gezegd:</strong> de gegevens blijven van jou. Ze gaan versleuteld naar de server en wij kunnen ze niet lezen. Je kunt altijd stoppen, alles downloaden en alles wissen.</p>
<p class="bh-acties"><a class="knop" href="/crm/kantoor/" data-ev="start-crm">Maak je kantoor aan</a> <a class="knop-licht" href="/crm/" data-ev="start-crm-demo">Bekijk eerst de demo</a></p>
<h2>${TITEL}</h2>
<p class="subtiel">Versie ${VERSIE}</p>
${DELEN.map(([kop, alineas]) => `<h3>${esc(kop)}</h3>\n${alineas.map((t) => `<p>${esc(t)}</p>`).join('\n')}`).join('\n')}
<h2>Vragen over de overeenkomst?</h2>
<p>Mail naar <a href="mailto:info@toeslagbuddy.nl">info@toeslagbuddy.nl</a>. Lees ook hoe we met <a href="/privacy/">privacy</a> omgaan, of ga terug naar <a href="/hulpverleners/">de pagina voor hulpverleners</a>.</p>`,
};

// De pilot in vier weken. Zelfde afspraken als in docs/TOESLAGBUDDY_B2B_PLAN.md
export const pilotPagina = {
  slug: '/hulpverleners/pilot/',
  sectie: 'pro',
  kort: 'Pilot voor hulpverleners',
  afgeschermd: true,
  zonderZij: true,
  title: 'Pilot toeslagencontrole: vier weken testen met je team',
  description: 'Test vier weken gratis of je met de toeslagencontrole gemiste toeslagen vindt bij je cliënten. Zo gaat het, dit vragen we en zo beoordelen we het samen.',
  h1: 'Test de toeslagencontrole vier weken met je team',
  intro: 'We zoeken 10 tot 15 organisaties. Je controleert je eigen cliënten en vertelt ons eerlijk of het iets oplevert. Het is gratis en je kunt altijd stoppen.',
  body: () => `
<h2>Zo gaan de vier weken</h2>
<ol class="kort">
<li><strong>Week 1: probeer het uit.</strong> Bekijk het <a href="/hulpverleners/#lijst">voorbeeld</a> en controleer daarna één cliënt die je goed kent. Klopt de uitkomst?</li>
<li><strong>Week 2: controleer een deel van je lijst.</strong> Neem ongeveer 25 cliënten. Schrijf op hoeveel tijd het kost.</li>
<li><strong>Week 3: werk de actielijst af.</strong> Vraag aan of geef door wat nodig is, in Mijn toeslagen.</li>
<li><strong>Week 4: vertel wat het opleverde.</strong> Dat kan met het korte formulier hieronder.</li>
</ol>

<h2>Dit krijg je</h2>
<ul>
<li>De controle voor één cliënt en voor je hele lijst, met actielijst en notitie voor het dossier.</li>
<li>Antwoord op je vragen per e-mail.</li>
<li>Wat jij mist, komt bovenaan onze lijst.</li>
</ul>

<h2>Dit vragen we van je</h2>
<ul>
<li>Gebruik het vier weken voor echte cliënten, zonder ons hun gegevens te sturen.</li>
<li>Vergelijk de uitkomst met Mijn toeslagen voordat je iets wijzigt. De controle is een indicatie.</li>
<li>Vertel ook wat er níet klopt. Daar leren we het meest van.</li>
</ul>

<h2>Zo beoordelen we het samen</h2>
${tabel(['Vraag', 'De pilot is geslaagd als'], [
    ['Vind je cliënten die een toeslag missen of te veel krijgen?', 'Je er minstens één vindt die je nog niet kende'],
    ['Klopt de uitkomst met Mijn toeslagen?', 'De meeste meldingen terecht zijn'],
    ['Scheelt het tijd?', 'Je sneller klaar bent dan met je eigen werkwijze'],
    ['Gebruik je het nog een keer?', 'Je het volgend kwartaal weer wilt doen'],
  ])}
<p>We tellen de antwoorden van alle deelnemers bij elkaar op. Namen van organisaties noemen we alleen als je daar toestemming voor geeft.</p>

<h2>En daarna?</h2>
<p>Na vier weken zit je nergens aan vast. De controle blijft gratis. Wil je met je hele kantoor in het CRM werken? Dat kan vanaf € ${PRIJS.klein} per maand, en ${GRATIS_TEKST}. <a href="/hulpverleners/#prijs">Bekijk de prijzen</a>.</p>
<p><a class="knop" href="/hulpverleners/#pilot">Meld je organisatie aan</a></p>

<h2 id="klaar">Heb je de controle gebruikt? Vertel wat het opleverde</h2>
<p>Vijf korte vragen. Vul geen gegevens van cliënten in.</p>
${formulier('evaluatie-hulpverleners', 'Uitkomst van de toeslagencontrole', [
    ['email', 'E-mail', 'email', true, 'email'],
    ['organisatie', 'Organisatie of praktijk', 'text', false, 'organization'],
    ['gecontroleerd', 'Hoeveel cliënten heb je gecontroleerd?', 'keuze', false, ['1 tot 10', '11 tot 25', '26 tot 100', 'Meer dan 100']],
    ['gevonden', 'Bij hoeveel cliënten vond je iets dat je nog niet wist?', 'keuze', false, ['Bij niemand', 'Bij 1', 'Bij 2 tot 5', 'Bij meer dan 5']],
    ['klopte', 'Klopten de meldingen met Mijn toeslagen?', 'keuze', false, ['Ja, bijna allemaal', 'Ongeveer de helft', 'Meestal niet', 'Niet vergeleken']],
    ['opnieuw', 'Gebruik je het volgend kwartaal weer?', 'keuze', false, ['Ja', 'Misschien', 'Nee']],
    ['budget', PLANVRAAG, 'keuze', false, PLANNEN],
    ['mist', 'Wat klopte er niet of wat miste je?', 'textarea', false],
  ], 'Verstuur', 'We gebruiken je antwoorden alleen om de controle beter te maken.')}`,
  faq: [
    ['Is de pilot echt gratis?', 'Ja. Er komt geen rekening en geen abonnement achteraan.'],
    ['Sturen we gegevens van cliënten?', 'Nee. De controle draait op je eigen computer. Stuur ons ook geen lijsten of schermafbeeldingen met gegevens van cliënten.'],
    ['Hoeveel tijd kost meedoen?', 'Dat hangt af van je lijst. We vragen je om het bij te houden, want juist dat willen we weten.'],
  ],
};
