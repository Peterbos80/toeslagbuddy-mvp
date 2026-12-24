// De verhaallijn van de site: meer overhouden van je maand in drie stappen.
//   1. Krijg wat je toekomt   (toeslagen, kinderbijslag, ouders en zorg)
//   2. Betaal niets terug     (voorschot en inkomen kloppend houden)
//   3. Vaste lasten omlaag    (zorgverzekering, energie, internet en mobiel)
// Mijn Buddy houdt de momenten van alle drie de stappen bij; Voor
// hulpverleners doet stap 1 en 2 voor een hele cliëntenlijst tegelijk.
// Elke pagina die bij een stap hoort, toont de stappenbalk, zodat een
// bezoeker ziet waarom een onderdeel op de site staat.
import { icoon, partnerBlok, vergelijkerBlok, formulier, interesseBlok } from './layout.js';
import { betalingsregeling, plusDagen, BEZWAAR_DAGEN } from '../calc/terugbetalen.js';
import { tabel } from './tabellen.js';
import { KOLOMMEN } from '../calc/pro.js';
import { JAAR } from '../calc/params.js';
import { LIJSTEN, jaaroverzicht } from '../calc/herinneringen.js';

export const STAPPEN = [
  { nr: 1, url: '/#check', kop: 'Krijg wat je toekomt', sub: 'Toeslagen en regelingen', ico: 'euro' },
  { nr: 2, url: '/toeslag-terugbetalen/', kop: 'Betaal niets terug', sub: 'Voorschot en inkomen kloppend', ico: 'schild' },
  { nr: 3, url: '/besparen/', kop: 'Vaste lasten omlaag', sub: 'Zorg, energie, internet', ico: 'huis' },
];

// Bij welke stap hoort een pagina? 0 = alle drie (Mijn Buddy, hulpverleners)
export const STAP_OP = {
  '/zorgtoeslag-berekenen/': 1,
  '/huurtoeslag-berekenen/': 1,
  '/kindgebonden-budget-berekenen/': 1,
  '/kinderopvangtoeslag-berekenen/': 1,
  '/kinderbijslag-berekenen/': 1,
  '/alle-regelingen/': 1,
  '/regelingen-laag-inkomen/': 1,
  '/toeslagen-aanvragen/': 1,
  '/toeslagen-student/': 1,
  '/toeslagen-alleenstaande-ouder/': 1,
  '/toeslagen-aow/': 1,
  '/kansen/': 1,
  '/regelingen-gemeente/': 1,
  '/hoger-inkomen-toeslag/': 2,
  '/toeslag-terugbetalen/': 2,
  '/brief-van-toeslagen/': 2,
  '/brief-maken/': 2,
  '/brief-uitleggen/': 2,
  '/toetsingsinkomen/': 2,
  '/zzp-toeslagen/': 2,
  '/besparen/': 3,
  '/warmterekening-niet-betalen/': 3,
  '/noodfonds-energie/': 3,
  '/laadpaal-vergoeding/': 3,
  '/energiesubsidie/': 3,
  '/zorgverzekering-overstappen/': 3,
  '/energie-besparen/': 3,
  '/einde-salderen-thuisbatterij/': 3,
  '/verhuizen-checklist/': 3,
  '/abonnementen-overzicht/': 3,
  '/internet-en-mobiel-besparen/': 3,
  '/eigen-risico-berekenen/': 3,
  '/mijn-buddy/': 0,
  '/herinneringen/': 0,
  '/documentenkluis/': 0,
  '/hulpverleners/': 0,
};

export function stappenbalk(huidig) {
  const uitleg = huidig
    ? `Je bent bij stap ${huidig} van 3.`
    : 'Dit onderdeel helpt bij alle drie de stappen.';
  return `<nav class="stappenbalk" aria-label="Meer overhouden in drie stappen">
<p class="sb-kop"><strong>Meer overhouden in 3 stappen.</strong> ${uitleg} <a href="/#stappen">Waarom deze stappen?</a></p>
<ol>${STAPPEN.map((s) => `<li class="sb-stap${s.nr === huidig ? ' nu' : ''}"><a href="${s.url}"${s.nr === huidig ? ' aria-current="step"' : ''}><span class="sb-nr" aria-hidden="true">${s.nr}</span><span><strong>${s.kop}</strong><small>${s.sub}</small></span></a></li>`).join('')}</ol>
</nav>`;
}

// Startpagina: wat ToeslagBuddy anders maakt dan een rekensite. Links de vragen
// die na het bedrag komen, rechts een voorbeeldbrief met onze uitleg. De
// datums en bedragen in het voorbeeld komen uit dezelfde regels als de site.
export function verschilHome(nu = new Date()) {
  const briefdatum = plusDagen(nu.toISOString().slice(0, 10), -14);
  const lang = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const r = betalingsregeling(312);
  const jaar = Number(briefdatum.slice(0, 4)) - 1;
  const vraag = (url, ico, kop, tekst) => `<li><a href="${url}"><span class="o-ico">${icoon(ico)}</span><span><strong>${kop}</strong><span class="vs-tekst">${tekst}</span></span>${icoon('pijl', 'klein')}</a></li>`;
  return `<section class="verschil" aria-labelledby="verschil-kop">
<div class="vs-links">
<h2 id="verschil-kop">Rekenen is het begin. Wij helpen tot het geregeld is.</h2>
<p class="vs-intro">Een bedrag uitrekenen kan op veel plekken. De lastige vragen komen daarna. Daar helpen we je ook mee, gratis en zonder account.</p>
<ul class="vs-vragen">
${vraag('/toeslagen-aanvragen/', 'taak', 'Hoe vraag ik het aan?', 'Stap voor stap, met de uiterste datum.')}
${vraag('/brief-uitleggen/', 'brief', 'Wat staat er in deze brief?', 'Plak de tekst en zie wat je moet doen, en vóór wanneer.')}
${vraag('/brief-maken/', 'document', 'Het klopt niet, of ik kan niet betalen', 'Maak in een paar minuten je bezwaar of verzoek.')}
${vraag('/herinneringen/', 'kalender', 'Hoe vergeet ik niets?', 'Een mail op de vaste momenten van het jaar.')}
</ul>
</div>
<figure class="vs-voorbeeld">
<figcaption>Voorbeeld: van brief naar wat je kunt doen</figcaption>
<div class="vs-brief"><p class="vs-datum">Datum: ${lang(briefdatum)}</p><p><strong>Definitieve berekening zorgtoeslag ${jaar}</strong></p><p>U hebt te veel zorgtoeslag ontvangen. U moet <mark>€ ${r.bedrag}</mark> terugbetalen.</p></div>
<div class="vs-uitleg"><p class="vs-naam">${icoon('vink', 'klein')} In gewone taal</p>
<dl>
<div><dt>Wat is dit?</dt><dd>De eindafrekening van ${jaar}. Je kreeg meer dan waar je recht op had.</dd></div>
<div><dt>In één keer lukt niet?</dt><dd>In ${r.maanden} delen van € ${r.maandbedrag}, plus ongeveer € ${r.rente} rente in totaal.</dd></div>
<div><dt>Niet mee eens?</dt><dd>Bezwaar maken kan tot en met <strong>${lang(plusDagen(briefdatum, BEZWAAR_DAGEN))}</strong>.</dd></div>
</dl>
<a class="knop" href="/brief-uitleggen/">Laat je eigen brief uitleggen</a></div>
</figure>
</section>`;
}

// Startpagina: de drie stappen groot, met Mijn Buddy eronder
export function stappenHome() {
  const kaart = (nr, url, kop, tekst, actie) => `<li><a class="stapkaart s${nr}" href="${url}"><span class="stap-nr">Stap ${nr}</span><strong>${kop}</strong><span class="stap-tekst">${tekst}</span><span class="stap-actie">${actie} ${icoon('pijl', 'klein')}</span></a></li>`;
  return `<section class="visie" id="stappen" aria-labelledby="visie-kop">
<h2 id="visie-kop">Meer overhouden van je maand, in drie stappen</h2>
<p class="visie-intro">Huishoudens laten elk jaar geld liggen: toeslagen die niet zijn aangevraagd, voorschotten die niet meer kloppen en vaste lasten die te duur zijn. ToeslagBuddy helpt je met alle drie. Gratis, onafhankelijk, en je gegevens blijven van jou.</p>
<ol class="drie-stappen">
${kaart(1, '#check', 'Krijg wat je toekomt', 'Zorgtoeslag, huurtoeslag, kindgebonden budget en regelingen van je gemeente. Aanvragen kan nog tot 1 september van het jaar erna.', 'Doe de check (2 minuten)')}
${kaart(2, '/toeslag-terugbetalen/', 'Betaal niets terug', 'Klopt je voorschot nog met je inkomen? Een kleine wijziging nu voorkomt dat je later honderden euro’s moet terugbetalen.', 'Controleer je voorschot')}
${kaart(3, '/besparen/', 'Verlaag je vaste lasten', 'Zorgverzekering, energie, internet en mobiel. Overstappen kost een kwartier en scheelt vaak tientallen euro’s per maand.', 'Zo verlaag je ze')}
</ol>
<div class="stap-buddy"><span class="o-ico">${icoon('kalender', 'groot')}</span><div><strong>Mijn Buddy houdt het voor je bij.</strong> <span>Alle deadlines van de drie stappen op één rij, in je eigen agenda: aanvragen, voorschot controleren, overstappen, contracten die aflopen. Zonder account.</span></div><a class="knop-licht" href="/mijn-buddy/">Open Mijn Buddy</a></div>
</section>`;
}

