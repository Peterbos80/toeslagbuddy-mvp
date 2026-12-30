// De startpagina, van boven naar beneden (docs/ontwerp.md):
//  1. de keukentafel: een brede foto met de eerste drie vragen (de Snelcheck) erop, die doorgaan in de ToeslagenRadar, precies waar anders de brieven liggen
//     erboven de twee vragen waarmee mensen komen: waar heb ik recht op, en ik heb een brief gekregen
//  2. zo werkt het: vragen beantwoorden, je kansen zien, regelen
//  3. vijf herkenbare situaties met een foto (src/site/fotos.js)
//  4. waar we bij helpen: drie soorten hulp, met elk één knop en wat daar verder bij hoort
//  5. de volledige check, Helder, wat er nu speelt, en waarom we dit doen
// Elk onderdeel van de site heeft zo één vaste plek in het verhaal.
import { icoon, uitlegVideo } from './layout.js';
import { FOTOS, img } from './fotos.js';
import { radarBeeld } from './radar-pages.js';
import { betalingsregeling, plusDagen, BEZWAAR_DAGEN } from '../calc/terugbetalen.js';

const foto = (id) => FOTOS.find((f) => f.id === id);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/** De brede foto bovenaan. Op de telefoon een kleinere uitsnede, zodat de check snel in beeld is. */
export function tafelFoto(taal) {
  const f = FOTOS.find((x) => x.breed);
  if (!f) return '';
  const alt = taal === 'en' ? f.altEn : f.alt;
  return `<picture class="tafel"><source media="(max-width: 700px)" srcset="/foto/${f.bestand}-breed-klein.webp" width="720" height="352"><img src="/foto/${f.bestand}-breed.webp" width="1536" height="640" alt="${esc(alt)}" fetchpriority="high" decoding="async"></picture>`;
}

/** De twee vragen waarmee mensen komen, elk met de naam van de hulp. De eerste begint in de kaart eronder, de tweede gaat naar BriefBuddy. */
export const ingangen = () => `<nav class="ingangen" aria-label="Waar kunnen we je mee helpen?"><a class="nu" href="#sc-kop" aria-current="true">Waar heb ik recht op? <small>ToeslagenRadar</small></a><a href="/brief-uitleggen/">Een brief gekregen? <small>BriefBuddy</small></a></nav>`;

/** Zo werkt het: wat je invult, wat je ziet en wat je daarna doet, met een voorbeeld uit de site zelf. */
export function zoWerktHet(T) {
  const kans = (naam, k) => `<span class="zw-kans"><b>${T.namen[naam]}</b><i class="zw-${k}">${T.kans[k]}</i></span>`;
  const doen = (tekst) => `<span class="zw-doen">${icoon('vink', 'klein')}${tekst}</span>`;
  const stap = (kop, tekst, beeld) => `<li><div class="zw-beeld" aria-hidden="true">${beeld}</div><div><h3>${kop}</h3><p>${tekst}</p></div></li>`;
  return `<section class="zo-werkt" aria-labelledby="zw-kop">
<h2 id="zw-kop">Zo werkt het</h2>
<ol>
${stap('Beantwoord een paar vragen', 'Over je woning, inkomen en gezin. Je antwoorden blijven op je apparaat.', `<b>${T.huurt}</b><span class="zw-keuze"><span class="aan">Ja</span><span>Nee</span></span>`)}
${stap('Zie waar je kans op maakt', 'Met uitleg waarom, en wat je nog moet uitzoeken.', `${kans('zorgtoeslag', 'groot')}${kans('huurtoeslag', 'misschien')}${kans('kinderbijslag', 'groot')}`)}
${stap('Regel het met onze hulp', 'Aanvragen doe je zelf bij de overheid. Wij wijzen je de weg, ook als er een brief komt.', `${doen('Aanvraag')}${doen('Herinnering')}${doen('Briefuitleg')}`)}
</ol>
</section>`;
}

// Voorbeeld bij stap 2: links de brief, rechts wat je kunt doen. Datums en bedragen worden echt berekend.
function briefVoorbeeld(nu) {
  const briefdatum = plusDagen(nu.toISOString().slice(0, 10), -14);
  const lang = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const r = betalingsregeling(312);
  const jaar = Number(briefdatum.slice(0, 4)) - 1;
  return `<figure class="vs-voorbeeld">
<div class="vs-brief"><p class="vs-datum">Datum: ${lang(briefdatum)}</p><p><strong>Definitieve berekening zorgtoeslag ${jaar}</strong></p><p>U hebt te veel zorgtoeslag ontvangen. U moet <mark>€ ${r.bedrag}</mark> terugbetalen.</p></div>
<div class="vs-uitleg"><p class="vs-naam">${icoon('vink', 'klein')} In gewone taal</p>
<dl>
<div><dt>In één keer lukt niet?</dt><dd>In ${r.maanden} delen van € ${r.maandbedrag}, plus ongeveer € ${r.rente} rente in totaal.</dd></div>
<div><dt>Niet mee eens?</dt><dd>Bezwaar maken kan tot en met <strong>${lang(plusDagen(briefdatum, BEZWAAR_DAGEN))}</strong>.</dd></div>
</dl></div>
<figcaption>Een voorbeeld van wat BriefBuddy van een brief maakt</figcaption>
</figure>`;
}

