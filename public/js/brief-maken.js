// BriefBuddy, stap 2: kies van wie je brief is en wat je wilt, vertel wat er aan de hand
// is, en je brief staat klaar om te printen, kopiëren of downloaden. Alles blijft op dit
// apparaat; alleen als iemand kiest voor AI-hulp gaat het afgeschermde verhaal naar het
// AI-model (brief-ai-app.js).
import { CONFIG } from './config.js';
import { beoordeelBlok } from './beoordelen.js';
import { tel } from './hulp-gedeeld.js';
import { SOORTEN, REDENEN, TOESLAGEN, VOORSCHOT_BEZWAAR, BRONNEN, ADRES, termijn, maakBrief, redenVoorFormulier, agendaMoment } from './brieven.js';
import { ics, googleAgendaUrl, datumTekst } from './buddy.js';
import { DOELEN, ONTVANGERS, isOverheid, ontvanger, wensen, routeVoor, termijnVoor, teLaatVoor, maakAntwoord } from './briefbuddy.js';
import { zetAi } from './brief-ai-app.js';
import { tegenspraak } from './verhaal-check.js';

const app = document.querySelector('[data-brief-maken]');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nu = new Date();
const JAREN = [nu.getFullYear() + 1, nu.getFullYear(), nu.getFullYear() - 1, nu.getFullYear() - 2, nu.getFullYear() - 3, nu.getFullYear() - 4, nu.getFullYear() - 5];
const BEL = '<a href="tel:08000543">0800 0543</a>';

// Wat iemand kiest; teksten uit de velden lezen we pas bij het maken van de brief
const keuze = { van: '', wat: '', brief: '', waarop: 'bezwaar' };
// Uit je brief overgenomen (stap 1 van BriefBuddy); blijft in dit tabblad
const OVER = 'tb-brief';
let over = null;

const radio = (naam, waarde, label, uitleg = '') => `<label class="bh-keuze"><input type="radio" name="${naam}" value="${waarde}"${keuze[naam] === waarde ? ' checked' : ''}><span><strong>${esc(label)}</strong>${uitleg ? `<small>${esc(uitleg)}</small>` : ''}</span></label>`;
const stap = (nr, tekst) => `<legend><span class="mb-nr" aria-hidden="true">${nr}</span> ${tekst}</legend>`;
const veld = (id, label, attrs = '', hint = '') => `<div class="mb-veld"><label for="bm-${id}">${label}</label><input id="bm-${id}" name="${id}" ${attrs}>${hint ? `<small class="subtiel">${hint}</small>` : ''}</div>`;

function vraagWat() {
  const groepen = [...new Set(ONTVANGERS.map((o) => o.groep))];
  const vast = Boolean(app.dataset.van);
  return `<fieldset class="bh-keuzes">${stap(1, vast ? 'Wat wil je schrijven?' : 'Van wie is de brief, en wat wil je?')}
${vast ? '' : `<div class="mb-veld bm-van"><label for="bm-van">Van wie is de brief?</label><select id="bm-van" name="van">${keuze.van ? '' : '<option value="" selected>Kies…</option>'}${groepen.map((g) => `<optgroup label="${g}">${ONTVANGERS.filter((o) => o.groep === g).map((o) => `<option value="${o.id}"${o.id === keuze.van ? ' selected' : ''}>${esc(o.naam)}</option>`).join('')}</optgroup>`).join('')}</select></div>`}
<div class="bh-raster" role="radiogroup" aria-label="Wat wil je regelen?">
${(keuze.van ? wensen(keuze.van) : DOELEN.slice(1)).map(([w, t, u]) => radio('wat', w, t, u)).join('\n')}
</div>${!keuze.van && keuze.wat ? '<p class="let-op" data-kies-eerst>Kies hierboven eerst van wie de brief is. Dan staat je brief klaar.</p>' : ''}</fieldset>`;
}

function vraagBrief() {
  return `<fieldset class="bh-keuzes">${stap(2, 'Over welke brief gaat het?')}<div class="bh-raster">
${radio('brief', 'terugbetalen', 'Brief over terugbetalen', 'Er staat in dat je toeslag moet terugbetalen')}
${radio('brief', 'definitief', 'Definitieve berekening', 'De eindafrekening van een jaar')}
${radio('brief', 'voorschot', 'Voorschot', 'Wat je elke maand krijgt')}
${radio('brief', 'anders', 'Een andere beslissing', 'Bijvoorbeeld een boete of een afwijzing')}
</div></fieldset>
<div class="mb-velden">${veld('briefdatum', 'Datum op de brief', `type="date" max="${new Date().toISOString().slice(0, 10)}"`, 'Staat bovenaan de brief.')}</div>`;
}

