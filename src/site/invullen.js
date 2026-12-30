// De cliënt vult zelf in voor zijn hulpverlener (/invullen/). Alleen te openen met een link uit het CRM.
// De antwoorden gaan versleuteld naar dat ene kantoor (src/calc/invullen.js, public/js/invullen-app.js).
const veld = (naam, label, { hulp = '', soort = 'decimal', extra = '' } = {}) => `<div class="mb-veld" data-veld="${naam}"><label for="iv-${naam}">${label}</label>${hulp ? `<small id="iv-${naam}-h">${hulp}</small>` : ''}
<input id="iv-${naam}" name="${naam}" type="text" inputmode="${soort}" autocomplete="off"${hulp ? ` aria-describedby="iv-${naam}-h"` : ''}${extra}></div>`;
const kies = (naam, vraag, opties, hulp = '') => `<fieldset class="bu-doel iv-keuze" data-veld="${naam}"><legend>${vraag}</legend>${hulp ? `<small>${hulp}</small>` : ''}<div class="bu-keuzes">
${opties.map(([w, t]) => `<label class="bh-keuze"><input type="radio" name="${naam}" value="${w}"><span>${t}</span></label>`).join('\n')}
</div></fieldset>`;
const JN = [['ja', 'Ja'], ['nee', 'Nee']];

export const invullenPagina = {
  slug: '/invullen/',
  sectie: 'pro',
  noindex: true,
  afgeschermd: true,
  zonderZij: true,
  zonderSub: true,
  zonderHulp: true,
  css: 'invullen',
  kort: 'Invullen voor je hulpverlener',
  title: 'Vul je gegevens in voor je hulpverlener',
  description: 'Je hulpverlener stuurde je deze link. Vul je gegevens in; ze gaan versleuteld en alleen naar je hulpverlener.',
  h1: 'Vul dit in voor je hulpverlener',
  intro: 'Dan kan je hulpverlener nakijken of je alle toeslagen krijgt. Het duurt ongeveer vijf minuten.',
  script: ['invullen-app.js'],
  body: () => `
<section class="rekenkaart bm-app iv" data-invullen aria-label="Vragen van je hulpverlener">
<div data-iv-status role="status"><p>De link wordt gecontroleerd.</p></div>
<noscript><p>Zet JavaScript aan om dit in te vullen. Of bel je hulpverlener.</p></noscript>
<form novalidate hidden>
<p class="iv-wie">Deze antwoorden gaan naar <strong data-iv-kantoor></strong>. Niemand anders kan ze lezen, ook ToeslagBuddy niet.</p>
<p>Weet je iets niet? Laat het leeg. Je burgerservicenummer (BSN) en je wachtwoorden hebben we niet nodig.</p>
<h2>Over jou</h2>
${veld('leeftijd', 'Hoe oud ben je?', { soort: 'numeric' })}
${kies('partner', 'Heb je een partner met wie je samenwoont of getrouwd bent?', JN)}
${kies('heeft_kinderen', 'Wonen er kinderen onder de 18 bij je?', JN)}
<div data-als="heeft_kinderen=ja" hidden>${veld('kinderen', 'Hoe oud zijn je kinderen?', { hulp: 'Bijvoorbeeld: 6, 9', soort: 'text' })}</div>
${veld('anderen', 'Hoeveel andere volwassenen wonen er in huis?', { hulp: 'Tel jezelf en je partner niet mee. Niemand? Vul 0 in.', soort: 'numeric' })}
<div data-als="anderen>0" hidden>${veld('inkomen_anderen', 'Wat verdienen zij samen per jaar, bruto?', { hulp: 'Weet je het niet? Laat het leeg.' })}</div>
<h2>Je huis</h2>
${kies('wonen', 'Hoe woon je?', [['huur', 'Ik huur een woning'], ['koop', 'Ik heb een koopwoning'], ['anders', 'Kamer, bij familie of anders']])}
<div data-als="wonen=huur" hidden>${veld('kale_huur', 'Wat is je huur per maand, zonder servicekosten?', { hulp: 'Dit heet kale huur. Het staat in je huurcontract of op de brief over de huurverhoging.' })}</div>
${veld('gemeente', 'In welke gemeente woon je?', { soort: 'text' })}
<h2>Je geld</h2>
${veld('inkomen', 'Hoeveel inkomen heb je per jaar, bruto?', { hulp: 'Het bedrag op je jaaropgave. Heb je een partner? Tel jullie inkomen bij elkaar op.' })}
${veld('netto_maand', 'Weet je dat niet? Wat komt er dan per maand binnen?', { hulp: 'Je loon of uitkering op je bankrekening. Tel toeslagen niet mee.' })}
${veld('vermogen', 'Hoeveel spaargeld heb je op 1 januari?', { hulp: 'Tel ook het spaargeld van je partner mee. Heb je niets? Vul 0 in.' })}
${kies('langdurig', 'Heb je al 3 jaar of langer weinig inkomen?', JN)}
<h2>Je toeslagen</h2>
${kies('toeslagen', 'Krijg je nu een toeslag?', [...JN, ['weetniet', 'Weet ik niet']])}
<div data-als="toeslagen=ja" hidden>
<p>Vul in wat je per maand krijgt. Krijg je er een niet? Vul 0 in.</p>
${veld('zorgtoeslag', 'Zorgtoeslag')}
${veld('huurtoeslag', 'Huurtoeslag')}
${veld('kgb', 'Kindgebonden budget')}
</div>
<div class="mb-veld" data-veld="opmerking"><label for="iv-opmerking">Wil je nog iets zeggen? (mag leeg)</label><textarea id="iv-opmerking" name="opmerking" rows="3" maxlength="1000"></textarea></div>
<div data-iv-fout></div>
<p><button type="submit" class="knop">Verstuur naar mijn hulpverlener</button></p>
<p class="subtiel">Je antwoorden worden op dit apparaat versleuteld en daarna verstuurd. Alleen je hulpverlener heeft de sleutel. <a href="/privacy/">Lees meer over privacy</a>.</p>
</form>
</section>
<h2>Is deze link te vertrouwen?</h2>
<p>Kreeg je de link van je bewindvoerder, budgetcoach of een andere hulpverlener? Dan is het goed. Verwachtte je hem niet? Bel dan eerst je hulpverlener, en vul niets in. We vragen nooit om je BSN, je DigiD of je bankpas.</p>`,
};
