// Brievenmaker: kies wat je wilt, vul in, en je brief aan Dienst Toeslagen
// staat klaar om te printen, kopiëren of downloaden. Alles blijft op dit
// apparaat: er wordt niets opgeslagen of verstuurd.
import { beoordeelBlok } from './beoordelen.js';
import { SOORTEN, REDENEN, TOESLAGEN, VOORSCHOT_BEZWAAR, BRONNEN, ADRES, termijn, maakBrief, redenVoorFormulier, agendaMoment } from './brieven.js';
import { ics, googleAgendaUrl, datumTekst } from './buddy.js';

const app = document.querySelector('[data-brief-maken]');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const nu = new Date();
const JAREN = [nu.getFullYear() + 1, nu.getFullYear(), nu.getFullYear() - 1, nu.getFullYear() - 2, nu.getFullYear() - 3, nu.getFullYear() - 4, nu.getFullYear() - 5];
const BEL = '<a href="tel:08000543">0800 0543</a>';

// Wat iemand kiest; teksten uit de velden lezen we pas bij het maken van de brief
const keuze = { wat: '', brief: '', waarop: 'bezwaar' };

const radio = (naam, waarde, label, uitleg = '') => `<label class="bh-keuze"><input type="radio" name="${naam}" value="${waarde}"${keuze[naam] === waarde ? ' checked' : ''}><span><strong>${esc(label)}</strong>${uitleg ? `<small>${esc(uitleg)}</small>` : ''}</span></label>`;
const stap = (nr, tekst) => `<legend><span class="mb-nr" aria-hidden="true">${nr}</span> ${tekst}</legend>`;
const veld = (id, label, attrs = '', hint = '') => `<div class="mb-veld"><label for="bm-${id}">${label}</label><input id="bm-${id}" name="${id}" ${attrs}>${hint ? `<small class="subtiel">${hint}</small>` : ''}</div>`;

function vraagWat() {
  return `<fieldset class="bh-keuzes">${stap(1, 'Wat wil je regelen?')}<div class="bh-raster">
${radio('wat', 'klopt', 'Het bedrag of de berekening klopt niet', 'Bezwaar maken, of een beslissing laten herzien')}
${radio('wat', 'betalen', 'Ik kan het niet in één keer terugbetalen', 'Betalingsregeling of persoonlijke regeling')}
${radio('wat', 'traag', 'Ik wacht te lang op een beslissing', 'Dienst Toeslagen in gebreke stellen')}
${radio('wat', 'wijziging', 'Mijn situatie is veranderd', 'Inkomen, huur, opvang of gezin')}
</div></fieldset>`;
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
<div class="mb-veld bm-breed"><label for="bm-toelichting">Leg in je eigen woorden uit wat er niet klopt</label><textarea id="bm-toelichting" name="toelichting" rows="3" placeholder="Bijvoorbeeld: mijn inkomen in 2025 was € 21.300, zie de jaaropgaaf."></textarea></div>`}
${soort === 'bezwaar-terugvordering' ? '<div class="mb-veld bm-breed"><label class="bm-vink"><input type="checkbox" name="uitstel" checked> Vraag ook uitstel van betaling zolang mijn bezwaar loopt</label></div>' : ''}
${soort === 'ingebrekestelling' ? veld('ingediend', 'Datum waarop je het indiende', `type="date" max="${new Date().toISOString().slice(0, 10)}"`) : ''}
</div>
${soort === 'bezwaar-definitief' ? '' : `<details class="bm-afzender"><summary>Je naam, adres en telefoonnummer (optioneel)</summary><div class="mb-velden">
${veld('naam', 'Naam', 'type="text" autocomplete="name"')}
${veld('adres', 'Straat en huisnummer', 'type="text" autocomplete="street-address"')}
${veld('postcode', 'Postcode en woonplaats', 'type="text" autocomplete="off"')}
${veld('telefoon', 'Telefoon (overdag)', 'type="tel" autocomplete="tel"')}
${veld('plaats', 'Plaats van ondertekening', 'type="text"')}
</div></details>`}
</fieldset>`;
}

const gegevens = () => ({ toeslag: waarde('toeslag'), jaar: waarde('jaar'), nummer: waarde('nummer'), briefdatum: waarde('briefdatum'), reden: waarde('reden') || 'anders', toelichting: waarde('toelichting'), uitstel: waarde('uitstel'), ingediend: waarde('ingediend'), waarop: keuze.waarop, naam: waarde('naam'), adres: waarde('adres'), postcode: waarde('postcode'), telefoon: waarde('telefoon'), plaats: waarde('plaats') });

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
  return `<div class="bh-datum${t.dagenOver <= 7 ? ' dringend' : ''}"><p>Je brief moet uiterlijk <strong>${datumTekst(t.uiterlijk)}</strong> binnen zijn. ${wanneer} Verstuur hem een paar dagen eerder.</p>
<p class="bh-acties"><button class="knop-licht" type="button" data-bm-ics="${esc(JSON.stringify(m))}">Zet in je agenda (.ics)</button> <a class="knop-licht" href="${esc(googleAgendaUrl(m))}" target="_blank" rel="noopener">Google Agenda</a></p></div>`;
}