function vraagTraag() {
  const opties = { bezwaar: 'Mijn bezwaar', aanvraag: 'Mijn aanvraag', wijziging: 'Een wijziging die ik doorgaf', herziening: 'Mijn verzoek om herziening' };
  return `<fieldset class="bh-keuzes">${stap(2, 'Waarop wacht je?')}<div class="bh-raster">${Object.entries(opties).map(([k, v]) => radio('waarop', k, v)).join('')}</div></fieldset>
<div class="mb-velden">${veld('briefdatum', keuze.waarop === 'bezwaar' ? 'Datum van de brief waartegen je bezwaar maakte' : 'Datum waarop je het verstuurde', `type="date" max="${new Date().toISOString().slice(0, 10)}"`)}
<div class="mb-veld"><label class="bm-vink"><input type="checkbox" name="verlengd"> Ik kreeg een brief dat ze meer tijd nodig hebben</label></div></div>`;
}

// Welke route hoort bij de keuzes en de datum?
function route() {
  const datum = waarde('briefdatum');
  if (!keuze.van) return null;
  if (keuze.van !== 'toeslagen') {
    const a = keuze.wat && routeVoor(keuze.van, keuze.wat);
    return a ? { soort: a.brief ? `ander-${keuze.van}-${keuze.wat}` : '', ander: a } : null;
  }
  if (keuze.wat === 'traag') return { soort: 'ingebrekestelling' };
  if (keuze.wat !== 'klopt' || !keuze.brief) return null;
  const binnen6 = datum ? !termijn('bezwaar-terugvordering', { briefdatum: datum }, nu).verlopen : true;
  if (keuze.brief === 'voorschot') return binnen6 ? { soort: 'bezwaar-voorschot' } : { geen: 'voorschot-laat' };
  if (!binnen6) return { soort: 'herziening' };
  if (keuze.brief === 'definitief') return { soort: 'bezwaar-definitief' };
  if (keuze.brief === 'anders') return { geen: 'anders' };
  return { soort: 'bezwaar-terugvordering' };
}

const waarde = (naam) => {
  const el = app.querySelector(`[name="${naam}"]`);
  if (!el) return '';
  return el.type === 'checkbox' ? el.checked : el.value.trim();
};

// Het eigen verhaal, met daaronder de AI-hulp (brief-ai-app.js zet die aan als hij er is)
const verhaalVeld = (label, voorbeeld) => `<div class="mb-veld bm-breed bm-verhaal"><label for="bm-toelichting">${label}</label><textarea id="bm-toelichting" name="toelichting" rows="4" maxlength="1500" placeholder="${esc(voorbeeld)}"></textarea><div data-bm-ai></div></div>`;
const afzenderVelden = () => `<details class="bm-afzender"><summary>Je naam, adres en telefoonnummer (optioneel)</summary><div class="mb-velden">
${veld('naam', 'Naam', 'type="text" autocomplete="name"')}
${veld('adres', 'Straat en huisnummer', 'type="text" autocomplete="street-address"')}
${veld('postcode', 'Postcode en woonplaats', 'type="text" autocomplete="off"')}
${veld('telefoon', 'Telefoon (overdag)', 'type="tel" autocomplete="tel"')}
${veld('plaats', 'Plaats van ondertekening', 'type="text"')}
</div></details>`;