// Cliëntenlijst controleren (public/js/pro-app.js); alles lokaal in de browser
function clientenCheck() {
  return `<section class="rekenkaart" aria-label="Cliëntenlijst">
<div class="pro-knoppen">
<label class="knop-licht" style="cursor:pointer">📄 CSV-bestand kiezen<input type="file" id="pro-bestand" accept=".csv,text/csv" hidden></label>
<button type="button" class="knop-licht" id="pro-voorbeeld">Voorbeeld laden</button>
<button type="button" class="knop-licht" id="pro-sjabloon">Sjabloon downloaden</button>
</div>
<div>
<label for="pro-invoer" class="label">Of plak hier je lijst (met kopregel):</label>
<textarea id="pro-invoer" spellcheck="false" placeholder="${KOLOMMEN.map(([k]) => k).join(';')}"></textarea>
<p><button type="button" class="knop" id="pro-controleer">Controleer lijst</button></p>
</div>
<p class="privacy-noot">🔒 De controle draait in je eigen browser. Cliëntgegevens gaan niet naar ons of naar iemand anders.</p>
</section>
<div id="pro-uitkomst" aria-live="polite"></div>
<details class="faq"><summary>Welke kolommen kan ik gebruiken?</summary><div><p>Scheidingsteken puntkomma of komma. Ja/nee-velden mogen ook j/n of 1/0 zijn. Onbekende kolommen worden genegeerd.</p>${tabel(['Kolom', 'Betekenis'], KOLOMMEN.map(([k, b]) => [`<code>${k}</code>`, b]))}</div></details>`;
}

const tegel = (url, ico, kop, tekst, wanneer) => `<a class="vl-kaart" href="${url}"><span class="o-ico">${icoon(ico, 'groot')}</span><strong>${kop}</strong><span>${tekst}</span><span class="vl-wanneer">${icoon('klok', 'klein')} ${wanneer}</span></a>`;

const eerlijk = `<aside class="let-op" aria-label="Zo verdient ToeslagBuddy"><strong>Zo verdient ToeslagBuddy.</strong> Bij vaste lasten kunnen partnerlinks staan naar vergelijkers of aanbieders. Kies je via zo’n link, dan krijgen wij een vergoeding van die partij. Jij betaalt niets extra. Partners hebben geen invloed op de uitleg, en we zetten er altijd “Partnerlink” bij.</aside>`;

const buddyTip = (wat) => `<aside class="kruis o-buddy" aria-label="Herinnering"><span class="o-ico">${icoon('kalender', 'groot')}</span><div><h3>Vergeet de datum niet</h3><p>Zet ${wat} in Mijn Buddy. Dan staat er op tijd een herinnering in je eigen agenda.</p><a class="knop-licht" href="/mijn-buddy/">Naar Mijn Buddy →</a></div></aside>`;