function uitkomst() {
  const doel = app.querySelector('[data-bm-uitkomst]');
  if (!doel) return;
  const r = route();
  if (!r) { doel.innerHTML = ''; return; }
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
<h4>Je brief</h4>
<div class="bm-brief" data-bm-tekst tabindex="0" aria-label="Voorbeeld van je brief">${esc(b.tekst)}</div>
<p class="bh-acties"><button class="knop" type="button" data-bm-print>Afdrukken</button> <button class="knop-licht" type="button" data-bm-kopieer>Kopieer</button> <button class="knop-licht" type="button" data-bm-download>Download (.txt)</button></p>
<p class="bm-melding" data-bm-melding role="status" aria-live="polite"></p>
<h4>Voordat je hem opstuurt</h4>
<ul class="vinkjes">${b.checklist.map((c) => `<li>${esc(c)}</li>`).join('')}</ul>
<p class="bron">Bron: <a href="${b.bron}" rel="noopener">Belastingdienst</a>. Adres: ${ADRES.map(esc).join(', ')}.</p></div>`;
  const beoordeel = beoordeelBlok('brief-maken');
  if (beoordeel) app.after(beoordeel);
}

function render() {
  let html = vraagWat();
  if (keuze.wat === 'klopt') html += vraagBrief();
  if (keuze.wat === 'traag') html += vraagTraag();
  if (keuze.wat === 'betalen') {
    html += `<div class="bm-advies"><h3>Hiervoor hoef je geen brief te sturen</h3>
<p><strong>Betalingsregeling (tot 24 maanden):</strong> maak het eerste maandbedrag over vóór de datum in de brief, dan begint de regeling vanzelf. Bellen hoeft niet. <a href="/brief-van-toeslagen/#regeling">Reken je maandbedrag uit →</a></p>
<p><strong>Houd je dan te weinig over om van te leven?</strong> Vraag een <a href="${BRONNEN.persoonlijk}" rel="noopener">persoonlijke betalingsregeling</a> aan, online of met een formulier. Zolang je aanvraag loopt, hoef je niet terug te betalen.</p>
<p>Gratis hulp: je gemeente (schuldhulp) en Geldfit: <a href="tel:08008115">0800 8115</a>.</p>
<p class="bron">Bron: <a href="${BRONNEN.betalingsregeling}" rel="noopener">Belastingdienst, betalingsregeling</a></p></div>`;
  }
  if (keuze.wat === 'wijziging') {
    html += `<div class="bm-advies"><h3>Geef het door in Mijn toeslagen</h3><p>Een nieuw inkomen, andere huur, andere opvanguren of een nieuwe huisgenoot geef je door in <a href="https://www.belastingdienst.nl/wps/wcm/connect/nl/toeslagen/content/hulpmiddel-mijn-toeslagen-inloggen" rel="noopener">Mijn toeslagen</a> of de app Toeslagen. Dat kan binnen 4 weken; dan voorkom je terugbetalen. Een brief is niet nodig.</p><p><a class="knop-licht" href="/mijn-buddy/">Zet de momenten om je toeslag te checken in je agenda →</a></p></div>`;
  }
  html += '<div data-bm-velden></div><div data-bm-uitkomst aria-live="polite"></div>';
  html += '<p class="privacy-noot">Alles wat je invult, blijft op dit apparaat. We slaan niets op en versturen niets.</p>';
  app.innerHTML = html;
  velden();
}

let huidigeSoort = '';
function velden() {
  const doel = app.querySelector('[data-bm-velden]');
  const r = route();
  const soort = r?.soort || '';
  if (soort !== huidigeSoort || !doel.innerHTML) {
    const oud = soort && huidigeSoort ? gegevens() : null;
    doel.innerHTML = soort ? gegevensVelden(soort) : '';
    huidigeSoort = soort;
    if (oud) for (const [k, v] of Object.entries(oud)) {
      const el = doel.querySelector(`[name="${k}"]`);
      if (el && typeof v === 'string' && v) el.value = v;
    }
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
    if (e.target.matches('input[type=text], input[type=tel], textarea')) uitkomst();
  });
  app.addEventListener('click', async (e) => {
    const knop = e.target.closest('button');
    if (!knop) return;
    if (knop.matches('[data-bm-kopieer]')) {
      try { await navigator.clipboard.writeText(briefTekst()); melding('Gekopieerd. Plak de tekst in een document of e-mailprogramma om te printen.'); } catch { melding('Kopiëren lukte niet. Selecteer de tekst en kopieer hem zelf.'); }
    } else if (knop.matches('[data-bm-download]')) {
      download('brief-dienst-toeslagen.txt', briefTekst().replace(/\n/g, '\r\n'), 'text/plain;charset=utf-8');
      melding('De brief is gedownload.');
    } else if (knop.matches('[data-bm-print]')) {
      let p = document.getElementById('bm-print');
      if (!p) { p = Object.assign(document.createElement('div'), { id: 'bm-print' }); document.body.appendChild(p); }
      p.textContent = briefTekst();
      document.body.classList.add('bm-print');
      window.print();
      setTimeout(() => document.body.classList.remove('bm-print'), 500);
    } else if (knop.dataset.bmIcs) {
      download('termijn-toeslagen.ics', ics([JSON.parse(knop.dataset.bmIcs)]), 'text/calendar;charset=utf-8');
    }
  });
  // Doorverwezen vanuit Helder: /brief-maken/?wat=klopt&brief=terugbetalen&datum=2026-12-01
  const q = new URLSearchParams(location.search);
  if (['klopt', 'betalen', 'traag', 'wijziging'].includes(q.get('wat'))) keuze.wat = q.get('wat');
  if (['terugbetalen', 'definitief', 'voorschot', 'anders'].includes(q.get('brief'))) keuze.brief = q.get('brief');
  render();
  const datum = q.get('datum');
  if (datum && /^\d{4}-\d{2}-\d{2}$/.test(datum)) { const d = app.querySelector('[name="briefdatum"]'); if (d) { d.value = datum; velden(); } }
}