const VOORBEELD = {
  klopt: 'Bijvoorbeeld: ik heb deze rekening al betaald op 4 november, zie mijn bankafschrift.',
  betalen: 'Bijvoorbeeld: ik ben sinds oktober minder gaan werken en houd per maand 60 euro over.',
  schuldhulp: 'Bijvoorbeeld: ik heb op 12 december een eerste gesprek gehad.',
  tijd: 'Bijvoorbeeld: ik wacht nog op een brief van mijn werkgever. Die krijg ik eind januari.',
  situatie: 'Bijvoorbeeld: ik ben in oktober gescheiden. Ik woon nu alleen en heb nog geen nieuw contract.',
};
function andereVelden(a) {
  const o = ontvanger(keuze.van);
  return `<fieldset class="bh-keuzes">${stap(2, 'Vul je brief in')}
<p class="subtiel">Alles is optioneel: wat je leeg laat, komt als [invulplek] in de brief.</p>
<div class="mb-velden">
${o.vraagNaam ? veld('organisatie', o.vraagNaam, 'type="text" autocomplete="off"') : ''}
${veld('briefdatum', 'Datum op de brief', `type="date" max="${new Date().toISOString().slice(0, 10)}"`, 'Staat bovenaan de brief.')}
${veld('nummer', o.kenmerk || 'Kenmerk', 'type="text" autocomplete="off" spellcheck="false"', 'Staat bovenaan de brief.')}
${a.termijn ? '' : veld('bedrag', 'Bedrag in de brief (€)', 'type="text" inputmode="decimal" autocomplete="off"')}
${keuze.wat === 'betalen' ? veld('perMaand', 'Wat kun je per maand betalen? (€)', 'type="text" inputmode="decimal" autocomplete="off"') : ''}
${keuze.wat === 'tijd' && !isOverheid(keuze.van) ? veld('uitstelTot', 'Tot wanneer wil je uitstel?', `type="date" min="${new Date().toISOString().slice(0, 10)}"`) : ''}
${verhaalVeld({ klopt: 'Vertel in je eigen woorden wat er niet klopt', situatie: 'Vertel in je eigen woorden wat er speelt', tijd: 'Vertel kort waarom je meer tijd nodig hebt (mag leeg blijven)' }[keuze.wat] || 'Vertel kort hoe het komt (mag leeg blijven)', VOORBEELD[keuze.wat])}
</div>
${afzenderVelden()}
</fieldset>`;
}

function gegevensVelden(soort) {
  const r = keuze.reden || '';
  const redenen = Object.entries(REDENEN).filter(([k]) => soort !== 'bezwaar-voorschot' || VOORSCHOT_BEZWAAR.includes(k) || k === 'anders');
  return `<fieldset class="bh-keuzes">${stap(3, 'Vul je brief in')}
<p class="subtiel">Alles is optioneel: wat je leeg laat, komt als [invulplek] in de brief. Je burgerservicenummer vul je later met de hand in.</p>
<div class="mb-velden">
<div class="mb-veld"><label for="bm-toeslag">Welke toeslag?</label><select id="bm-toeslag" name="toeslag"><option value="">Kies…</option>${TOESLAGEN.map((t) => `<option value="${t}">${t[0].toUpperCase()}${t.slice(1)}</option>`).join('')}</select></div>
<div class="mb-veld"><label for="bm-jaar">Over welk jaar?</label><select id="bm-jaar" name="jaar"><option value="">Kies…</option>${JAREN.map((j) => `<option>${j}</option>`).join('')}</select></div>
${soort === 'bezwaar-definitief' ? '' : veld('nummer', 'Beschikkingsnummer of kenmerk', 'type="text" autocomplete="off" spellcheck="false"', 'Staat bovenaan de eerste bladzijde van de brief.')}
${soort === 'ingebrekestelling' ? '' : `<div class="mb-veld bm-breed"><label for="bm-reden">Wat klopt er niet?</label><select id="bm-reden" name="reden">${redenen.map(([k, v]) => `<option value="${k}"${k === r ? ' selected' : ''}>${esc(v.label)}</option>`).join('')}</select></div>
${verhaalVeld('Vertel in je eigen woorden wat er niet klopt', 'Bijvoorbeeld: ik ben in juni gestopt met werken. Mijn inkomen in 2025 was 21.300 euro, zie de jaaropgaaf.')}`}
${soort === 'bezwaar-terugvordering' ? '<div class="mb-veld bm-breed"><label class="bm-vink"><input type="checkbox" name="uitstel" checked> Vraag ook uitstel van betaling zolang mijn bezwaar loopt</label></div>' : ''}
${soort === 'ingebrekestelling' ? veld('ingediend', 'Datum waarop je het indiende', `type="date" max="${new Date().toISOString().slice(0, 10)}"`) : ''}
</div>
${soort === 'bezwaar-definitief' ? '' : afzenderVelden()}
</fieldset>`;
}