export const stappenPaginas = [
  {
    slug: '/besparen/',
    kort: 'Vaste lasten omlaag',
    title: 'Vaste lasten verlagen: zorgverzekering, energie en internet',
    description: 'Stap 3 van meer overhouden: verlaag je vaste lasten. Wanneer je kunt overstappen van zorgverzekering, energie, internet en mobiel, en waar je op let. Onafhankelijk uitgelegd.',
    h1: 'Vaste lasten omlaag',
    intro: 'Een toeslag is geld erbij. Wat je overhoudt, hangt ook af van wat er elke maand afgaat. Drie vaste lasten kun je zelf verlagen.',
    body: () => `
<div class="vl-raster">
${tegel('/zorgverzekering-overstappen/', 'zorg', 'Zorgverzekering', 'De goedkoopste en duurste basisverzekering schelen ruim € 50 per maand, voor dezelfde basisdekking.', `Overstappen kan tot en met 31 december ${JAAR}`)}
${tegel('/energie-besparen/', 'bliksem', 'Energie', 'Vergelijk je contract, zet je maandbedrag goed en kijk of je gemeente helpt bij een laag inkomen.', 'Variabel contract: altijd. Vast contract: aan het einde.')}
${tegel('/noodfonds-energie/', 'hand', 'Noodfonds Energie', 'Steun van € 120 tot € 1.800 als je veel van je inkomen kwijt bent aan energie. Doe de check in een minuut.', 'Aanvragen van 4 januari tot en met 7 mei 2027')}
${tegel('/warmterekening-niet-betalen/', 'waarschuwing', 'Stadsverwarming te duur?', 'Zie wat warmte in 2027 hoogstens mag kosten, wat je rechten zijn en maak een brief voor een betalingsregeling.', 'Hogere prijzen vanaf 1 januari 2027')}
${tegel('/energiesubsidie/', 'huis', 'Subsidie voor je woning', 'Isolatie, glas of een warmtepomp: wat krijg je terug van het Rijk en van je gemeente?', 'Aanvragen vanaf 5 januari 2027')}
${tegel('/laadpaal-vergoeding/', 'bliksem', 'Geld voor thuisladen', 'Laad je je elektrische auto thuis? Bereken je vergoeding en lees waar je op moet letten.', 'Contract loopt per kalenderjaar')}
${tegel('/eigen-risico-berekenen/', 'rekenmachine', 'Eigen risico', 'Een vrijwillig eigen risico geeft premiekorting, maar kost je meer als je zorg nodig hebt. Reken uit wat voor jou slim is.', 'Kies je eigen risico vóór 1 januari')}
${tegel('/internet-en-mobiel-besparen/', 'telefoon', 'Internet en mobiel', 'Na je eerste contractperiode kun je elke maand opzeggen. Daar zit vaak de grootste besparing.', 'Na de contractperiode: maandelijks opzegbaar')}
</div>
${partnerBlok('energie', 'besparen')}
${partnerBlok('internet', 'besparen')}
${partnerBlok('mobiel', 'besparen')}
${partnerBlok('verzekeringen', 'besparen')}
<h2>Waarom staat dit op ToeslagBuddy?</h2>
<p>ToeslagBuddy helpt je in drie stappen meer over te houden: <a href="/#check">krijg wat je toekomt</a>, <a href="/toeslag-terugbetalen/">betaal niets terug</a> en verlaag je vaste lasten. Voor veel huishoudens met een toeslag zijn de vaste lasten de grootste uitgave. Een kwartier vergelijken levert daar vaak meer op dan een jaar lang op de boodschappen letten.</p>
<h2>Wanneer kun je overstappen?</h2>
${tabel(['Vaste last', 'Wanneer overstappen', 'Let op'], [
  ['Zorgverzekering', `Tot en met 31 december ${JAAR}; daarna per 1 januari volgend jaar`, 'Je zorgtoeslag verandert niet als je overstapt. De nieuwe verzekeraar zegt je oude verzekering voor je op.'],
  ['Energie, variabel contract', 'Altijd, met een opzegtermijn van hoogstens 30 dagen', 'Je nieuwe leverancier regelt de opzegging.'],
  ['Energie, vast contract', 'Kosteloos aan het einde van je contract', 'Tussentijds opzeggen kan een opzegvergoeding kosten. Kijk in je contract.'],
  ['Internet en mobiel', 'Na de eerste contractperiode elke maand, met een opzegtermijn van hoogstens 1 maand', 'Met nummerbehoud houd je je telefoonnummer.'],
], 'Wanneer je kunt overstappen')}
${buddyTip('de einddatum van je energie-, internet- en mobiele contract')}
${eerlijk}
<h2>Lukt het niet om rond te komen?</h2>
<p>Overstappen helpt, maar lost geldzorgen niet altijd op. Je gemeente helpt gratis met schuldhulp en heeft vaak extra regelingen, zoals bijzondere bijstand of kwijtschelding van gemeentelijke belastingen. Zie <a href="/regelingen-laag-inkomen/">regelingen bij een laag inkomen</a> of bel gratis met Geldfit: <a href="tel:08008115">0800 8115</a>.</p>`,
    faq: [
      ['Verandert mijn zorgtoeslag als ik overstap?', 'Nee. Je zorgtoeslag hangt af van je inkomen en vermogen, niet van je verzekeraar of je premie.'],
      ['Moet ik mijn oude contract zelf opzeggen?', 'Bij zorgverzekering, energie en meestal ook internet regelt je nieuwe aanbieder de opzegging. Bij mobiel zeg je zelf op, of je regelt nummerbehoud via je nieuwe aanbieder.'],
      ['Verdienen jullie aan mijn keuze?', 'Soms. Staat er “Partnerlink” bij een knop, dan krijgen wij een vergoeding als je via die link iets afsluit. Jij betaalt niets extra, en onze uitleg is hetzelfde met of zonder partner.'],
    ],
  },
  {
    slug: '/energie-besparen/',
    kort: 'Energie',
    title: `Energie goedkoper in ${JAAR + 1}: overstappen, maandbedrag en hulp`,
    description: 'Wat je kunt doen aan je energierekening: je contract vergelijken, je maandbedrag goed zetten, wat het einde van salderen betekent en hulp van je gemeente bij een laag inkomen.',
    h1: 'Energie goedkoper',
    intro: 'Drie dingen die je zelf kunt doen: je contract vergelijken, je maandbedrag laten kloppen en kijken of je gemeente helpt.',
    body: () => `
${vergelijkerBlok('energie', 'energie-besparen')}
<h2>In het kort</h2>
<ul>
<li><strong>Variabel contract?</strong> Dan kun je altijd overstappen, met een opzegtermijn van hoogstens 30 dagen. Je nieuwe leverancier zegt je oude contract voor je op.</li>
<li><strong>Vast contract?</strong> Overstappen aan het einde van je contract kost niets. Zeg je eerder op, dan kan je leverancier een opzegvergoeding rekenen. Hoeveel, staat in je contract.</li>
<li><strong>Maandbedrag te hoog of te laag?</strong> Je maandbedrag is een voorschot, net als bij je toeslag. Is het te laag, dan betaal je bij de jaarafrekening bij. Pas het aan in de app of op de site van je leverancier.</li>
</ul>
<h2>Je maandbedrag: hetzelfde principe als je toeslag</h2>
<p>Bij toeslagen voorkom je terugbetalen door je voorschot te laten kloppen met je inkomen. Bij energie werkt het net zo: kijk een paar keer per jaar naar je verbruik in de app van je leverancier. Verbruik je meer dan verwacht, verhoog dan je maandbedrag. Zo krijg je geen schrik bij de jaarafrekening.</p>
<h2>Zonnepanelen: salderen stopt op 1 januari 2027</h2>
<p>Vanaf 1 januari 2027 mag je de stroom die je teruglevert niet meer wegstrepen tegen de stroom die je gebruikt. Wat je teruglevert, levert dan minder op, en sommige leveranciers rekenen terugleverkosten. Vergelijk daarom niet alleen de prijs per kWh, maar ook de terugleververgoeding en eventuele terugleverkosten. Gebruik je stroom zo veel mogelijk zelf als de zon schijnt. <a href="/einde-salderen-thuisbatterij/">Reken uit wat het einde van salderen jou kost</a>, en lees of een thuisbatterij slim is.</p>
<h2>Besparen zonder over te stappen</h2>
<ul>
<li>Zet de verwarming lager als je slaapt of weg bent.</li>
<li>Douche korter en was op 30 graden.</li>
<li>Zet apparaten helemaal uit in plaats van op stand-by.</li>
<li>Huur je? Vraag je verhuurder naar isolatie of energiebesparende maatregelen.</li>
</ul>
<h2>Kun je je energierekening niet betalen?</h2>
<ol>
<li><strong>Vraag meteen om een betalingsregeling.</strong> Zolang je daarover in overleg bent, mag je leverancier je niet afsluiten. <a href="/warmterekening-niet-betalen/#brief">Maak de brief</a>.</li>
<li><strong>Check het Noodfonds Energie.</strong> Van 4 januari tot en met 7 mei 2027 kun je steun aanvragen. <a href="/noodfonds-energie/">Doe de check</a>.</li>
<li><strong>Vraag je gemeente om hulp</strong>, zoals bijzondere bijstand of een energiecoach. <a href="/regelingen-gemeente/">Zoek op je postcode</a>.</li>
</ol>
<p>Je leverancier moet je drie keer schriftelijk herinneren voordat hij je mag afsluiten. Reageer altijd: wie niets laat horen, kan wel worden afgesloten. Heb je stadsverwarming? Lees <a href="/warmterekening-niet-betalen/">wat je rechten zijn</a>.</p>
${buddyTip('de einddatum van je energiecontract')}
${eerlijk}`,
    faq: [
      ['Wat is beter: een vast of een variabel contract?', 'Een vast contract geeft zekerheid over de prijs, maar je zit eraan vast. Een variabel contract kun je altijd opzeggen, maar de prijs kan stijgen en dalen. Vergelijk de totale kosten per jaar voor jouw verbruik.'],
      ['Telt een hogere energierekening mee voor mijn huurtoeslag?', 'Nee. Voor de huurtoeslag tellen alleen de kale huur en een paar servicekosten mee, zoals schoonmaak van gemeenschappelijke ruimtes. Energie telt niet mee.'],
    ],
  },
  {
    slug: '/einde-salderen-thuisbatterij/',
    kort: 'Einde salderen',
    title: 'Einde salderen 2027: wat kost het, en loont een thuisbatterij?',
    description: 'Op 1 januari 2027 stopt salderen. Reken uit wat dat jou kost en wanneer een thuisbatterij of zelf meer stroom gebruiken loont. Met de officiële regels.',
    h1: 'Einde salderen: wat betekent het voor jou?',
    intro: 'Op 1 januari 2027 stopt de salderingsregeling. Wat je met je zonnepanelen teruglevert, mag je dan niet meer wegstrepen tegen wat je gebruikt. Reken hier uit wat dat jou kost, en wat je eraan kunt doen.',
    script: ['salderen-app.js'],
    body: () => `
<section class="helder-blok" data-salderen aria-labelledby="sal-kop">
<h2 id="sal-kop">Reken uit wat het einde van salderen jou kost</h2>
<p>Pak je laatste jaarafrekening en je (nieuwe) energiecontract erbij. Alles wat je invult, blijft op je apparaat.</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="sal-terug">Teruggeleverd aan het net, per jaar (kWh)</label><input id="sal-terug" name="terug" inputmode="decimal" autocomplete="off" required placeholder="bijv. 2500"><small>Op je jaarafrekening: "teruglevering".</small></div>
<div class="mb-veld"><label for="sal-afname">Van het net afgenomen, per jaar (kWh)</label><input id="sal-afname" name="afname" inputmode="decimal" autocomplete="off" required placeholder="bijv. 3500"><small>Op je jaarafrekening: "levering" of "verbruik", normaal en dal samen.</small></div>
<div class="mb-veld"><label for="sal-prijs">Je stroomprijs per kWh, inclusief belasting (€)</label><input id="sal-prijs" name="prijs" inputmode="decimal" autocomplete="off" required placeholder="bijv. 0,28"><small>Leveringstarief plus energiebelasting en btw.</small></div>
<div class="mb-veld"><label for="sal-vergoeding">Terugleververgoeding per kWh vanaf 2027 (€)</label><input id="sal-vergoeding" name="vergoeding" inputmode="decimal" autocomplete="off" required placeholder="bijv. 0,05"><small>Staat in je contract of het aanbod van je leverancier.</small></div>
<div class="mb-veld"><label for="sal-kosten">Terugleverkosten per kWh (€) <small>(optioneel)</small></label><input id="sal-kosten" name="kosten" inputmode="decimal" autocomplete="off" placeholder="bijv. 0,02"><small>Vanaf 2027 moet dit op je factuur staan.</small></div>
<div class="mb-veld"><label for="sal-extra">Hoeveel kWh kun je per jaar extra zelf gebruiken? <small>(optioneel)</small></label><input id="sal-extra" name="extra" inputmode="decimal" autocomplete="off" placeholder="bijv. 800"><small>Met een thuisbatterij, of door overdag te wassen en te laden.</small></div>
<div class="mb-veld"><label for="sal-batterij">Prijs van een thuisbatterij, inclusief installatie (€) <small>(optioneel)</small></label><input id="sal-batterij" name="batterij" inputmode="decimal" autocomplete="off" placeholder="bijv. 4000"></div>
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-salderen-uitkomst aria-live="polite"></div>
</section>
${partnerBlok('energie', 'einde-salderen')}
<h2>Wat verandert er op 1 januari 2027?</h2>
<ul>
<li><strong>Tot en met 31 december 2026</strong> streep je de stroom die je teruglevert weg tegen de stroom die je gebruikt. Daarover betaal je geen stroomkosten, netwerkkosten en energiebelasting.</li>
<li><strong>Vanaf 1 januari 2027</strong> mag dat niet meer. Je kunt wel blijven terugleveren, en voor alle stroom die je teruglevert krijg je een <strong>vergoeding</strong> van je energieleverancier.</li>
<li><strong>Tot 2030</strong> moet die vergoeding minimaal 50% van het kale leveringstarief zijn (het stroomtarief zonder belastingen). Hoe hoog precies, hangt af van je contract.</li>
<li>Stroom die je <strong>zelf opwekt en direct gebruikt</strong>, blijft het voordeligst: daarover betaal je geen belastingen en geen terugleverkosten.</li>
</ul>
<h2>Terugleverkosten: hier let je op</h2>
<p>Veel leveranciers rekenen kosten voor het terugleveren van stroom. Dat mogen alleen kosten zijn die de leverancier echt maakt. Vanaf 1 januari 2027 moet je leverancier bij een aanbod uitleggen hoe de terugleverkosten worden berekend, en op je factuur zetten hoeveel ze per teruggeleverde kWh waren. De vergoeding en de kosten worden tegen elkaar weggestreept; zijn de kosten hoger, dan kost terugleveren je geld. De Autoriteit Consument en Markt (ACM) houdt hier toezicht op.</p>
<p><strong>Tip:</strong> vergelijk contracten dus niet alleen op de prijs per kWh, maar ook op de terugleververgoeding en de terugleverkosten. Vul ze hierboven in om contracten naast elkaar te zetten.</p>
<h2>Is een thuisbatterij slim?</h2>
<p>Met een thuisbatterij bewaar je stroom van overdag voor 's avonds. Zo gebruik je meer van je eigen stroom en lever je minder terug. Wat dat oplevert, hangt af van het verschil tussen je stroomprijs en je netto terugleververgoeding: de rekenhulp hierboven rekent het voor je uit.</p>
<ul>
<li><strong>Dubbele energiebelasting:</strong> zonder salderen zou je energiebelasting kunnen betalen over stroom die je alleen in je batterij opslaat en weer teruglevert. Vanaf 1 januari 2027 kunnen energieleveranciers dat voorkomen, als ze met je slimme meter kunnen aantonen welke stroom alleen is opgeslagen en weer teruggeleverd. Niet elke leverancier kan dat al op 1 januari. <strong>Vraag je leverancier of hij dit doet</strong> voordat je een batterij koopt.</li>
<li><strong>Goedkoper alternatief:</strong> zet de wasmachine, vaatwasser of het laden van je auto overdag aan, als de zon schijnt. Dat kost niets en werkt net zo: meer eigen stroom gebruiken.</li>
</ul>
<h2>Huur je een woning met zonnepanelen van je verhuurder?</h2>
<p>Volgens onderzoek van het ministerie van VRO, Aedes en de Woonbond hebben huurders met zonnepanelen na het einde van salderen meestal een financieel nadeel: de servicekosten voor de panelen blijven gelijk, terwijl de opbrengst daalt. Gebruik je stroom zo veel mogelijk overdag. Vraag je verhuurder of de servicekosten voor de zonnepanelen nog redelijk zijn; kom je er samen niet uit, dan kun je naar de Huurcommissie.</p>
<h2>Subsidies en goedkope leningen voor verduurzamen</h2>
<ul>
<li><strong>Zonnepanelen:</strong> daarvoor is geen subsidie, maar je betaalt sinds 2023 <strong>0% btw</strong> op zonnepanelen en de installatie op je woning.</li>
<li><strong>Warmtepomp:</strong> met de ISDE-subsidie krijg je tot 30% van de kosten terug, minimaal € 500 als je warmtepomp op de apparatenlijst staat. Vanaf 2027 krijg je € 200 extra voor een slimme warmtepomp.</li>
<li><strong>Isolatie:</strong> ook voor isolatie (spouwmuur, dak, vloer, HR++-glas) is er ISDE-subsidie, met een vast bedrag per vierkante meter.</li>
<li><strong>Lenen:</strong> met de Energiebespaarlening van het Nationaal Warmtefonds leen je tegen een lage rente; met een laag inkomen of zonder leenruimte betaal je geen rente. De combinatielening is voor eigenaren die op basis van hun inkomen niet kunnen lenen: geen rente en de eerste 5 jaar niet aflossen.</li>
<li><strong>Laag inkomen?</strong> Veel gemeenten hebben energiecoaches en -fixers (via het Energiehuis) die gratis helpen met tochtstrips, radiatorfolie en bespaaradvies. Vraag ernaar bij je gemeente. Zie ook <a href="/regelingen-laag-inkomen/">regelingen bij een laag inkomen</a>.</li>
</ul>
<p>Aanvragen doe je bij de Rijksdienst voor Ondernemend Nederland (RVO) of het Nationaal Warmtefonds. ToeslagBuddy legt alleen uit en verdient niets aan subsidies.</p>
<h2>Bronnen</h2>
<ul class="bronnen-lijst">
<li><a href="https://www.rijksoverheid.nl/themas/klimaat-milieu-en-natuur/energie-thuis/salderingsregeling" rel="noopener">Rijksoverheid: Salderingsregeling</a></li>
<li><a href="https://www.rijksoverheid.nl/actueel/nieuws/2026/12/07/dubbele-belasting-thuisbatterijen-te-voorkomen-vanaf-2027" rel="noopener">Rijksoverheid: Dubbele belasting thuisbatterijen te voorkomen vanaf 2027 (7 december 2026)</a></li>
<li><a href="https://www.rijksoverheid.nl/actueel/nieuws/2025/05/30/einde-salderingsregeling-nadelig-effect-voor-huurders-van-corporatiewoningen" rel="noopener">Rijksoverheid: Einde salderingsregeling, nadelig effect voor huurders (30 mei 2025)</a></li>
<li><a href="https://www.rijksoverheid.nl/themas/klimaat-milieu-en-natuur/energie-thuis/vraag-en-antwoord/energie-thuis/krijg-ik-subsidie-voor-zonnepanelen" rel="noopener">Rijksoverheid: Krijg ik subsidie voor zonnepanelen?</a></li>
<li><a href="https://www.rijksoverheid.nl/themas/klimaat-milieu-en-natuur/energie-thuis/vraag-en-antwoord/energie-thuis/krijg-ik-subsidie-voor-een-warmtepomp" rel="noopener">Rijksoverheid: Krijg ik subsidie voor een warmtepomp?</a></li>
<li><a href="https://www.rijksoverheid.nl/themas/klimaat-milieu-en-natuur/energie-thuis/vraag-en-antwoord/energie-thuis/subsidie-isolatie-huis" rel="noopener">Rijksoverheid: Subsidie voor het isoleren van je huis</a></li>
<li><a href="https://www.rijksoverheid.nl/actueel/nieuws/2026/12/16/euro960-miljoen-om-energierekening-huishoudens-en-kleine-ondernemers-te-verlagen" rel="noopener">Rijksoverheid: € 960 miljoen om de energierekening te verlagen (16 december 2026)</a></li>
</ul>
<p class="subtiel">Gecontroleerd op 23 december 2026.</p>
${buddyTip('de einddatum van je energiecontract')}
${eerlijk}`,
    faq: [
      ['Wanneer stopt de salderingsregeling?', 'Op 1 januari 2027. Tot en met 31 december 2026 mag je de stroom die je teruglevert nog wegstrepen tegen de stroom die je gebruikt.'],
      ['Wat krijg ik vanaf 2027 voor stroom die ik teruglever?', 'Een terugleververgoeding van je energieleverancier. Tot 2030 is die minimaal 50% van het kale leveringstarief (zonder belastingen). Je leverancier mag daar terugleverkosten van aftrekken, alleen voor kosten die hij echt maakt.'],
      ['Wat zijn terugleverkosten?', 'Kosten die je energieleverancier rekent voor het verwerken van de stroom die je teruglevert. Vanaf 2027 moet de leverancier uitleggen hoe ze worden berekend en ze per kWh op je factuur zetten. Zijn ze hoger dan je vergoeding, dan kost terugleveren je geld.'],
      ['Betaal ik met een thuisbatterij dubbele energiebelasting?', 'Dat kan, maar vanaf 1 januari 2027 kunnen energieleveranciers het voorkomen als ze met je slimme meter aantonen welke stroom alleen is opgeslagen en weer teruggeleverd. Vraag je leverancier of hij dat doet voordat je een batterij koopt.'],
      ['Is er subsidie voor zonnepanelen of een thuisbatterij?', 'Voor zonnepanelen is er geen subsidie, maar je betaalt 0% btw op de panelen en de installatie op je woning. Voor een warmtepomp en isolatie is er wel ISDE-subsidie. Lenen kan goedkoop met de Energiebespaarlening van het Nationaal Warmtefonds.'],
      ['Lonen zonnepanelen nog na 2027?', 'Volgens de Rijksoverheid wel: zonnepanelen gaan gemiddeld 25 jaar mee en verdienen zich ruim binnen die tijd terug, ook zonder salderen. De terugverdientijd kan wel langer worden, vooral als je weinig van je eigen stroom zelf gebruikt.'],
    ],
  },
  {
    slug: '/internet-en-mobiel-besparen/',
    kort: 'Internet en mobiel',
    title: 'Internet en mobiel goedkoper: wanneer en hoe je overstapt',
    description: 'Na je eerste contractperiode kun je je internet- of mobiele abonnement elke maand opzeggen. Zo stap je over, houd je je nummer en voorkom je dat je te veel betaalt.',
    h1: 'Internet en mobiel goedkoper',
    intro: 'Na je eerste contractperiode kun je elke maand opzeggen. Daar zit vaak de grootste besparing, zeker als je toestel al is afbetaald.',
    body: () => `
${vergelijkerBlok('internet', 'internet-besparen')}
<h2>In het kort</h2>
<ul>
<li><strong>Eerste contractperiode voorbij?</strong> Dan loopt je abonnement door, maar mag je opzeggen met een opzegtermijn van hoogstens 1 maand.</li>
<li><strong>Toestel al afbetaald?</strong> Dan betaal je met een abonnement mét toestel vaak te veel. Een sim-only abonnement is dan bijna altijd goedkoper.</li>
<li><strong>Je nummer houden?</strong> Vraag nummerbehoud aan bij je nieuwe aanbieder. Die regelt de overstap.</li>
</ul>
<h2>Mobiel: kijk naar wat je echt gebruikt</h2>
<p>Kijk in de app van je aanbieder hoeveel data, belminuten en sms je de afgelopen maanden gebruikte. Veel mensen betalen voor een bundel die ze niet halen. Gebruik je vooral wifi thuis en op je werk, dan is een kleine bundel vaak genoeg.</p>
${vergelijkerBlok('mobiel', 'internet-besparen')}
<h2>Internet: vergelijk op je eigen adres</h2>
<p>Welke aanbieders en snelheden je kunt krijgen, verschilt per straat. Vergelijk daarom altijd op je eigen postcode en huisnummer. Vraag ook bij je huidige aanbieder of er een aanbieding voor bestaande klanten is: soms krijg je die alleen als je erom vraagt.</p>
<h2>Laag inkomen?</h2>
<p>Sommige gemeenten en aanbieders helpen bij een laag inkomen, bijvoorbeeld met een goedkoper abonnement of een vergoeding via de gemeente. Vraag het na bij je gemeente. Zie ook <a href="/regelingen-laag-inkomen/">regelingen bij een laag inkomen</a> en, als je studeert, <a href="/toeslagen-student/">toeslagen voor studenten</a>.</p>
${buddyTip('de einddatum van je internet- en mobiele contract')}
${eerlijk}`,
    faq: [
      ['Kan ik tussentijds opzeggen tijdens mijn eerste contractperiode?', 'Meestal niet zonder kosten. Dan betaal je vaak de rest van de contractperiode of het restant van je toestel. Na de eerste contractperiode kun je elke maand opzeggen.'],
      ['Wat gebeurt er met mijn toestel als ik overstap?', 'Je toestel is van jou als het is afbetaald. Is het nog niet afbetaald, dan betaal je het restant. Kijk in je contract of in de app van je aanbieder.'],
    ],
  },
  {
    slug: '/verhuizen-checklist/',
    kort: 'Verhuizen',
    title: 'Verhuischecklist: gemeente, toeslagen, energie en internet',
    description: 'Vul je verhuisdatum in en zie wanneer je wat moet regelen: gemeente, huurtoeslag, energie, internet en meterstanden. Met agendalinks en een afvinklijst. Gratis.',
    h1: 'Verhuizen: wat regel je wanneer?',
    intro: 'Vul je verhuisdatum in. Dan zie je de uiterste data voor de gemeente en Dienst Toeslagen, en wat je verder moet regelen. Alles blijft op je apparaat.',
    script: ['verhuizen-app.js', 'familie-checklist.js'],
    body: () => `
<section class="helder-blok" data-verhuizen aria-labelledby="vh-kop">
<h2 id="vh-kop">Jouw verhuisdata</h2>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="vh-datum">Op welke dag verhuis je?</label><input id="vh-datum" name="datum" type="date" required></div>
</div>
<p><button class="knop" type="submit">Laat mijn data zien</button></p>
</form>
<div data-vh-uitkomst aria-live="polite"></div>
</section>

<h2>Checklist: wat moet je regelen?</h2>
<p>Vink af wat klaar is. Dat onthoudt alleen je eigen apparaat.</p>
<div class="vh-lijst" data-checklist="tb-verhuizen-v1">
<div class="vh-voortgang"><strong data-check-tekst>0 van 12 gedaan</strong><div class="vh-balk" role="img" aria-label="Voortgang"><i data-check-balk></i></div><button type="button" class="knop-licht" data-check-print>Print</button></div>
<section class="vh-fase"><h3>Voor de verhuizing</h3>
<div class="vh-stap"><input type="checkbox" id="vh-huurcheck" data-stap="huurcheck"><div><label for="vh-huurcheck">Check of je in je nieuwe woning huurtoeslag kunt krijgen</label><p>Dat hangt af van je nieuwe huur, je inkomen en je vermogen. <a href="/huurtoeslag-berekenen/">Reken het uit</a>.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-oud" data-stap="oud"><div><label for="vh-oud">Zeg je oude huur op, of regel de verkoop</label><p>Kijk in je huurcontract hoe lang je opzegtermijn is.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-energie" data-stap="energie"><div><label for="vh-energie">Neem je energiecontract mee, of kies een nieuw contract</label><p>Een verhuizing is een goed moment om te vergelijken. <a href="/energie-besparen/">Zo bespaar je op energie</a>.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-internet" data-stap="internet"><div><label for="vh-internet">Regel internet op je nieuwe adres</label><p>Niet elk adres heeft dezelfde aansluiting. Neem je abonnement mee of stap over. <a href="/internet-en-mobiel-besparen/">Internet en mobiel vergelijken</a>.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-gemeente" data-stap="gemeente"><div><label for="vh-gemeente">Geef je verhuizing door aan je nieuwe gemeente</label><p>Dat kan vanaf 4 weken voor de verhuizing en moet uiterlijk 5 dagen erna. Meestal online met DigiD, op de website van je nieuwe gemeente.</p></div></div>
</section>
<section class="vh-fase"><h3>Op de verhuisdag</h3>
<div class="vh-stap"><input type="checkbox" id="vh-meters" data-stap="meters"><div><label for="vh-meters">Noteer de meterstanden in je oude en je nieuwe woning</label><p>Stroom, gas en water. Maak er een foto van, met de datum.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-opname" data-stap="opname"><div><label for="vh-opname">Loop de woning door en leg gebreken vast</label><p>Maak foto&#39;s van schade of gebreken in je oude en je nieuwe woning, en geef ze aan de verhuurder of verkoper.</p></div></div>
</section>
<section class="vh-fase"><h3>Na de verhuizing: binnen 4 weken</h3>
<div class="vh-stap"><input type="checkbox" id="vh-huur" data-stap="huur"><div><label for="vh-huur">Geef je nieuwe huur door in Mijn toeslagen</label><p>Heb je huurtoeslag? Dan moet je je nieuwe huur zelf doorgeven, binnen 4 weken. Je adres krijgt Dienst Toeslagen van de gemeente.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-partner" data-stap="partner"><div><label for="vh-partner">Woon je nu samen of met anderen? Geef het door</label><p>Een toeslagpartner of medebewoner telt mee voor je toeslagen. <a href="/toeslagpartner/">Wie is je toeslagpartner?</a></p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-aanvragen" data-stap="aanvragen"><div><label for="vh-aanvragen">Nog geen huurtoeslag? Vraag hem aan</label><p>Over dit jaar kan dat nog tot 1 september volgend jaar, in Mijn toeslagen.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-adres" data-stap="adres"><div><label for="vh-adres">Geef je nieuwe adres door aan bank, werkgever, verzekeraars en abonnementen</label><p>Ook aan school, huisarts en tandarts. Overheidsinstanties zoals Dienst Toeslagen en de Belastingdienst krijgen je adres van de gemeente.</p></div></div>
<div class="vh-stap"><input type="checkbox" id="vh-buddy" data-stap="buddy"><div><label for="vh-buddy">Zet de einddata van je nieuwe contracten in Mijn Buddy</label><p>Dan krijg je op tijd een seintje om te vergelijken. <a href="/mijn-buddy/">Naar Mijn Buddy</a>.</p></div></div>
</section>
</div>
${partnerBlok('energie', 'verhuizen')}
${partnerBlok('internet', 'verhuizen')}
${partnerBlok('verhuizen', 'verhuizen')}
<h2>Toeslagen en verhuizen</h2>
<ul>
<li><strong>Je adres</strong> hoef je niet aan Dienst Toeslagen door te geven: dat krijgen ze van de gemeente.</li>
<li><strong>Je nieuwe huur, medebewoners of een nieuwe toeslagpartner</strong> geef je wel zelf door, binnen 4 weken, in Mijn toeslagen of de app Toeslagen. Doe je dat niet, dan krijg je te veel of te weinig toeslag, en moet je later misschien terugbetalen.</li>
<li><strong>Zorgtoeslag en kindgebonden budget</strong> veranderen niet door de verhuizing zelf, wel als je gaat samenwonen of je inkomen verandert.</li>
</ul>
<p class="bron">Bronnen: <a href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/wijzigingen_doorgeven" rel="noopener">Belastingdienst, wijzigingen doorgeven voor uw toeslag</a>; <a href="https://www.rijksoverheid.nl/themas/overheid-en-democratie/privacy-en-persoonsgegevens/basisregistratie-personen-brp/vraag-en-antwoord/privacy-en-persoonsgegevens/waarvoor-gebruiken-organisaties-mijn-brp-gegevens" rel="noopener">Rijksoverheid, waarvoor organisaties je BRP-gegevens gebruiken</a>; <a href="https://wetten.overheid.nl/BWBR0033715/" rel="noopener">Wet basisregistratie personen, artikel 2.39</a>. Gecontroleerd op 23 december 2026.</p>
${buddyTip('je verhuisdatum en de einddata van je nieuwe contracten')}
${eerlijk}`,
    faq: [
      ['Moet ik mijn verhuizing doorgeven aan Dienst Toeslagen?', 'Je adres niet: dat krijgen ze van de gemeente. Je nieuwe huur, medebewoners of een nieuwe toeslagpartner geef je wel zelf door, binnen 4 weken, in Mijn toeslagen.'],
      ['Wanneer moet ik mijn verhuizing doorgeven aan de gemeente?', 'Vanaf 4 weken voor de verhuizing, en uiterlijk 5 dagen erna. Je geeft het door aan je nieuwe gemeente, meestal online met DigiD.'],
      ['Verandert mijn zorgtoeslag als ik verhuis?', 'Niet door de verhuizing zelf. Wel als je gaat samenwonen met een toeslagpartner of als je inkomen verandert.'],
      ['Kan ik huurtoeslag krijgen in mijn nieuwe woning?', 'Dat hangt af van je huur, je inkomen, je vermogen en wie er bij je woont. Reken het uit met de rekenhulp voor huurtoeslag. Je kunt huurtoeslag over dit jaar nog aanvragen tot 1 september volgend jaar.'],
    ],
  },
  {
    slug: '/abonnementen-overzicht/',
    kort: 'Abonnementen',
    title: 'Abonnementen op een rij: totaal per maand en opzegdata',
    description: 'Zet al je abonnementen op een rij en zie wat ze samen per maand en per jaar kosten, en wanneer je uiterlijk moet opzeggen. Met herinneringen. Gratis en zonder account.',
    h1: 'Al je abonnementen op een rij',
    intro: 'Streaming, sportschool, krant, telefoon, apps: kleine bedragen tellen op. Zet ze hier op een rij en zie wat ze samen kosten, en wanneer je uiterlijk moet opzeggen. Je lijst blijft op je eigen apparaat.',
    script: ['abonnementen-app.js'],
    body: () => `
<section class="helder-blok" data-abonnementen aria-labelledby="ab-kop">
<h2 id="ab-kop">Voeg een abonnement toe</h2>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="ab-naam">Naam</label><input id="ab-naam" name="naam" autocomplete="off" required maxlength="60" placeholder="bijv. Streaming"></div>
<div class="mb-veld"><label for="ab-bedrag">Bedrag (€)</label><input id="ab-bedrag" name="bedrag" inputmode="decimal" autocomplete="off" required placeholder="bijv. 12,99"></div>
<div class="mb-veld"><label for="ab-per">Per</label><select id="ab-per" name="per"><option value="maand">maand</option><option value="jaar">jaar</option></select></div>
<div class="mb-veld"><label for="ab-tot">Vast tot <small>(optioneel)</small></label><input id="ab-tot" name="tot" type="date"><small>Einde van je eerste contractperiode, als die er is.</small></div>
<div class="mb-veld"><label for="ab-termijn">Opzegtermijn</label><select id="ab-termijn" name="termijn"><option value="0">geen</option><option value="1" selected>1 maand</option><option value="2">2 maanden</option><option value="3">3 maanden</option></select></div>
</div>
<p><button class="knop" type="submit">Toevoegen</button></p>
</form>
<div data-ab-melding aria-live="polite"></div>
<div data-ab-lijst></div>
</section>
<h2>Opzeggen: dit zijn de regels</h2>
<ul>
<li><strong>Tijdens de eerste periode</strong> zit je vast aan het contract. Kijk in je contract hoe lang die periode is en wat de opzegtermijn is.</li>
<li><strong>Na de eerste periode</strong> mag een abonnement alleen stilzwijgend doorlopen voor onbepaalde tijd. Je kunt het dan opzeggen met een opzegtermijn van <strong>hooguit 1 maand</strong>. Dat staat in het Burgerlijk Wetboek, <a href="https://wetten.overheid.nl/BWBR0005289/" rel="noopener">artikel 6:236 onder j</a>.</li>
<li>Zeg je per mail of online op? Bewaar de bevestiging.</li>
</ul>
<h2>Kijk eerst naar de grote bedragen</h2>
<p>De grootste vaste lasten zijn meestal je zorgverzekering, energie en internet met mobiel. Daar levert vergelijken vaak meer op dan een streamingdienst opzeggen.</p>
<ul>
<li><a href="/zorgverzekering-overstappen/">Zorgverzekering vergelijken</a></li>
<li><a href="/energie-besparen/">Energie vergelijken</a></li>
<li><a href="/internet-en-mobiel-besparen/">Internet en mobiel vergelijken</a></li>
</ul>
${partnerBlok('mobiel', 'abonnementen')}
${partnerBlok('internet', 'abonnementen')}
${buddyTip('de einddata van je grote contracten (energie, internet, mobiel)')}
${eerlijk}`,
    faq: [
      ['Hoe lang is de opzegtermijn van een abonnement?', 'Tijdens de eerste periode staat dat in je contract. Daarna mag het abonnement alleen doorlopen voor onbepaalde tijd, en mag de opzegtermijn hooguit 1 maand zijn (artikel 6:236 onder j, Burgerlijk Wetboek).'],
      ['Wordt mijn abonnementenlijst ergens opgeslagen?', 'Alleen op je eigen apparaat, in je browser. ToeslagBuddy ziet je lijst niet. Wis je je browsergegevens, dan is de lijst weg.'],
    ],
  },
  {
    slug: '/mijn-buddy/',
    kort: 'Mijn Buddy',
    title: 'Mijn Buddy: je deadlines voor toeslagen en vaste lasten',
    description: 'Al je geldmomenten op één rij: toeslag aanvragen, voorschot, aangifte, zorgverzekering en aflopende contracten. In je eigen agenda, gratis en zonder account.',
    h1: 'Mijn Buddy',
    intro: 'Al je geldmomenten op één rij, in je eigen agenda. Zonder account: alles blijft op dit apparaat.',
    script: ['mijn-buddy.js'],
    body: () => `
<div class="buddy-app" data-mijn-buddy>
<p class="subtiel" data-mb-laden>Mijn Buddy wordt geladen…</p>
</div>
<h2>Waarom Mijn Buddy?</h2>
<p>Bij toeslagen en vaste lasten draait veel om data: aanvragen kan tot 1 september van het jaar erna, je aangifte moet vóór 1 mei, overstappen van zorgverzekering kan tot en met 31 december, en elk contract heeft een einddatum. Wie zo’n datum mist, laat geld liggen of moet terugbetalen. Mijn Buddy zet ze voor je op een rij en in je agenda.</p>
<h2>Hoe werkt het?</h2>
<ol>
<li>Vertel in een paar klikken wat bij je past. Overslaan mag altijd.</li>
<li>Je ziet meteen je momenten voor de komende 12 maanden, met wat je moet doen.</li>
<li>Zet ze met één knop in je agenda: Google Agenda, Outlook of de agenda op je iPhone. Die herinnert je op tijd.</li>
</ol>`,
    faq: [
      ['Waar worden mijn gegevens bewaard?', 'Alleen in de browser op dit apparaat. Wij ontvangen niets. Maak je de browsergegevens leeg, dan is het weg. Met “Bewaar als bestand” kun je een kopie maken en die later terugzetten.'],
      ['Krijg ik een e-mail of melding van jullie?', 'Alleen als je dat wilt. Je kunt je aanmelden voor herinneringen per e-mail op de vaste momenten van het jaar. Je persoonlijke momenten, zoals het einde van je contracten, zet je in je eigen agenda; die herinnert je, ook als je ToeslagBuddy niet opent.'],
      ['Kan ik Mijn Buddy op een ander apparaat gebruiken?', 'Ja. Kies “Bewaar als bestand” en open dat bestand op het andere apparaat met “Zet bestand terug”.'],
    ],
  },
  {
    slug: '/herinneringen/',
    kort: 'Herinneringen per e-mail',
    title: 'Herinneringen per e-mail voor toeslagen en vaste lasten',
    description: 'Gratis een mail op de momenten die ertoe doen: nieuwe toeslagbedragen, de definitieve berekening en overstappen van zorgverzekering. Afmelden met één klik.',
    h1: 'Herinneringen per e-mail',
    intro: 'Een paar keer per jaar een korte mail op het moment dat het ertoe doet. Gratis, en afmelden kan in elke mail met één klik.',
    script: ['herinneringen-app.js'],
    body: () => `
<section class="helder-blok" aria-labelledby="hr-kop">
<h2 id="hr-kop">Meld je aan</h2>
<form class="bm-app" data-herinneringen novalidate>
<div data-hr-velden>
<div class="mb-veld"><label for="hr-email">Je e-mailadres</label><input id="hr-email" name="email" type="email" autocomplete="email" inputmode="email" required></div>
<fieldset class="mb-veld"><legend>Waarover wil je een herinnering?</legend>
${Object.entries(LIJSTEN).map(([k, l]) => `<div class="hr-keuze"><input type="checkbox" id="hr-${k}" name="onderwerp" value="${k}"${k === 'vastelasten' ? '' : ' checked'}><label for="hr-${k}"><strong>${l.naam}</strong><span>${l.uitleg}</span></label></div>`).join('\n')}
</fieldset>
<div class="skip" aria-hidden="true"><label for="hr-website">Laat dit veld leeg</label><input id="hr-website" name="website" tabindex="-1" autocomplete="off"></div>
<p class="subtiel">Je krijgt eerst een mail om je aanmelding te bevestigen. Je adres staat alleen bij onze mailprovider Brevo (EU), niet bij ons. Zie de <a href="/privacy/">privacyverklaring</a>.</p>
<p><button class="knop" type="submit">Aanmelden</button></p>
</div>
<div data-hr-status aria-live="polite"></div>
</form>
</section>
<h2>Wanneer krijg je een mail?</h2>
<ul>
${jaaroverzicht().map((m) => `<li><strong>${m.wanneer}</strong> (${LIJSTEN[m.lijst].naam.toLowerCase()}): ${m.kort}</li>`).join('\n')}
</ul>
<p>Dat zijn alle mails: geen reclame tussendoor. Liever geen mail? Zet de momenten dan in je eigen agenda met <a href="/mijn-buddy/">Mijn Buddy</a>.</p>`,
    faq: [
      ['Wat kost het?', 'Niets. ToeslagBuddy verdient geld met partnerlinks op de site, niet met je e-mailadres. Je adres verkopen of delen we nooit.'],
      ['Hoe meld ik me af?', 'Onderaan elke mail staat een link om je af te melden. Eén klik is genoeg; daarna krijg je niets meer.'],
      ['Ik heb geen bevestigingsmail gekregen', 'Kijk ook bij spam of ongewenst. Staat hij daar niet, meld je dan over een uur opnieuw aan. Zonder bevestiging sturen we je niets.'],
    ],
  },
  {
    slug: '/herinneringen/bevestigd/',
    kort: 'Aanmelding bevestigd',
    title: 'Je aanmelding is bevestigd',
    description: 'Je aanmelding voor herinneringen per e-mail van ToeslagBuddy is bevestigd.',
    h1: 'Gelukt: je aanmelding is bevestigd',
    intro: 'Je krijgt vanaf nu op de vaste momenten een korte herinnering. Afmelden kan in elke mail met één klik.',
    noindex: true,
    body: () => `
<h2>Alvast iets doen?</h2>
<ul>
<li><a href="/#check">Doe de toeslagencheck</a>: zie in een paar minuten waar je recht op hebt.</li>
<li><a href="/mijn-buddy/">Mijn Buddy</a>: zet ook je persoonlijke momenten, zoals het einde van je contracten, in je agenda.</li>
<li><a href="/brief-uitleggen/">Brief gekregen?</a> Plak hem in BriefBuddy en zie wat je moet doen.</li>
</ul>`,
  },
  {
    slug: '/documentenkluis/',
    kort: 'Documentenkluis',
    title: 'Documentenkluis: je papieren versleuteld op je telefoon',
    description: 'Bewaar je definitieve berekeningen, jaaropgaven, huurcontract en zorgpolis versleuteld op je eigen apparaat. Gratis, zonder account, niets naar een server. Met bewaartermijnen.',
    h1: 'Documentenkluis',
    intro: 'Je belangrijke papieren op één plek: versleuteld op je eigen telefoon of computer, beveiligd met je eigen wachtwoord. Wij kunnen er niet bij, en er gaat niets naar een server.',
    script: ['kluis-app.js', 'interesse.js'],
    body: () => `
<section class="helder-blok kluis" data-kluis aria-label="Je kluis">
<div data-kl-scherm><p class="subtiel">De kluis wordt geladen…</p></div>
<div data-kl-status aria-live="polite"></div>
</section>
<h2>Wat bewaar je erin?</h2>
<ul>
<li>De <strong>definitieve berekening</strong> van je toeslagen, en brieven van Dienst Toeslagen</li>
<li>Je <strong>jaaropgaven</strong> en de <strong>aangifte</strong> inkomstenbelasting</li>
<li>Je <strong>huurcontract</strong> en brieven over huurverhoging</li>
<li>Je <strong>zorgpolis</strong> en de jaaropgave van je zorgverzekeraar</li>
<li>Contracten voor energie, internet en mobiel</li>
</ul>
<h2>Hoe lang bewaar je papieren over toeslagen en belasting?</h2>
<p>Ons advies: <strong>minstens 5 jaar na het jaar waar ze over gaan.</strong> Daarom:</p>
<ul>
<li>Je kunt Dienst Toeslagen tot <strong>5 jaar na het einde van het toeslagjaar</strong> vragen een beslissing te herzien (<a href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/belastingdienst/prive/toeslagen/hoe_werken_toeslagen/niet_met_ons_eens_toeslagen/verzoek-om-een-beslissing-over-een-toeslag-te-herzien" rel="noopener">Belastingdienst</a>).</li>
<li>De Belastingdienst kan tot <strong>5 jaar na het einde van het belastingjaar</strong> een navorderingsaanslag opleggen, bij vermogen in het buitenland tot 12 jaar (<a href="https://www.belastingdienst.nl/wps/wcm/connect/bldcontentnl/standaard_functies/prive/contact/rechten_en_plichten_bij_de_belastingdienst/navorderingsaanslag" rel="noopener">Belastingdienst</a>).</li>
</ul>
<p>Vul je bij een document in over welk jaar het gaat, dan zet de kluis erbij tot wanneer je het bewaart.</p>
<h2>Hoe veilig is het?</h2>
<ul>
<li>Je documenten worden <strong>op je eigen apparaat versleuteld</strong> (AES-256), met een sleutel uit je wachtwoord. Je wachtwoord verlaat je apparaat nooit.</li>
<li>Er gaat <strong>niets naar een server</strong>: niet naar ons en niet naar een cloud.</li>
<li>De kluis <strong>vergrendelt vanzelf</strong> na 10 minuten zonder activiteit, en als je de pagina sluit.</li>
<li><strong>Let op:</strong> vergeet je je wachtwoord, of wis je de gegevens van je browser, dan zijn de documenten weg. Maak daarom af en toe een kopie (die is ook versleuteld).</li>
</ul>
${interesseBlok('kluis', 'Zou je betalen voor een kluis die op al je apparaten werkt?', 'Dan staan je documenten versleuteld op je telefoon én je computer, en ben je ze niet kwijt als je telefoon kapotgaat. Nu blijft alles op dit ene apparaat.')}`,
    faq: [
      ['Kan ToeslagBuddy mijn documenten zien?', 'Nee. Ze worden versleuteld op je eigen apparaat en gaan nergens naartoe. Zonder je wachtwoord kan niemand ze openen, ook wij niet.'],
      ['Ik ben mijn wachtwoord vergeten. Wat nu?', 'Dan kan niemand de documenten nog openen. Je kunt de kluis wissen en opnieuw beginnen. Bewaar je wachtwoord daarom ergens veilig, bijvoorbeeld in een wachtwoordmanager.'],
      ['Hoe zet ik mijn kluis op een ander apparaat?', 'Kies in de geopende kluis “Maak een kopie”. Open die kopie op je andere apparaat met “Zet een kopie terug” en gebruik hetzelfde wachtwoord.'],
      ['Hoe lang moet ik mijn toeslagpapieren bewaren?', 'Ons advies is minstens 5 jaar na het jaar waar ze over gaan. Je kunt Dienst Toeslagen tot 5 jaar na het einde van het toeslagjaar vragen een beslissing te herzien, en de Belastingdienst kan tot 5 jaar terug een navorderingsaanslag opleggen.'],
    ],
  },
  {
    slug: '/hulpverleners/',
    kort: 'Voor hulpverleners',
    afgeschermd: true,
    title: 'Hulpverleners: cliëntenlijst gratis controleren op toeslagen',
    description: 'Voor bewindvoerders, budgetcoaches en schuldhulp: controleer gratis een hele cliëntenlijst op gemiste toeslagen en te hoge voorschotten, in je eigen browser.',
    h1: 'Voor hulpverleners',
    intro: 'Voor bewindvoerders, budgetcoaches, schuldhulpverleners en maatschappelijk werkers. Controleer gratis een hele cliëntenlijst op gemiste toeslagen en terugbetalingen.',
    script: ['pro-app.js'],
    body: () => `
<h2>Waarom staat dit op ToeslagBuddy?</h2>
<p>Juist de mensen die toeslagen missen of moeten terugbetalen, hebben vaak een hulpverlener. Met deze gratis controle doe je stap 1 (<em>krijg wat je toekomt</em>) en stap 2 (<em>betaal niets terug</em>) voor al je cliënten tegelijk, in plaats van per persoon.</p>
<h2 id="check">Cliëntenlijst controleren</h2>
<ol class="kort">
<li>Download het sjabloon of gebruik een export uit je eigen systeem.</li>
<li>Kies het bestand of plak de lijst hieronder.</li>
<li>Je ziet per cliënt of er geld blijft liggen of een voorschot te hoog is, en je downloadt een actielijst.</li>
</ol>
${clientenCheck()}
<h2>Cliënt met een brief van Dienst Toeslagen?</h2>
<p>Met de <a href="/brief-van-toeslagen/">uitleg per brief</a> zie je samen met je cliënt wat een brief betekent, wat er moet gebeuren en vóór welke datum. Er zit ook een rekenhulp voor de betalingsregeling bij (maximaal 24 maanden, met rente). De datum zet je met één klik in de agenda. Moet er bezwaar komen, of een verzoek om herziening of een ingebrekestelling? Met de <a href="/brief-maken/">brievenmaker</a> staat de brief in 2 minuten klaar, met de termijn en wat je meestuurt.</p>
<h2>De snelcheck op de website van je organisatie</h2>
<p>Zet de toeslagen-snelcheck met één regel code op jullie eigen site: geen cookies, geen tracking, en de bedragen blijven vanzelf actueel. <a href="/widget/">Bekijk de widget en kopieer de code</a>, of kijk <a href="/voor-organisaties/">wat er is per soort organisatie</a>.</p>
<h2>Privacy</h2>
<ul>
<li>De controle draait helemaal in je eigen browser. De lijst gaat niet naar ToeslagBuddy of naar iemand anders.</li>
<li>Gebruik een cliëntnummer in plaats van een naam. Kolommen met namen of een burgerservicenummer (BSN) worden genegeerd.</li>
<li>Geen account, geen abonnement, geen kosten.</li>
</ul>
<h2>Handig voor je cliënt</h2>
<ul>
<li><strong>Spiekbriefje:</strong> na elke berekening in een <a href="/zorgtoeslag-berekenen/">rekenhulp</a> print je een overzicht voor je cliënt.</li>
<li><strong>Mijn Buddy:</strong> zet samen met je cliënt de deadlines in zijn of haar agenda, zoals het einde van de aanvraagtermijn en de belastingaangifte. <a href="/mijn-buddy/">Open Mijn Buddy</a>.</li>
<li><strong>Ouders en zorg:</strong> eigen bijdrage Wmo en verpleeghuis, aftrek zorgkosten. <a href="/familie/">Naar ouders en zorg</a>.</li>
</ul>
<h2 id="pilot">Doe mee met de pilot (gratis)</h2>
<p>We zoeken bewindvoerders, budgetcoaches en schuldhulpverleners die de controle vier weken in hun werk gebruiken en ons vertellen wat beter moet. Wat je krijgt:</p>
<ul>
<li>per e-mail de stappen om meteen te beginnen;</li>
<li>antwoord op je vragen over het inlezen van je export;</li>
<li>als eerste toegang tot nieuwe onderdelen, zoals een seintje als een cliënt opnieuw gecontroleerd moet worden.</li>
</ul>
<p>Stuur geen gegevens van cliënten mee.</p>
${formulier('pilot', 'Pilot hulpverleners', [['naam', 'Naam', 'text', true, 'name'], ['email', 'E-mail', 'email', true, 'email'], ['organisatie', 'Organisatie of praktijk', 'text', false, 'organization'], ['clienten', 'Ongeveer hoeveel cliënten heb je?', 'text', false], ['tijd', 'Welk deel van je werk rond toeslagen kost je nu de meeste tijd?', 'textarea', false], ['waarde', 'Wat zou zo’n controle je na de pilot per maand waard zijn? (alleen een peiling)', 'text', false]], 'Meld je aan voor de pilot', 'Je krijgt hoogstens drie e-mails over de pilot, elk met een afmeldlink.')}
<p>Mis je iets, of wil je de controle in je eigen werkwijze inpassen? Laat het weten via het <a href="/contact/">contactformulier</a>.</p>`,
    faq: [
      ['Kost dit iets?', `Nee. De controle is gratis, zonder account en zonder abonnement. Rekenregels ${JAAR}.`],
      ['Ben ik verwerker of verwerkingsverantwoordelijke als ik dit gebruik?', 'Jij blijft verantwoordelijk voor de gegevens van je cliënten. Omdat de controle in je eigen browser draait en wij niets ontvangen, zijn wij geen verwerker.'],
      ['Hoe nauwkeurig is de controle?', 'De controle gebruikt dezelfde rekenregels als de rekenhulpen op de site, met de officiële bedragen. Het is een indicatie: Dienst Toeslagen beslist.'],
    ],
  },
  {
    slug: '/widget/',
    sectie: 'pro',
    kort: 'Widget voor je website',
    title: 'Gratis toeslagen-snelcheck voor je eigen website (widget)',
    description: 'Zet de gratis toeslagen-snelcheck van ToeslagBuddy op de website van je organisatie. Eén regel code, geen cookies, geen tracking, niets opgeslagen.',
    h1: 'De toeslagen-snelcheck op je eigen website',
    intro: 'Werk je bij een wijkteam, bibliotheek, schuldhulp, studentenvereniging of ouderenbond? Zet de snelcheck op je eigen website. Bezoekers zien in een paar klikken op welke toeslagen ze misschien recht hebben.',
    frameZelf: true,
    body: () => `
<h2>Zo ziet het eruit</h2>
<iframe class="widget-voorbeeld" src="/widget/snelcheck/" title="Voorbeeld: toeslagen-snelcheck van ToeslagBuddy" width="100%" height="640" loading="lazy"></iframe>

<h2>Zo zet je hem op je website</h2>
<p>Kopieer deze code en plak hem op de plek waar de snelcheck moet komen. In de meeste websitebouwers heet dat een HTML-blok of embed.</p>
<pre class="code-blok"><code id="widget-code">&lt;iframe src="https://www.toeslagbuddy.nl/widget/snelcheck/" title="Toeslagen-snelcheck van ToeslagBuddy" width="100%" height="640" style="border:0;max-width:720px" loading="lazy"&gt;&lt;/iframe&gt;</code></pre>
<p><button type="button" class="knop" data-kopieer-van="widget-code">Kopieer de code</button></p>

<h2>Waarom het veilig is voor je bezoekers</h2>
<ul>
<li><strong>Gratis, zonder account.</strong> Je hoeft je nergens voor aan te melden.</li>
<li><strong>Geen cookies, geen tracking, geen advertenties</strong> in de widget. Wat bezoekers aanklikken, blijft op hun eigen apparaat.</li>
<li><strong>Officiële bedragen.</strong> De snelcheck rekent met de grenzen van Dienst Toeslagen; we controleren ze elke dag.</li>
<li><strong>Altijd actueel.</strong> Veranderen de regels, dan verandert de widget vanzelf mee. Je hoeft niets bij te werken.</li>
<li>Klikt iemand door, dan opent ToeslagBuddy in een nieuw tabblad, met de volledige check, uitleg en bronnen.</li>
</ul>
<p>Vragen, of liever een andere versie? Mail naar <a href="mailto:info@toeslagbuddy.nl">info@toeslagbuddy.nl</a>.</p>
<p>Kinderopvang? Dan is er een <a href="/voor-organisaties/kinderopvang/">rekenhulp met jullie eigen uurtarief</a>. Bekijk ook <a href="/voor-organisaties/">wat er is per soort organisatie</a>.</p>
<p>Wil je voor een hele cliëntenlijst tegelijk controleren of de toeslagen kloppen? Gebruik dan <a href="/hulpverleners/">ToeslagBuddy voor hulpverleners</a>.</p>`,
    faq: [
      ['Kost de widget iets?', 'Nee. De widget is gratis, ook voor organisaties.'],
      ['Verzamelt de widget gegevens van mijn bezoekers?', 'Nee. De widget gebruikt geen cookies, geen statistieken en geen advertenties. De antwoorden blijven op het apparaat van de bezoeker.'],
      ['Moet ik de widget bijwerken als de bedragen veranderen?', 'Nee. De widget haalt alles van ToeslagBuddy, dus nieuwe bedragen staan er vanzelf in.'],
    ],
  },
];