/** Waar we bij helpen: krijgen, houden en minder uitgeven. Geen volgorde: je begint waar je wilt. */
export function stappenHome(nu = new Date()) {
  const tocht = foto('energie-tochtstrip');
  // Op de radar staan de soorten hulp met hun naam: zo zie je zonder getallen wat je kunt vinden
  const naam = (x, y, tekst, soort = '') => `<span class="rd-naam${soort}" style="--x:${x}%;--y:${y}%">${tekst}</span>`;
  const radar = `${radarBeeld}<div aria-hidden="true">${naam(57, 14, 'Zorgtoeslag')}${naam(5, 27, 'Geld van je gemeente')}${naam(60, 63, 'Energiehulp', ' lager')}${naam(9, 78, 'Subsidie voor je huis', ' lager')}</div>`;
  const stap = (kop, tekst, knop, links, beeld, soort) => `<li class="stap-deel">
<div class="stap-woord"><h3>${kop}</h3><p>${tekst}</p>
<p><a class="knop" href="${knop[0]}">${knop[1]}</a></p>
<ul class="stap-links">${links.map(([u, t]) => `<li><a href="${u}">${t}</a></li>`).join('')}</ul></div>
<div class="stap-beeld ${soort}">${beeld}</div>
</li>`;
  return `<section class="visie" id="stappen" aria-labelledby="visie-kop">
<h2 id="visie-kop">Hier helpen we je mee</h2>
<p class="visie-intro">Zo houd je op drie manieren meer over van je maand. Begin waar je wilt.</p>
<ol class="drie-stappen">
${stap('Krijg wat je toekomt', 'Toeslagen, hulp bij je energierekening, geld van je gemeente en subsidies. De ToeslagenRadar vraagt in zes korte stappen naar je situatie en laat alles op één scherm zien, met wat je moet doen.', ['/toeslagenradar/', 'Start de ToeslagenRadar'], [['#check', 'Reken je toeslagen precies uit'], ['/toeslagen-aanvragen/', 'Zo vraag je een toeslag aan'], ['/regelingen-gemeente/', 'Kijk wat je gemeente voor je heeft']], radar, 'is-radar')}
${stap('Betaal niets terug', 'Een brief gekregen, of verandert er iets in je leven? BriefBuddy zegt in gewone taal wat er staat, wat je moet doen en vóór wanneer.', ['/brief-uitleggen/', 'Laat je brief uitleggen'], [['/brief-maken/', 'Maak bezwaar of vraag een betalingsregeling'], ['/toeslag-terugbetalen/', 'Controleer of je voorschot nog klopt']], briefVoorbeeld(nu), 'is-brief')}
${stap('Verlaag je vaste lasten', 'Een toeslag is geld erbij. Wat je overhoudt, hangt ook af van wat er elke maand afgaat. Wij leggen uit wanneer je kunt overstappen en waar je op let.', ['/besparen/', 'Bekijk je vaste lasten'], [['/zorgverzekering-overstappen/', 'Zorgverzekering'], ['/energie-besparen/', 'Energie'], ['/internet-en-mobiel-besparen/', 'Internet en mobiel']], tocht ? img(tocht, '(max-width: 899px) 92vw, 560px', true) : '', 'is-foto')}
</ol>
<div class="stap-buddy"><span class="o-ico">${icoon('kalender', 'groot')}</span><div><strong>Vergeet geen datum.</strong> <span>Mijn Buddy zet alle deadlines in je eigen agenda, zonder account. Krijg je liever een mail? Dan sturen we een <a href="/herinneringen/">herinnering op de vaste momenten</a>.</span></div><a class="knop-licht" href="/mijn-buddy/">Open Mijn Buddy</a></div>
</section>`;
}

/** Help je iemand anders? Twee ingangen met een foto. */
export function voorAnderen() {
  const kaart = (id, url, titel, tekst) => {
    const f = foto(id);
    return `<a class="ander" href="${url}">${f ? `<span class="foto-beeld">${img(f, '(max-width: 700px) 92vw, 540px', true)}</span>` : ''}<strong>${titel}</strong><span>${tekst}</span></a>`;
  };
  return `<section class="anderen" aria-labelledby="anderen-kop">
<h2 id="anderen-kop">Help je iemand anders?</h2>
<div class="anderen-raster">
${kaart('familie-dochter-vader', '/familie/', 'Je ouders of je partner', 'Eigen bijdrage voor de Wmo en het verpleeghuis, aftrek van zorgkosten en een checklist na een overlijden.')}
${kaart('hulpverlener-gesprek', '/hulpverleners/', 'Je cliënten', 'Voor bewindvoerders en budgetcoaches: controleer je hele lijst in één keer op gemiste toeslagen en terugbetalingen.')}
</div>
</section>`;
}

/** Waarom we dit doen, met de uitlegvideo ernaast. */
export function missieHome() {
  return `<section class="missie" aria-labelledby="missie-kop">
<div><h2 id="missie-kop">Hulp die niemand kan vinden, helpt niemand</h2>
<p>In Nederland is veel hulp geregeld. Toch laten mensen geld liggen, of moeten ze het later terugbetalen. Dat komt niet doordat ze iets fout willen doen, maar doordat de regels ingewikkeld zijn en over tientallen websites verspreid staan. Wij brengen dat bij elkaar, in gewone taal, gratis en zonder dat je je gegevens hoeft af te geven.</p>
<p><a href="/over/">Lees wat we willen bereiken</a></p></div>
${uitlegVideo('toeslagen')}
</section>`;
}