const gegevens = () => ({ organisatie: waarde('organisatie'), bedrag: waarde('bedrag'), perMaand: waarde('perMaand'), uitstelTot: waarde('uitstelTot'), toeslag: waarde('toeslag'), jaar: waarde('jaar'), nummer: waarde('nummer'), briefdatum: waarde('briefdatum'), reden: waarde('reden') || 'anders', toelichting: waarde('toelichting'), uitstel: waarde('uitstel'), ingediend: waarde('ingediend'), waarop: keuze.waarop, naam: waarde('naam'), adres: waarde('adres'), postcode: waarde('postcode'), telefoon: waarde('telefoon'), plaats: waarde('plaats') });

// Per post telt de dag waarop je verstuurt, als je brief binnen een week daarna aankomt (Belastingdienst)
const verstuurVoor = (dag, wanneer) => `Verstuur je brief uiterlijk <strong>${datumTekst(dag)}</strong>. ${wanneer} Stuur hem liever een paar dagen eerder en aangetekend. Dan kun je bewijzen dat je op tijd was.`;

function termijnHtml(soort, g) {
  const t = termijn(soort, { briefdatum: g.briefdatum, jaar: g.jaar, verlengd: waarde('verlengd'), waarop: keuze.waarop }, nu);
  if (soort === 'ingebrekestelling') {
    if (!t.beslisdatum) return '<p class="bh-termijn">Vul de datum in, dan zie je of Dienst Toeslagen al te laat is.</p>';
    return t.magNu
      ? `<div class="bh-datum"><p>Dienst Toeslagen had uiterlijk <strong>${datumTekst(t.beslisdatum)}</strong> moeten beslissen. <strong>Je mag ze nu in gebreke stellen.</strong> Daarna hebben ze nog 2 weken.</p></div>`
      : `<div class="bh-datum"><p>Dienst Toeslagen heeft nog tot <strong>${datumTekst(t.beslisdatum)}</strong>. Pas daarna kun je ze in gebreke stellen (nog ${t.dagenTotMogen} dagen). Tot die tijd kun je bellen: ${BEL}.</p></div>`;
  }
  if (!t.uiterlijk) return soort === 'herziening' ? '<p class="bh-termijn">Een verzoek om herziening kan tot 5 jaar na het einde van het jaar waarover de beslissing gaat.</p>' : '<p class="bh-termijn">Vul de datum op de brief in, dan zie je tot wanneer je bezwaar kunt maken.</p>';
  const m = agendaMoment(soort, t.uiterlijk);
  const wanneer = t.dagenOver === 0 ? '<strong>Dat is vandaag.</strong>' : t.dagenOver === 1 ? 'Dat is morgen.' : `Nog ${t.dagenOver} dagen.`;
  return `<div class="bh-datum${t.dagenOver <= 7 ? ' dringend' : ''}"><p>${soort === 'herziening' ? `Je brief moet uiterlijk <strong>${datumTekst(t.uiterlijk)}</strong> binnen zijn. ${wanneer} Verstuur hem een paar dagen eerder.` : verstuurVoor(t.uiterlijk, wanneer)}</p>
<p class="bh-acties"><button class="knop-licht" type="button" data-bm-ics="${esc(JSON.stringify(m))}">Zet in je agenda (.ics)</button> <a class="knop-licht" href="${esc(googleAgendaUrl(m))}" target="_blank" rel="noopener">Google Agenda</a></p></div>`;
}

