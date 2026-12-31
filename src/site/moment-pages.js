// Drie momenten waarop mensen iets over hun toeslag opzoeken:
//   /uitbetaaldatum-toeslagen/  wanneer komt het geld? (data van Dienst Toeslagen,
//                               elke 6 uur bijgewerkt: data/betaaldata.json)
//   /samenwonen-toeslagen/      samen of apart: wat scheelt het? (src/calc/samen.js)
//   /uit-elkaar-toeslagen/      dezelfde rekenhulp, andersom, met stappenplan
// De Engelse versie van de uitbetaaldata staat in pages-en.js.
import { readFileSync } from 'node:fs';
import { tabel } from './tabellen.js';
import { euro } from '../calc/toeslagen.js';
import { samenOfApart, SITUATIES } from '../calc/samen.js';

import { beeldBlok } from './beelden.js';
export const BETAALDATA = JSON.parse(readFileSync(new URL('../../data/betaaldata.json', import.meta.url), 'utf8'));
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content';
const maandNaam = (ym, taal = 'nl') => new Date(`${ym}-15T12:00:00Z`).toLocaleDateString(taal === 'en' ? 'en-GB' : 'nl-NL', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const dagNaam = (iso, taal = 'nl') => new Date(`${iso}T12:00:00Z`).toLocaleDateString(taal === 'en' ? 'en-GB' : 'nl-NL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const jaarVan = (nu = new Date()) => BETAALDATA.data.filter((x) => x.datum >= nu.toISOString().slice(0, 10)).at(0)?.datum.slice(0, 4) || String(nu.getFullYear());
const eerstvolgende = (nu = new Date()) => { const x = BETAALDATA.data.find((d) => d.datum >= nu.toISOString().slice(0, 10)); return x ? `De eerstvolgende betaaldag is ${dagNaam(x.datum)}, voor ${maandNaam(x.voor)}.` : ''; };

/** Overzicht met de eerstvolgende betaling bovenaan; het script markeert de juiste rij op de dag zelf. */
export function betaaldataBlok({ taal = 'nl', nu = new Date() } = {}) {
  const vandaag = nu.toISOString().slice(0, 10);
  const komend = BETAALDATA.data.filter((x) => x.datum >= vandaag);
  const eerste = komend[0];
  const T = taal === 'en'
    ? { kop: 'Next payment', voor: (m) => `for ${m}`, dag: 'Payment day', maand: 'For the month', cap: 'Payment dates of the Dutch allowances', geen: 'The new dates have not been published yet.' }
    : { kop: 'Volgende betaling', voor: (m) => `voor ${m}`, dag: 'Betaaldag', maand: 'Voor de maand', cap: 'Betaaldata van de toeslagen', geen: 'De nieuwe data zijn nog niet bekend.' };
  if (!eerste) return `<p>${T.geen}</p>`;
  return `<section class="helder-blok" data-betaaldata>
<p class="bd-kop">${T.kop}</p>
<p class="bd-datum" data-bd-datum>${dagNaam(eerste.datum, taal)}</p>
<p data-bd-voor>${T.voor(maandNaam(eerste.voor, taal))}</p>
</section>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="${T.cap}"><table><caption>${T.cap}</caption><thead><tr><th scope="col">${T.dag}</th><th scope="col">${T.maand}</th></tr></thead><tbody>
${komend.map((x) => `<tr data-datum="${x.datum}"><td>${dagNaam(x.datum, taal)}</td><td>${maandNaam(x.voor, taal)}</td></tr>`).join('\n')}
</tbody></table></div>`;
}

/** De agenda waarop je je kunt abonneren (dist/agenda/toeslagen.ics, zie build.js). */
export function agendaMomenten() {
  return BETAALDATA.data.map((x) => ({ id: `betaling-${x.voor}`, datum: x.datum, titel: `Toeslag op je rekening (voor ${maandNaam(x.voor)})`, tekst: 'Dienst Toeslagen betaalt vandaag, uiterlijk om 24.00 uur. Is je inkomen, huur of gezin veranderd? Controleer dan of je bedrag nog klopt.', url: '/?ref=agenda#check' }));
}

const veld = (id, naam, label, attrs = '', hint = '') => `<div class="mb-veld"><label for="${id}">${label}</label><input id="${id}" name="${naam}" ${attrs}${hint ? ` aria-describedby="${id}-h"` : ''}>${hint ? `<small id="${id}-h">${hint}</small>` : ''}</div>`;
const GELD = 'inputmode="decimal" autocomplete="off"';
function samenFormulier(modus) {
  const ander = modus === 'apart' ? 'je ex' : 'je partner', wie = modus === 'apart' ? 'straks' : 'nu';
  return `<section class="helder-blok" data-samen="${modus}" aria-labelledby="sa-kop">
<h2 id="sa-kop">${modus === 'apart' ? 'Reken uit wat jullie straks krijgen' : 'Reken uit wat het voor jullie scheelt'}</h2>
<p>Alles wat je invult, blijft op je apparaat.</p>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld breed"><label for="sa-situatie">Wat klopt er voor jullie?</label><select id="sa-situatie" name="situatie">${SITUATIES.map(([w, t]) => `<option value="${w}">${modus === 'apart' ? t.replace(' (straks)', '') : t}</option>`).join('')}</select></div>
${veld('sa-datum', 'datum', modus === 'apart' ? 'Vanaf wanneer wonen jullie apart? (mag leeg)' : 'Vanaf wanneer? (mag leeg)', 'type="date"', modus === 'apart' ? 'Ben je getrouwd? Neem de laatste datum: de verhuizing of je verzoek aan de rechtbank.' : 'Neem de laatste datum: samenwonen, trouwen of je contract tekenen.')}
${veld('sa-ia', 'inkomenA', 'Jouw bruto jaarinkomen', `${GELD} required placeholder="bijv. 24000"`, 'Geen inkomen? Vul 0 in.')}
${veld('sa-ib', 'inkomenB', `Bruto jaarinkomen van ${ander}`, `${GELD} required placeholder="bijv. 28000"`)}
${veld('sa-ha', 'huurA', `Jouw kale huur ${wie} per maand`, `${GELD} placeholder="bijv. 650"`, 'Leeg laten bij een koopwoning of een kamer.')}
${veld('sa-hb', 'huurB', `Kale huur van ${ander} ${wie} per maand`, `${GELD} placeholder="bijv. 700"`, 'Leeg laten als dat niet geldt.')}
${veld('sa-hs', 'huurSamen', modus === 'apart' ? 'De kale huur waar jullie nu samen wonen' : 'De kale huur waar jullie straks samen wonen', `${GELD} placeholder="bijv. 700"`, 'Leeg laten bij een koopwoning.')}
${veld('sa-ka', 'kinderenA', 'Leeftijd van je kinderen onder de 18', 'autocomplete="off" placeholder="bijv. 4 en 9"', modus === 'apart' ? 'Kinderen die straks bij jou op het adres staan.' : 'Kinderen die bij jou wonen. Leeg laten als je die niet hebt.')}
${veld('sa-kb', 'kinderenB', `Leeftijd van de kinderen die bij ${ander} wonen`, 'autocomplete="off" placeholder="bijv. 12"', 'Leeg laten als dat niet geldt.')}
</div>
<p><button class="knop" type="submit">Reken uit</button></p>
</form>
<div data-samen-uit aria-live="polite"></div>
</section>`;
}
const bron = (lijst) => `<p class="bron">Bronnen: ${lijst.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(' · ')} (gecontroleerd op 25 december 2026).</p>`;

// Voorbeelden, uitgerekend met dezelfde rekenmotor
const twee = (partners) => samenOfApart({ a: { inkomen: 24000, huur: 650 }, b: { inkomen: 28000, huur: 700 }, huurSamen: 700, partners });
const ouder = () => samenOfApart({ a: { inkomen: 26000, huur: 700, kinderen: [6] }, b: { inkomen: 38000, huur: 750 }, huurSamen: 700, partners: true });

// De storing bij de BNG Bank (vanaf 28 december 2026). Na 15 januari verdwijnt dit deel vanzelf; het algemene advies blijft staan.
const storing = () => new Date() < new Date('2027-01-16T00:00:00+01:00');

export const momentPaginas = [
  {
    slug: '/uitbetaaldatum-toeslagen/',
    kort: 'Uitbetaaldata',
    title: `Betaaldata toeslagen ${jaarVan()}: wanneer krijg je je geld?`,
    description: 'Alle betaaldagen van zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag. Zet ze in je agenda, en zie wat je doet als je geld er niet is.',
    h1: `Wanneer wordt je toeslag uitbetaald in ${jaarVan()}?`,
    intro: 'Dienst Toeslagen betaalt rond de 20e van de maand, voor de maand erna. Valt de 20e in het weekend, dan komt het geld een of twee dagen later.',
    script: ['betaaldata-app.js'],
    body: () => `
${betaaldataBlok()}
<p>De data gelden voor alle vier de toeslagen. Je geld staat er uiterlijk om 24.00 uur op. Hoe laat precies, hangt af van je bank. Krijg je meer dan één toeslag? Dan komen ze soms niet tegelijk binnen.</p>
${beeldBlok('betaaldagen')}
<h2 id="agenda">Zet de betaaldagen in je agenda</h2>
<p>Je telefoon laat dan elke maand zien wanneer het geld komt. Nieuwe data komen er vanzelf bij. We vragen geen account en geen e-mailadres.</p>
<p><a class="knop" href="webcal://www.toeslagbuddy.nl/agenda/toeslagen.ics" data-agenda="abonneren">Abonneer op de agenda</a> <a class="knop-licht" href="/agenda/toeslagen.ics" download data-agenda="bestand">Download als bestand</a></p>
<h2 id="geen-geld">Geen toeslag gekregen, of minder dan je dacht?</h2>
<ol>
<li><strong>Controleer de datum</strong> hierboven, en wacht tot het einde van die dag.</li>
<li><strong>Kijk in Mijn toeslagen</strong> bij ‘Uitbetaald’. Staat er een nul, dan is er iets veranderd. Bij ‘Meldingen’ zie je vaak wat.</li>
<li><strong>Is er iets doorgegeven?</strong> Na een wijziging rekent Dienst Toeslagen je hele jaar opnieuw uit. Wat je al hebt gekregen, gaat ervan af. De rest wordt verdeeld over de maanden die nog komen. Daarom kan je bedrag opeens veel lager zijn.</li>
<li><strong>Klopt het nog steeds niet?</strong> Bel gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>.</li>
</ol>
<p><a class="knop-licht" href="/#check">Reken na hoeveel je hoort te krijgen</a> <a class="knop-licht" href="/brief-uitleggen/">Brief gekregen? Laat hem uitleggen</a></p>
<h2 id="gemeente-later">Geen bijstand of leefgeld gekregen van je gemeente?</h2>
${storing() ? `<p class="let-op" data-tot="2027-01-15"><strong>Storing bij de BNG Bank.</strong> Sommige gemeenten kunnen sinds 28 december niet op tijd betalen. Dat melden bijvoorbeeld <a href="https://sudwestfryslan.nl/publicatie/mogelijke-vertraging-betaling-uitkeringen-door-storing-bng-bank/" rel="noopener">Súdwest-Fryslân</a>, <a href="https://www.bergenopzoom.nl/betalingen-gemeente-vertraagd-door-storing-bij-bng-bank" rel="noopener">Bergen op Zoom</a> en <a href="https://www.weststellingwerf.nl/storing-bij-bng-bank-betalingen-mogelijk-later" rel="noopener">Weststellingwerf</a>. Dit kan elke dag veranderen: op de website van je eigen gemeente staat hoe het nu is.</p>` : ''}
<ol>
<li><strong>Kijk op de website van je gemeente</strong> of bel. Vraag wanneer je geld komt.</li>
<li><strong>Heb je geen geld voor eten of medicijnen?</strong> Bel je gemeente meteen en zeg dat het dringend is. Vraag wat ze vandaag voor je kunnen doen. Lukt dat niet, bel dan gratis Geldfit: <a href="tel:08008115">0800 8115</a>.</li>
<li><strong>Kun je een rekening niet op tijd betalen?</strong> Bel het bedrijf vóór de uiterste datum. Leg uit dat je geld later komt en vraag om uitstel. <a href="/brief-maken/">BriefBuddy zet een brief voor je klaar</a>.</li>
<li><strong>Krijg je een sms of mail met een link over je betaling?</strong> Klik er niet op. Typ zelf het adres van je gemeente in.</li>
</ol>
<p>Heb je een bewindvoerder of budgetbeheerder? Bel die eerst: hij of zij betaalt je leefgeld. Zorgtoeslag, huurtoeslag en kindgebonden budget krijg je van Dienst Toeslagen, op de dagen hierboven.</p>
<h2 id="ander-bedrag">Waarom is je toeslag van januari anders?</h2>
<p>Je krijgt de toeslag van januari al in december. Het bedrag is bijna altijd anders dan de maand ervoor. Dat komt door twee dingen:</p>
<ul>
<li><strong>Nieuwe bedragen.</strong> In 2027 krijgen de meeste mensen iets meer zorgtoeslag en kindgebonden budget. De huurtoeslag blijft voor de meeste mensen ongeveer gelijk. <a href="/toeslagen-2027/">Bekijk alle veranderingen</a>.</li>
<li><strong>Een geschat inkomen.</strong> Dienst Toeslagen weet nog niet wat je in 2027 verdient. Ze nemen het inkomen dat je over 2026 doorgaf, of anders gegevens uit 2025. Daar tellen ze iets bij op, omdat lonen en uitkeringen meestal stijgen.</li>
</ul>
<p>Controleer de schatting, dan hoef je later niets terug te betalen:</p>
<ol>
<li>Kijk in Mijn toeslagen bij ‘Meldingen’ met welk inkomen ze rekenen.</li>
<li>Vergelijk dat met je loonstrook of uitkering van januari. <a href="/toetsingsinkomen/">Reken je jaarinkomen uit</a>.</li>
<li>Klopt het niet? Geef een betere schatting door, liever iets te hoog dan te laag. Binnen 5 weken krijg je een nieuwe berekening.</li>
</ol>
<h2>En kinderbijslag?</h2>
<p>Kinderbijslag komt van de SVB, niet van Dienst Toeslagen. Je krijgt het na afloop van elk kwartaal: begin januari, april, juli en oktober. De precieze dag staat op <a href="https://www.svb.nl/nl/kinderbijslag" rel="noopener">svb.nl</a>. <a href="/kinderbijslag-berekenen/">Bereken je kinderbijslag</a>.</p>
<h2>Nog geen toeslag?</h2>
<p>Je kunt zorgtoeslag, huurtoeslag en kindgebonden budget tot en met 31 december van het jaar erna aanvragen. <a href="/toeslagen-aanvragen/#terug">Bekijk de uiterste data</a>.</p>
${bron([['Dienst Toeslagen, betaaldatums', BETAALDATA.bron], ['Dienst Toeslagen, te weinig of geen toeslag', `${BD}/waarom-heb-ik-te-weinig-of-geen-toeslag-deze-maand`], ['Dienst Toeslagen, met welk inkomen berekenen we je toeslag', `${BD}/hoe-wordt-inkomen-toeslagen-nieuwe-jaar-geschat`], ['Dienst Toeslagen, wat verandert er in 2027', 'https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen-2027/topics/veranderingen-toeslagen-2027']])}`,
    faq: [
      ['Wanneer wordt zorgtoeslag uitbetaald?', `Rond de 20e van elke maand, voor de maand erna. ${BETAALDATA.data.slice(0, 3).map((x) => `${dagNaam(x.datum)} voor ${maandNaam(x.voor)}`).join(', ')}.`.replace(/, ([^,]*)$/, ' en $1')],
      ['Wanneer wordt de toeslag van januari betaald?', `In december. Je krijgt toeslag altijd vooraf: rond de 20e van de maand, voor de maand erna. ${eerstvolgende()}`],
      ['Waarom is mijn toeslag van januari anders dan die van december?', 'Op 1 januari gelden er nieuwe bedragen. En Dienst Toeslagen rekent met een schatting van je inkomen voor het nieuwe jaar. Controleer die schatting in Mijn toeslagen, bij Meldingen. Klopt hij niet, geef dan zelf een betere door. Je krijgt binnen 5 weken een nieuwe berekening.'],
      ['Mijn uitkering, bijstand of leefgeld is niet gestort. Wat nu?', `${storing() ? 'Door een storing bij de BNG Bank betalen sommige gemeenten nu later. ' : ''}Kijk op de website van je gemeente of bel wanneer je geld komt. Heb je geen geld voor eten of medicijnen? Zeg dan dat het dringend is. Kun je een rekening niet op tijd betalen, vraag dan meteen om uitstel.`],
      ['Hoe laat staat mijn toeslag op mijn rekening?', 'Uiterlijk om 24.00 uur op de betaaldag. Het precieze tijdstip hangt af van je bank.'],
      ['Waarom heb ik deze maand minder toeslag gekregen?', 'Meestal omdat er iets is veranderd, zoals je inkomen of wie er bij je woont. Dienst Toeslagen rekent dan het hele jaar opnieuw uit en verdeelt wat er overblijft over de resterende maanden. In Mijn toeslagen zie je bij Meldingen wat er is veranderd.'],
      ['Worden huurtoeslag en zorgtoeslag op dezelfde dag betaald?', 'Ja, alle toeslagen hebben dezelfde betaaldag. Ze kunnen wel op verschillende momenten van die dag binnenkomen.'],
    ],
  },
  {
    slug: '/samenwonen-toeslagen/',
    kort: 'Samenwonen of trouwen',
    title: 'Samenwonen of trouwen: wat doet het met je toeslag?',
    description: 'Reken uit hoeveel toeslag jullie samen krijgen en hoeveel apart, met de regels van 2027. Met de datum waarop het ingaat en wat je moet doorgeven.',
    h1: 'Samenwonen of trouwen: wat gebeurt er met je toeslag?',
    intro: 'Samenwonen betekent niet altijd dat je toeslagpartners wordt. Reken hier uit wat het voor jullie scheelt, en vanaf wanneer.',
    script: ['samen-app.js'],
    body: () => {
      const p = twee(true), g = twee(false);
      return `
${samenFormulier('samen')}
<h2>Een voorbeeld: wel of geen toeslagpartners</h2>
<p>Iemand verdient € 24.000 en huurt voor € 650. De ander verdient € 28.000 en huurt voor € 700. Ze gaan samen in de woning van € 700 wonen.</p>
${tabel(['Toeslag per maand', 'Nu apart, bij elkaar', 'Samen, geen toeslagpartners', 'Samen, wel toeslagpartners'], [...p.rijen.map((r) => [r.naam, euro(r.apart), euro(g.rijen.find((x) => x.id === r.id)?.samen || 0), euro(r.samen)]), ['Totaal', euro(p.apart), euro(g.samen), euro(p.samen)]], `Voorbeeld met de bedragen van ${p.jaar}`)}
<p>Bij de huurtoeslag telt het inkomen van de ander altijd mee. Of jullie toeslagpartners zijn, maakt vooral uit voor de zorgtoeslag en het kindgebonden budget.</p>
<h2>Word je toeslagpartners?</h2>
<ul>
<li><strong>Ja, altijd:</strong> als je trouwt of een geregistreerd partnerschap aangaat, ook als je nog niet samenwoont.</li>
<li><strong>Ja, als je samenwoont én</strong> een samenlevingscontract bij de notaris hebt, samen een kind hebt, samen een koopwoning hebt, of als een van jullie partner is voor het pensioen van de ander.</li>
<li><strong>Nee:</strong> als je alleen samenwoont. Vanaf 1 januari 2027 ook niet als er een minderjarig kind van een van jullie op het adres staat.</li>
</ul>
<p>De precieze regels staan bij <a href="/toeslagpartner/">wie is je toeslagpartner</a>.</p>
<h2>Vanaf wanneer?</h2>
<p>Vanaf de 1e van de maand nadat alles is geregeld. Teken je op 1 mei een samenlevingscontract en ga je op 17 mei samenwonen? Dan ben je vanaf 1 juni toeslagpartners.</p>
<h2>Wat geef je door?</h2>
<ul>
<li><strong>Je adres:</strong> aan de gemeente. Dienst Toeslagen krijgt het dan vanzelf, net als een huwelijk of samenlevingscontract.</li>
<li><strong>Jullie inkomen en de nieuwe huur:</strong> die geef je zelf door in Mijn toeslagen.</li>
<li><strong>Trouw je in het buitenland?</strong> Geef dat dan zelf door aan je gemeente.</li>
</ul>
<p>Krijg je AOW of bijstand? Die kunnen ook veranderen als je gaat samenwonen. Vraag het vooraf na bij de SVB of je gemeente.</p>
${bron([['Dienst Toeslagen, trouwen of samenwonen', `${BD}/ik-ga-trouwen-of-samenwonen-wat-verandert-er-voor-mijn-toeslag`], ['Dienst Toeslagen, toeslagpartner', `${BD}/toeslagpartner`], ['Dienst Toeslagen, vanaf welk moment', `${BD}/vanaf-welk-moment-zijn-wij-toeslagpartners`]])}`;
    },
    faq: [
      ['Krijg ik minder toeslag als ik ga samenwonen?', 'Vaak wel. Voor de huurtoeslag telt het inkomen van je huisgenoot altijd mee. Voor zorgtoeslag en kindgebonden budget telt het alleen mee als jullie toeslagpartners worden. Reken het uit met de rekenhulp op deze pagina.'],
      ['Moet ik samenwonen doorgeven aan Dienst Toeslagen?', 'Je adres niet: dat krijgen ze van de gemeente. Jullie inkomen en de nieuwe huur geef je wel zelf door in Mijn toeslagen.'],
      ['Verlies ik mijn zorgtoeslag als ik trouw?', 'Dat hangt af van jullie inkomen samen. Je krijgt dan samen één bedrag. Is jullie inkomen samen te hoog, dan stopt de zorgtoeslag.'],
      ['Zijn we toeslagpartners als mijn vriend bij mij en mijn kind intrekt?', 'Vanaf 1 januari 2027 niet alleen daardoor. Wel als jullie trouwen, een samenlevingscontract hebben, samen een kind of koopwoning hebben, of als een van jullie partner is voor het pensioen van de ander.'],
    ],
  },
  {
    slug: '/uit-elkaar-toeslagen/',
    kort: 'Uit elkaar',
    title: 'Uit elkaar of scheiden: toeslagen regelen in 4 stappen',
    description: 'Ga je scheiden of uit elkaar? Zie wat je nu moet doorgeven, vanaf wanneer je ex niet meer meetelt en hoeveel toeslag je straks alleen krijgt.',
    h1: 'Uit elkaar: zo regel je je toeslagen',
    intro: 'Na een scheiding heb je vaak recht op meer toeslag. Maar pas als je ex niet meer meetelt. Dit moet je daarvoor doen.',
    script: ['samen-app.js'],
    body: () => {
      const o = ouder();
      const kgb = o.rijen.find((r) => r.id === 'kindgebondenBudget');
      return `
<h2 id="stappen-uit-elkaar">Dit regel je eerst</h2>
<ol>
<li><strong>Verhuizing doorgeven.</strong> Wie verhuist, geeft het nieuwe adres door aan de gemeente. Woonden jullie samen zonder te trouwen? Dan is dit genoeg: Dienst Toeslagen krijgt het vanzelf.</li>
<li><strong>Getrouwd of geregistreerd partner? Vraag de scheiding aan.</strong> Dat doet je advocaat bij de rechtbank. Tot die tijd blijft je ex meetellen, ook als jullie al apart wonen.</li>
<li><strong>Bel de BelastingTelefoon</strong> met de datum van je verzoek: <a href="tel:08000543">0800 0543</a> (gratis). Zo hoef je niet te wachten tot de scheiding rond is.</li>
<li><strong>Vraag toeslag aan voor jezelf</strong>, en geef je nieuwe inkomen, huur en de kinderen op je adres door.</li>
</ol>
<h2>Vanaf wanneer telt je ex niet meer mee?</h2>
${tabel(['Jullie situatie', 'Je ex telt niet meer mee vanaf'], [['Samenwonend', 'De 1e van de maand nadat jullie op een ander adres staan'], ['Getrouwd of geregistreerd partner', 'De 1e van de maand nadat jullie apart wonen én de scheiding is aangevraagd'], ['Huurtoeslag, in alle gevallen', 'De 1e van de maand nadat jullie op een ander adres staan']], 'Wanneer je ex niet meer meetelt voor je toeslag')}
${samenFormulier('apart')}
<h2>Een voorbeeld met een kind</h2>
<p>Een ouder verdient € 26.000 en blijft met een kind van 6 in de huurwoning van € 700. De ex verdient € 38.000 en huurt straks voor € 750. Samen kregen ze ${euro(o.samen)} toeslag per maand. Na de scheiding krijgt de ouder met het kind ongeveer <strong>${euro(o.ik)} per maand</strong>${kgb ? `, waarvan ${euro(kgb.ik)} kindgebonden budget` : ''}. Als alleenstaande ouder krijg je namelijk een extra bedrag.</p>
<h2>Kinderen: wie krijgt het kindgebonden budget?</h2>
<p>De ouder bij wie het kind woont en die de kinderbijslag krijgt. Woont je kind bij allebei, maak dan samen afspraken en geef ze door. Lees meer over <a href="/toeslagen-alleenstaande-ouder/">toeslagen als alleenstaande ouder</a>.</p>
<h2>Op wiens naam staat de toeslag?</h2>
<p>Staat de toeslag op jouw naam, dan moet jij te veel gekregen toeslag terugbetalen. Lukt dat niet, dan kan Dienst Toeslagen ook je ex vragen te betalen. Bij huurtoeslag geldt dat alleen voor de tijd dat jullie samenwoonden. Kun je het niet in één keer betalen? <a href="/toeslag-terugbetalen/">Bekijk wat je kunt doen</a>.</p>
<p>Kom je door de scheiding krap te zitten? Bel gratis Geldfit: <a href="tel:08008115">0800 8115</a>. Of bekijk <a href="/regelingen-gemeente/">wat je gemeente voor je kan doen</a>.</p>
${bron([['Dienst Toeslagen, wij gaan uit elkaar', `${BD}/wij-gaan-uit-elkaar`], ['Dienst Toeslagen, wie betaalt terug', `${BD}/wie-krijgt-toeslag-en-wie-betaalt-terug`], ['Dienst Toeslagen, toeslag na het uit elkaar gaan', `${BD}/scheiding-kan-ik-toeslag-krijgen`]])}`;
    },
    faq: [
      ['Wanneer krijg ik toeslag voor mezelf na een scheiding?', 'Vanaf de 1e van de maand nadat jullie apart wonen en, als je getrouwd was, de scheiding is aangevraagd bij de rechtbank. Huurtoeslag kan al zodra jullie op verschillende adressen staan.'],
      ['Moet ik wachten tot de scheiding rond is?', 'Nee. Het verzoek aan de rechtbank is genoeg. Bel daarna de BelastingTelefoon en houd de datum van je verzoek bij de hand.'],
      ['Wie krijgt het kindgebonden budget na een scheiding?', 'De ouder bij wie het kind woont en die de kinderbijslag krijgt.'],
      ['Kan Dienst Toeslagen ook bij mijn ex aankloppen?', 'De toeslag staat op naam van een van jullie, en die moet eerst terugbetalen. Lukt dat niet, dan kan Dienst Toeslagen ook de ander aansprakelijk stellen.'],
    ],
  },
];