const letOp = () => { const v = tegenspraak(waarde('toelichting'), nu); return v.length ? `<div class="let-op" data-bm-letop><p><strong>Kijk dit nog even na</strong></p><ul>${v.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''; };
// Altijd een concept: we laten zien wat er nog leeg is, want daar gaat het vaak mis
const LEEG = /\[[^\]\n]{3,60}\]/g;
const metPlekken = (tekst) => esc(tekst).replace(LEEG, '<mark>$&</mark>');
const conceptNoot = (tekst) => { const n = new Set(tekst.match(LEEG) || []).size; return `<p class="bm-concept" data-bm-concept><strong>Dit is een concept.</strong> Lees het na en verander wat niet klopt.${n ? ` Er ${n === 1 ? 'is nog <strong>1 plek</strong>' : `zijn nog <strong>${n} plekken</strong>`} om in te vullen.` : ''} Wij versturen niets.</p>`; };
const briefVak = (tekst) => `${letOp()}<h4>Je brief (concept)</h4>
${conceptNoot(tekst)}
<div class="bm-brief" data-bm-tekst tabindex="0" role="region" aria-label="Concept van je brief">${metPlekken(tekst)}</div>
<p class="bh-acties"><button class="knop" type="button" data-bm-print>Afdrukken</button> <button class="knop-licht" type="button" data-bm-kopieer>Kopieer</button> <button class="knop-licht" type="button" data-bm-download>Download (.txt)</button></p>
<p class="bm-melding" data-bm-melding role="status" aria-live="polite"></p>
<h4>Voordat je hem opstuurt</h4>`;

function andereUitkomst(a) {
  const bron = ([u, naam]) => `<p class="bron">Bron: <a href="${u}" rel="noopener">${esc(naam)}</a>.</p>`;
  if (a.geen) return `<div class="bm-advies"><h3>${esc(a.kop)}</h3><p>${esc(a.tekst)}</p>${bron(a.bron)}</div>`;
  const g = gegevens();
  const b = maakAntwoord(keuze.van, keuze.wat, g, nu);
  const t = termijnVoor(a, g.briefdatum, nu, over?.velden.briefdatum === g.briefdatum ? over.dagen : undefined);
  let termijnBlok = '';
  if (a.termijn && !t.uiterlijk) termijnBlok = '<p class="bh-termijn">Vul de datum op de brief in, dan zie je tot wanneer het kan.</p>';
  else if (t.verlopen) {
    termijnBlok = `<div class="bh-datum dringend" data-bm-telaat><p>De termijn was op <strong>${datumTekst(t.uiterlijk)}</strong> voorbij. ${esc(teLaatVoor(keuze.van))}</p></div>`;
  }
  else if (t.uiterlijk) {
    const m = { id: `brief-maken-${keuze.van}`, datum: t.uiterlijk, stap: 2, titel: `Laatste dag: ${b.titel.toLowerCase()}`, tekst: 'Stuur je brief een paar dagen eerder op, het liefst aangetekend.', url: '/brief-maken/' };
    termijnBlok = `<div class="bh-datum${t.dagenOver <= 7 ? ' dringend' : ''}"><p>${verstuurVoor(t.uiterlijk, t.dagenOver === 0 ? '<strong>Dat is vandaag.</strong>' : t.dagenOver === 1 ? 'Dat is morgen.' : `Nog ${t.dagenOver} dagen.`)}</p>
<p class="bh-acties"><button class="knop-licht" type="button" data-bm-ics="${esc(JSON.stringify(m))}">Zet in je agenda (.ics)</button> <a class="knop-licht" href="${esc(googleAgendaUrl(m))}" target="_blank" rel="noopener">Google Agenda</a></p></div>`;
  }
  return `<div class="bm-advies"><h3>${esc(b.titel)}</h3>
${a.letOp ? `<p class="let-op" data-bm-weg>${esc(a.letOp)}</p>` : ''}
${termijnBlok}
${briefVak(b.tekst)}
<ul class="vinkjes">${b.checklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
${bron(b.bron)}</div>`;
}

// 'Hielp dit je?' hoort bij elke brief die klaarstaat, naar wie hij ook gaat
function vraagBeoordeling() {
  const blok = beoordeelBlok('brief-maken');
  if (blok && !blok.isConnected) app.after(blok);
}

// Waar haken mensen af? Per bezoek hoogstens één keer per stap, met een vaste naam; nooit wat iemand invult.
const geteld = new Set();
const telStap = (stap) => { if (!geteld.has(stap)) { geteld.add(stap); tel(`briefbuddy-stap-${stap}`, 'BriefBuddy'); } };

function uitkomst() {
  const doel = app.querySelector('[data-bm-uitkomst]');
  if (!doel) return;
  const r = route();
  if (!r) { doel.innerHTML = ''; return; }
  if (r.ander) { doel.innerHTML = andereUitkomst(r.ander); if (r.ander.brief) vraagBeoordeling(); return; }
  if (r.geen === 'voorschot-laat') {
    doel.innerHTML = `<div class="bm-advies"><h3>Geen bezwaar nodig: geef een wijziging door</h3><p>Klopt je voorschot niet? Geef de juiste gegevens door in <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hulpmiddel-mijn-toeslagen-inloggen" rel="noopener">Mijn toeslagen</a> of de app Toeslagen. Gaat het over je gezin of verblijfsstatus, bel dan de BelastingTelefoon: ${BEL}.</p></div>`;
    return;
  }
  if (r.geen === 'anders') {
    doel.innerHTML = `<div class="bm-advies"><h3>Bel eerst, of kijk bij de Belastingdienst</h3><p>Voor een boete of een andere beslissing gelden eigen regels. Bel de BelastingTelefoon (${BEL}) of kijk op <a href="${BRONNEN.kloptNiet}" rel="noopener">Mijn toeslag klopt niet</a>. Bezwaar maken kan altijd binnen 6 weken na de datum op de brief.</p></div>`;
    return;
  }
  const g = gegevens();
  if (r.soort === 'bezwaar-definitief') {
    const reden = redenVoorFormulier(g);
    doel.innerHTML = `<div class="bm-advies"><h3>Gebruik het officiële bezwaarformulier</h3>
<p>Tegen een definitieve berekening maak je bezwaar met het formulier van Dienst Toeslagen. Dat formulier vul je op je computer in, print je, onderteken je en stuur je per post. Hieronder staat de tekst voor het vak waarin je uitlegt waarom je bezwaar maakt.</p>
${termijnHtml(r.soort, g)}
<div class="bm-brief" data-bm-tekst tabindex="0" aria-label="Tekst voor het formulier">${esc(reden || '[Kies hierboven wat er niet klopt en leg het uit.]')}</div>
<p class="bh-acties"><button class="knop" type="button" data-bm-kopieer>Kopieer de tekst</button> <a class="knop-licht" href="${BRONNEN.formulierDefinitief}" rel="noopener">Naar het formulier</a></p>
<p class="subtiel">Twijfel je? Bel eerst de BelastingTelefoon (${BEL}). Vaak lossen ze het aan de telefoon op. Kun je alleen niet in één keer betalen? Maak dan geen bezwaar, maar <a href="/brief-van-toeslagen/#regeling">reken je betalingsregeling uit</a>.</p>
<p class="bron">Bron: <a href="${BRONNEN.definitief}" rel="noopener">Belastingdienst, bezwaar tegen de definitieve berekening</a></p></div>`;
    return;
  }
  const b = maakBrief(r.soort, g, nu);
  doel.innerHTML = `<div class="bm-advies"><h3>${esc(b.titel)}</h3>
${r.soort === 'herziening' ? '<p>De 6 weken voor bezwaar zijn voorbij. Je kunt Dienst Toeslagen wel vragen de beslissing te herzien. Dat kan tot 5 jaar na het einde van het jaar waarover de beslissing gaat.</p>' : ''}
${termijnHtml(r.soort, g)}
${briefVak(b.tekst)}
<ul class="vinkjes">${b.checklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
<p class="bron">Bron: <a href="${b.bron}" rel="noopener">Belastingdienst</a>. Adres: ${ADRES.map(esc).join(', ')}.</p></div>`;
  vraagBeoordeling();
}

function render() {
  const dt = keuze.van === 'toeslagen';
  let html = (over ? `<p class="bm-over" role="status">Uit je brief overgenomen: ${esc(over.wat.join(', ').replace(/, ([^,]+)$/, ' en $1'))}. Controleer of het klopt. <button type="button" class="link-knop" data-bm-over-weg>Leegmaken</button></p>` : '') + vraagWat();
  if (dt && keuze.wat === 'klopt') html += vraagBrief();
  if (dt && keuze.wat === 'traag') html += vraagTraag();
  if (dt && keuze.wat === 'betalen') {
    html += `<div class="bm-advies"><h3>Hiervoor hoef je geen brief te sturen</h3>
<p><strong>Betalingsregeling (tot 24 maanden):</strong> maak het eerste maandbedrag over vóór de datum in de brief, dan begint de regeling vanzelf. Bellen hoeft niet. <a href="/brief-van-toeslagen/#regeling">Reken je maandbedrag uit →</a></p>
<p><strong>Houd je dan te weinig over om van te leven?</strong> Vraag een <a href="${BRONNEN.persoonlijk}" rel="noopener">persoonlijke betalingsregeling</a> aan, online of met een formulier. Zolang je aanvraag loopt, hoef je niet terug te betalen.</p>
<p>Gratis hulp: je gemeente (schuldhulp) en Geldfit: <a href="tel:08008115">0800 8115</a>.</p>
<p class="bron">Bron: <a href="${BRONNEN.betalingsregeling}" rel="noopener">Belastingdienst, betalingsregeling</a></p></div>`;
  }
  if (dt && keuze.wat === 'tijd') {
    html += `<div class="bm-advies"><h3>Waarvoor heb je meer tijd nodig?</h3>
<p><strong>Om te betalen:</strong> kies hierboven ‘Ik kan het niet in één keer terugbetalen’. Je betaalt dan in delen, in hoogstens 24 maanden.</p>
<p><strong>Om gegevens op te sturen:</strong> bel ${BEL} vóór de datum in de brief en vraag of het later mag.</p>
<p><strong>Om bezwaar te maken:</strong> de 6 weken zijn een vaste termijn. Verstuur je bezwaar op tijd en schrijf erbij dat je de rest van je bewijs nastuurt. Kies hierboven ‘Het bedrag of de berekening klopt niet’.</p>
<p class="bron">Bron: <a href="${BRONNEN.betalingsregeling}" rel="noopener">Belastingdienst, betalingsregeling</a></p></div>`;
  }
  if (dt && keuze.wat === 'wijziging') {
    html += `<div class="bm-advies"><h3>Geef het door in Mijn toeslagen</h3><p>Een nieuw inkomen, andere huur, andere opvanguren of een nieuwe huisgenoot geef je door in <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hulpmiddel-mijn-toeslagen-inloggen" rel="noopener">Mijn toeslagen</a> of de app Toeslagen. Dat kan binnen 4 weken; dan voorkom je terugbetalen. Een brief is niet nodig.</p><p><a class="knop-licht" href="/mijn-buddy/">Zet de momenten om je toeslag te checken in je agenda →</a></p></div>`;
  }
  html += '<div data-bm-velden></div><div data-bm-uitkomst aria-live="polite"></div>';
  html += `<p class="privacy-noot">Wat je invult, blijft op dit apparaat.${CONFIG.briefAi ? ' Alleen als je zelf kiest voor hulp van AI, gaat je verhaal één keer naar een AI-model, zonder je naam, adres en nummers.' : ''} We slaan niets op.</p>`;
  app.innerHTML = html;
  const d = over?.velden.briefdatum && app.querySelector('[name="briefdatum"]');
  if (d) d.value = over.velden.briefdatum;
  velden();
}

let huidigeSoort = '';
function velden() {
  const doel = app.querySelector('[data-bm-velden]');
  const r = route();
  const soort = r?.soort || '';
  if (soort !== huidigeSoort || !doel.innerHTML) {
    const oud = soort && huidigeSoort ? gegevens() : null;
    doel.innerHTML = !soort ? '' : r.ander ? andereVelden(r.ander) : gegevensVelden(soort);
    huidigeSoort = soort;
    if (oud) for (const [k, v] of Object.entries(oud)) {
      const el = doel.querySelector(`[name="${k}"]`);
      if (el && typeof v === 'string' && v) el.value = v;
    }
    if (over && soort) for (const [k, v] of Object.entries(over.velden)) { const el = app.querySelector(`[name="${k}"]`); if (el && !el.value) el.value = v; }
    const ai = doel.querySelector('[data-bm-ai]');
    if (ai) zetAi(ai, { url: app.dataset.aiUrl, vak: doel.querySelector('[name="toelichting"]'), gegevens: () => ({ van: keuze.van, doel: r.ander?.doel || 'bezwaar', eigen: [waarde('naam'), waarde('adres')] }), klaar: uitkomst });
  }
  uitkomst();
}

function download(naam, inhoud, type) {
  const url = URL.createObjectURL(new Blob([inhoud], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: naam });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const melding = (t) => { const m = app.querySelector('[data-bm-melding]'); if (m) m.textContent = t; };
const briefTekst = () => app.querySelector('[data-bm-tekst]')?.textContent || '';

if (app) {
  app.addEventListener('change', (e) => {
    const n = e.target.name;
    if (n === 'van' || n === 'wat') telStap(n === 'van' ? 'afzender' : 'vraag');
    // Koos iemand eerst wat hij wil en pas daarna de afzender, dan blijft die keuze staan
    if (n === 'van') { const eerst = !keuze.van && keuze.wat; keuze.van = e.target.value; keuze.wat = eerst && wensen(keuze.van).some(([w]) => w === eerst) ? eerst : eerst === 'situatie' && keuze.van === 'toeslagen' ? 'wijziging' : ''; keuze.brief = ''; over = null; render(); app.querySelector('#bm-van')?.focus(); return; }
    if (n === 'wat' || n === 'brief' || n === 'waarop') {
      keuze[n] = e.target.value;
      if (n === 'wat') { keuze.brief = ''; keuze.waarop = 'bezwaar'; }
      const datum = waarde('briefdatum');
      render();
      if (datum) { const d = app.querySelector('[name="briefdatum"]'); if (d) d.value = datum; }
      velden();
      app.querySelector(`[name="${n}"]:checked`)?.focus();
      return;
    }
    if (n === 'reden') keuze.reden = e.target.value;
    velden();
  });
  app.addEventListener('input', (e) => {
    if (e.target.matches('input[type=text], input[type=tel], textarea')) { telStap('invullen'); uitkomst(); }
  });
  app.addEventListener('click', async (e) => {
    if (e.target.closest('a[href^="https://"]')) telStap('officieel');
    const knop = e.target.closest('button');
    if (!knop) return;
    if (knop.matches('[data-bm-kopieer], [data-bm-download], [data-bm-print]')) tel('brief-gemaakt', 'Brief gemaakt'); // alleen dát, nooit welke of wat erin staat
    if (knop.matches('[data-bm-over-weg]')) { over = null; try { sessionStorage.removeItem(OVER); } catch { /* mag */ } app.querySelectorAll('[name="nummer"], [name="bedrag"], [name="briefdatum"]').forEach((el) => { el.value = ''; }); knop.closest('.bm-over').remove(); velden(); return; }
    if (knop.matches('[data-bm-kopieer]')) {
      try { await navigator.clipboard.writeText(briefTekst()); melding('Gekopieerd. Plak de tekst in een document of e-mailprogramma om te printen.'); } catch { melding('Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf.'); }
    } else if (knop.matches('[data-bm-download]')) {
      download(`brief-${keuze.van}.txt`, briefTekst().replace(/\n/g, '\r\n'), 'text/plain;charset=utf-8');
      melding('De brief is gedownload.');
    } else if (knop.matches('[data-bm-print]')) {
      let p = document.getElementById('bm-print');
      if (!p) { p = Object.assign(document.createElement('div'), { id: 'bm-print' }); document.body.appendChild(p); }
      p.textContent = briefTekst();
      document.body.classList.add('bm-print');
      window.print();
      setTimeout(() => document.body.classList.remove('bm-print'), 500);
    } else if (knop.dataset.bmIcs) {
      telStap('agenda');
      download('termijn-toeslagen.ics', ics([JSON.parse(knop.dataset.bmIcs)]), 'text/calendar;charset=utf-8');
    }
  });
  // Doorverwezen: ?van=cjib&wat=klopt, of vanuit Helder ?wat=klopt&brief=terugbetalen&datum=2026-12-01.
  // Op andere pagina's staat dezelfde BriefBuddy met een vaste afzender (data-van, data-wat).
  const q = new URLSearchParams(app.dataset.van ? '' : location.search);
  const van = app.dataset.van || q.get('van');
  if (ontvanger(van)) keuze.van = van;
  // Een link zonder afzender (?wat=klopt) komt van een pagina over toeslagen. Kom je zonder keuze binnen, dan kies je zelf.
  else if (!van && q.get('wat')) keuze.van = 'toeslagen';
  const wat = app.dataset.wat || q.get('wat');
  if ((keuze.van ? wensen(keuze.van) : DOELEN).some(([w]) => w === wat)) keuze.wat = wat;
  if (keuze.van === 'toeslagen' && ['terugbetalen', 'definitief', 'voorschot', 'anders'].includes(q.get('brief'))) keuze.brief = q.get('brief');
  // Alleen gegevens uit dezelfde brief overnemen
  if (!app.dataset.van) {
    try {
      const o = JSON.parse(sessionStorage.getItem(OVER) || 'null');
      if (o && o.van === keuze.van && keuze.wat) {
        const metBedrag = keuze.van !== 'toeslagen' && !routeVoor(keuze.van, keuze.wat)?.termijn;
        const velden = Object.fromEntries(Object.entries({ briefdatum: o.datum, nummer: o.nummer, bedrag: metBedrag && o.bedrag }).filter(([, v]) => v));
        const namen = { briefdatum: 'de datum', nummer: 'het kenmerk', bedrag: 'het bedrag' };
        if (Object.keys(velden).length) over = { velden, dagen: Number(o.dagen) || undefined, wat: Object.keys(velden).map((k) => namen[k]) };
      }
    } catch { /* zonder opslag vult iemand het zelf in */ }
  }
  render();
  if (/^\d{4}-\d{2}-\d{2}$/.test(q.get('datum') || '')) { const d = app.querySelector('[name="briefdatum"]'); if (d) { d.value = q.get('datum'); velden(); } }
}
