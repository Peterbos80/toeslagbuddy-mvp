// Mijn Buddy: je geldmomenten op één rij en in je eigen agenda.
// Alles blijft op dit apparaat (localStorage); geen account, geen server.
import { momenten, ics, googleAgendaUrl, schoonProfiel, datumTekst, maandTekst, dagenTot } from './buddy.js';
import { tel } from './hulp-gedeeld.js';
import { overzicht } from './overzicht.js';
import { deelBlok, toonDelen } from './deel-antwoorden.js';
import { SLEUTEL, KAPOT, lees, schrijf, schoon, leeg, isBuddy } from './buddy-opslag.js';

const app = document.querySelector('[data-mijn-buddy]');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const STAP = { 1: 'Krijg wat je toekomt', 2: 'Betaal niets terug', 3: 'Vaste lasten omlaag' };
const KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

let { staat, toestand } = lees();
let restOpen = false; // de latere momenten uitgeklapt?
const bewaar = () => { toestand = schrijf(staat); };
const geteld = new Set();
const meet = (stap) => { if (!geteld.has(stap)) { geteld.add(stap); tel(`buddy-${stap}`, 'Mijn Buddy'); } }; // alleen dát, nooit wat is ingevuld
const ingevuld = () => { const p = staat.profiel; return p.huurt !== null || p.toeslag !== null || p.wisselend !== null || p.kinderen.length > 0 || Object.values(p.contracten).some(Boolean) || staat.gedaan.length > 0 || staat.eigen.length > 0; };

function download(naam, inhoud, type) {
  const url = URL.createObjectURL(new Blob([inhoud], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: naam });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const keuze = (naam, legend, hint) => {
  const w = staat.profiel[naam];
  const optie = (waarde, tekst) => `<label class="mb-chip"><input type="radio" name="${naam}" value="${waarde}"${String(w) === waarde ? ' checked' : ''}><span>${tekst}</span></label>`;
  return `<fieldset class="mb-vraag"><legend>${legend}</legend>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="mb-chips">${optie('true', 'Ja')}${optie('false', 'Nee')}${optie('null', 'Sla over')}</div></fieldset>`;
};

function kinderenHtml() {
  const k = staat.profiel.kinderen;
  return `<fieldset class="mb-vraag"><legend>Kinderen onder de 18</legend><p class="hint">Bij 6, 12, 16 en 18 jaar verandert er iets aan de bedragen. Alleen maand en jaar.</p>
<ul class="mb-kinderen">${k.map((kind, i) => `<li><label for="mb-kind-${i}">Geboren (maand en jaar)</label><input type="month" id="mb-kind-${i}" data-kind="${i}" value="${esc(kind.geboren)}" min="2007-01"><label for="mb-kindnaam-${i}">Naam of bijnaam <small>(mag leeg)</small></label><input type="text" id="mb-kindnaam-${i}" data-kindnaam="${i}" value="${esc(kind.naam)}" maxlength="30" autocomplete="off"><button type="button" class="knop-stil" data-kind-weg="${i}" aria-label="Kind ${i + 1} verwijderen">Verwijder</button></li>`).join('')}</ul>
<button type="button" class="knop-licht" data-kind-erbij>+ Kind toevoegen</button></fieldset>`;
}

function contractenHtml() {
  const c = staat.profiel.contracten;
  const veld = (soort, label) => `<div class="mb-veld"><label for="mb-c-${soort}">${label}</label><input type="date" id="mb-c-${soort}" data-contract="${soort}" value="${esc(c[soort])}"></div>`;
  return `<fieldset class="mb-vraag"><legend>Wanneer lopen je contracten af?</legend><p class="hint">De einddatum staat in je contract of in de app van je aanbieder. Leeg laten mag.</p>
<div class="mb-velden">${veld('energie', 'Energie')}${veld('internet', 'Internet en tv')}${veld('mobiel', 'Mobiel')}</div></fieldset>`;
}

// De bewaarde lijst van de ToeslagenRadar: wat is er nog te regelen?
function radarLijst() {
  try {
    const d = JSON.parse(localStorage.getItem('toeslagbuddy-radar-v1') || 'null');
    return d?.antwoorden && Array.isArray(d.ids) ? d : null;
  } catch { return null; /* opslag uit of onleesbaar */ }
}
// Wat je in de Radar al invulde en hier nog leeg is. Pas na een klik nemen we het over.
function uitRadar(d) {
  const a = d?.antwoorden || {};
  const p = staat.profiel;
  const uit = {};
  if (p.huurt === null && a.wonen) uit.huurt = a.wonen === 'huur' || a.wonen === 'kamer';
  if (p.toeslag === null && Array.isArray(a.krijgt)) uit.toeslag = a.krijgt.length > 0;
  if (p.wisselend === null && Array.isArray(a.speelt) && a.speelt.includes('zzp')) uit.wisselend = true;
  const kinderen = Array.isArray(a.kinderen) ? a.kinderen.filter((x) => typeof x === 'number' && x >= 0 && x < 18).slice(0, 12) : [];
  if (!p.kinderen.length && kinderen.length) uit.kinderen = kinderen.map(() => ({ geboren: '', naam: '' }));
  return Object.keys(uit).length ? uit : null;
}
function radarHtml(d) {
  if (!d && overzicht()) return `<section class="naar-radar"><h2>Je overzicht staat klaar</h2><p>Je vulde de ToeslagenRadar al in. Klik daar op ‘Bewaar op dit apparaat’, dan zie je je lijst ook hier.</p><p><a class="knop-licht" href="/toeslagenradar/">Naar mijn overzicht</a></p></section>`;
  if (!d) return `<section class="naar-radar"><h2>Weet je al alles waar je recht op hebt?</h2><p>De ToeslagenRadar zoekt het in zes korte stappen op. Bewaar je lijst, dan zie je hem hier terug.</p><p><a class="knop-licht" href="/toeslagenradar/">Start de ToeslagenRadar</a></p></section>`;
  const klaar = Array.isArray(d.gedaan) ? d.gedaan : [];
  const open = d.ids.filter((x) => !klaar.includes(x)).length;
  const datum = /^\d{4}-\d{2}-\d{2}/.test(d.datum) ? datumTekst(d.datum.slice(0, 10)) : '';
  const mee = uitRadar(d);
  const wat = mee ? [mee.huurt !== undefined && 'je woning', mee.toeslag !== undefined && 'je toeslagen', mee.wisselend && 'je inkomen als zzp’er', mee.kinderen && `je ${mee.kinderen.length === 1 ? 'kind' : `${mee.kinderen.length} kinderen`}`].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' en $1') : '';
  return `<section class="naar-radar"><h2>Je lijst van de ToeslagenRadar</h2><p>${open ? `Nog <strong>${open}</strong> ${open === 1 ? 'ding' : 'dingen'} te bekijken of te regelen.` : 'Je hebt alles afgevinkt. Doe de check opnieuw als er iets verandert.'}${datum ? ` Bewaard op ${esc(datum)}.` : ''}</p><p class="mb-knoppen"><a class="knop-licht" href="/toeslagenradar/">Open mijn lijst</a>${mee ? ` <button type="button" class="knop-licht" data-mb-radar>Neem ${wat} over</button>` : ''}</p></section>`;
}

// Opslag dicht, vol of onleesbaar: zeg het meteen, met wat je kunt doen
function meldingHtml() {
  if (toestand === 'dicht') return `<div class="let-op" role="alert"><p><strong>Je browser bewaart niets.</strong> Dat komt vaak door een privévenster. Je kunt alles gebruiken, maar als je de pagina sluit, is het weg. Zet je datums in je agenda of maak een kopie.</p><p class="mb-knoppen"><button type="button" class="knop-licht" data-mb-export>Bewaar als bestand</button></p></div>`;
  if (toestand === 'vol') return `<div class="let-op" role="alert"><p><strong>Je laatste wijziging is niet bewaard.</strong> De opslag van je browser is vol. Maak een kopie, dan ben je niets kwijt. Ruim daarna op, bijvoorbeeld in je <a href="/documentenkluis/">documentenkluis</a>.</p><p class="mb-knoppen"><button type="button" class="knop-licht" data-mb-export>Bewaar als bestand</button></p></div>`;
  let kapot = null;
  try { kapot = localStorage.getItem(KAPOT); } catch { /* opslag uit */ }
  if (kapot !== null) return `<div class="let-op" role="alert"><p><strong>Je oude gegevens kunnen we niet lezen.</strong> Ze zijn niet weg. Heb je een kopie? Zet die onderaan terug. Anders vul je het hieronder opnieuw in.</p><p class="mb-knoppen"><button type="button" class="knop-licht" data-mb-kapot>Download de oude gegevens</button><button type="button" class="knop-stil" data-mb-kapot-weg>Gooi ze weg</button></p></div>`;
  return '';
}

function momentHtml(x, nu) {
  const gedaan = staat.gedaan.includes(x.sleutel);
  const [, m, d] = x.datum.split('-').map(Number);
  const dagen = dagenTot(x.datum, nu);
  const wanneer = dagen <= 0 ? 'Vandaag' : dagen === 1 ? 'Morgen' : dagen < 32 ? `Over ${dagen} dagen` : datumTekst(x.datum);
  const id = `mb-g-${x.sleutel.replace(/[^\w-]/g, '-')}`;
  return `<li class="mb-moment s${x.stap}${gedaan ? ' gedaan' : ''}">
<div class="mb-datum" aria-hidden="true"><b>${d}</b><span>${KORT[m - 1]}</span></div>
<div class="mb-inhoud">
<p class="mb-meta"><span class="mb-stap">${x.eigen ? 'Zelf toegevoegd' : STAP[x.stap]}</span> <span class="mb-wanneer">${wanneer}</span></p>
<h4>${esc(x.titel)}</h4>
<p>${esc(x.tekst)}</p>
<div class="mb-knoppen"><a class="knop-licht" href="${esc(x.url)}">${esc(x.knop)} →</a><a class="knop-stil" href="${esc(googleAgendaUrl(x, location.origin))}" target="_blank" rel="noopener">In Google Agenda<span class="skip"> (opent nieuw venster)</span></a>
<label class="mb-gedaan" for="${id}"><input type="checkbox" id="${id}" data-gedaan="${esc(x.sleutel)}"${gedaan ? ' checked' : ''}> Gedaan</label>${x.eigen ? `<button type="button" class="knop-stil" data-eigen-weg="${esc(x.id)}">Verwijder<span class="skip"> ${esc(x.titel)}</span></button>` : ''}</div>
</div></li>`;
}

const lijstNu = (nu = new Date()) => momenten(staat.profiel, nu, staat.eigen);

// Bovenaan: wat is Mijn Buddy, wat is de eerste datum, en hoe werkt het
function startHtml() {
  const nu = new Date();
  const eerst = lijstNu(nu).find((x) => !staat.gedaan.includes(x.sleutel));
  const dagen = eerst ? dagenTot(eerst.datum, nu) : 0;
  const [, m, d] = eerst ? eerst.datum.split('-').map(Number) : [];
  return `${eerst ? `<div class="mb-eerst s${eerst.stap}"><div class="mb-datum" aria-hidden="true"><b>${d}</b><span>${KORT[m - 1]}</span></div><div><h2 class="mb-eerst-label">Je eerste datum: ${dagen <= 0 ? 'vandaag' : dagen === 1 ? 'morgen' : `over ${dagen} dagen`}</h2><p class="mb-eerst-titel">${esc(eerst.titel)}</p><a class="knop" href="${esc(eerst.url)}">${esc(eerst.knop)}</a></div></div>` : '<div class="mb-eerst s1"><p class="mb-eerst-titel">Alles gedaan. Mooi zo!</p></div>'}
<ol class="mb-zo" aria-label="Zo werkt Mijn Buddy"><li><a href="#mb-p-kop"><span class="mb-nr" aria-hidden="true">1</span>Klik aan wat bij je past</a></li><li><a href="#mb-tl-kop"><span class="mb-nr" aria-hidden="true">2</span>Zie jouw datums</a></li><li><a href="#mb-a-kop"><span class="mb-nr" aria-hidden="true">3</span>Zet ze in je agenda</a></li></ol>`;
}

function tijdlijnHtml() {
  const nu = new Date();
  const lijst = lijstNu(nu);
  const open = lijst.filter((x) => !staat.gedaan.includes(x.sleutel));
  const perMaand = new Map();
  for (const x of lijst) {
    const k = x.datum.slice(0, 7);
    if (!perMaand.has(k)) perMaand.set(k, []);
    perMaand.get(k).push(x);
  }
  const maand = ([k, xs]) => `<section class="mb-maand" aria-labelledby="mb-m-${k}"><h3 id="mb-m-${k}">${maandTekst(`${k}-01`)}</h3><ul>${xs.map((x) => momentHtml(x, nu)).join('')}</ul></section>`;
  // Eerst de komende datums; de rest van het jaar één tik verder
  const maanden = [...perMaand];
  let n = 0;
  let tot = 0;
  while (tot < maanden.length && n < 3) n += maanden[tot++][1].length;
  const later = maanden.slice(tot);
  return `<div class="mb-tl-kop"><h2 id="mb-tl-kop"><span class="mb-nr" aria-hidden="true">2</span> Jouw datums, 12 maanden vooruit</h2><p class="mb-teller" role="status">${lijst.length} datums · ${lijst.length - open.length} gedaan</p></div>
${maanden.slice(0, tot).map(maand).join('')}
${later.length ? `<details class="mb-later"${restOpen ? ' open' : ''}><summary>Toon ook de ${lijst.length - n} datums daarna</summary>${later.map(maand).join('')}</details>` : ''}
${staat.profiel.toeslag ? '<p class="mb-tip"><strong>Altijd:</strong> verandert je inkomen, huur of gezin? Geef het binnen 4 weken door bij Mijn toeslagen. Zo hoef je achteraf niets terug te betalen.</p>' : ''}`;
}

function render() {
  const radar = radarLijst();
  app.innerHTML = `<div data-mb-melding>${meldingHtml()}</div><div class="mb"><section class="mb-start" aria-label="Je eerste datum en hoe het werkt" data-mb-start>${startHtml()}</section>${radar ? radarHtml(radar) : ''}
<section class="mb-blok mb-profiel" aria-labelledby="mb-p-kop">
<h2 id="mb-p-kop"><span class="mb-nr" aria-hidden="true">1</span> Wat past bij jou?</h2>
<p class="hint">Overslaan mag altijd. Wat je invult, blijft op dit apparaat.</p>
<form data-mb-form novalidate>
${keuze('huurt', 'Huur je je woning?')}
${keuze('toeslag', 'Krijg je nu toeslag?', 'Zorgtoeslag, huurtoeslag, kindgebonden budget of kinderopvangtoeslag.')}
${keuze('wisselend', 'Wisselt je inkomen?', 'Bijvoorbeeld als zzp’er, met een flexcontract of wisselende uren.')}
${kinderenHtml()}
${contractenHtml()}
</form>
</section>
<section class="mb-blok mb-tijdlijn" aria-labelledby="mb-tl-kop" data-mb-tijdlijn>${tijdlijnHtml()}</section>
<section class="mb-blok mb-acties" aria-labelledby="mb-a-kop">
<h2 id="mb-a-kop"><span class="mb-nr" aria-hidden="true">3</span> Zet het in je agenda</h2>
<p>Je krijgt één bestand met al je datums. Open het, dan zet je telefoon of computer ze in je agenda. Je agenda waarschuwt je op de dag zelf. In Google Agenda kies je Instellingen, Importeren.</p>
<p class="mb-knoppen"><button type="button" class="knop" data-mb-ics>Alles in mijn agenda (.ics)</button></p>
<p>Liever een mail? Meld je aan voor <a href="/herinneringen/">herinneringen per e-mail</a> op de vaste momenten van het jaar.</p>
<p>Papieren bewaren? Zet ze versleuteld in je <a href="/documentenkluis/">documentenkluis</a>.</p>
<details class="mb-meer"><summary>Kopie maken, terugzetten of wissen</summary>
<p>Mijn Buddy staat alleen in deze browser. Nieuwe telefoon? Maak hier een kopie, stuur het bestand naar jezelf en zet het daar terug. Je Radar-lijst en je documentenkluis zitten er niet in.</p>
<p class="mb-knoppen"><button type="button" class="knop-licht" data-mb-export>Bewaar als bestand</button>
<label class="knop-licht" style="cursor:pointer">Zet bestand terug<input type="file" accept="application/json,.json" data-mb-import hidden></label>
<button type="button" class="knop-stil" data-mb-wis>Wis alles</button></p>
</details>
<p class="privacy-noot">Wat je hier invult, blijft op dit apparaat. Wij ontvangen niets.</p>
<p class="formulier-status" data-mb-status role="status" aria-live="polite"></p>
</section>
${radar ? '' : radarHtml(null)}
${overzicht() ? deelBlok() : ''}
</div>`;
}

const status = (t) => {
  const el = app.querySelector('[data-mb-status]');
  if (el) el.textContent = t;
};
// Alleen vervangen als de melding verandert, anders leest een schermlezer hem steeds opnieuw voor
const toonMelding = () => {
  const el = app.querySelector('[data-mb-melding]');
  const nieuw = meldingHtml();
  if (el.dataset.soort !== toestand || !nieuw !== !el.innerHTML) { el.innerHTML = nieuw; el.dataset.soort = toestand; }
};
// Klik je vanuit een tekstveld meteen op een knop of vinkje, dan verandert het veld terwijl de muisknop nog ingedrukt is.
// Zouden we dan al opnieuw tekenen, dan verdwijnt het vinkje onder je muis en gaat je klik verloren. Dus wachten tot je loslaat.
let ingedrukt = false, uitgesteld = false;
const tijdlijn = () => {
  if (ingedrukt) { uitgesteld = true; return; }
  uitgesteld = false;
  const focus = document.activeElement?.id;
  app.querySelector('[data-mb-start]').innerHTML = startHtml();
  app.querySelector('[data-mb-tijdlijn]').innerHTML = tijdlijnHtml();
  toonMelding();
  if (focus && document.activeElement?.id !== focus) document.getElementById(focus)?.focus();
};

if (app) {
  render();
  if (ingevuld()) meet('terug');
  app.addEventListener('toggle', (e) => { if (e.target.matches('.mb-later')) restOpen = e.target.open; }, true);
  // Verandert Mijn Buddy in een ander tabblad (een datum uit BriefBuddy), dan hier ook. Anders overschrijven we die.
  window.addEventListener('storage', (e) => { if (e.key === SLEUTEL && e.newValue) { ({ staat, toestand } = lees()); render(); } });

  app.addEventListener('change', (e) => {
    const t = e.target;
    const p = staat.profiel;
    if (t.matches('input[type=radio]')) p[t.name] = t.value === 'null' ? null : t.value === 'true';
    else if (t.dataset.kind !== undefined) p.kinderen[Number(t.dataset.kind)].geboren = t.value;
    else if (t.dataset.kindnaam !== undefined) p.kinderen[Number(t.dataset.kindnaam)].naam = t.value.slice(0, 30);
    else if (t.dataset.contract) p.contracten[t.dataset.contract] = t.value;
    else if (t.dataset.gedaan) {
      t.focus({ preventScroll: true }); // Safari geeft een aangeklikt vinkje zelf geen focus: dan raakt een schermlezer zijn plek kwijt bij het hertekenen
      if (t.checked) meet('afgevinkt');
      staat.gedaan = t.checked ? [...new Set([...staat.gedaan, t.dataset.gedaan])] : staat.gedaan.filter((x) => x !== t.dataset.gedaan);
    } else if (t.matches('[data-mb-import]') && t.files?.[0]) {
      t.files[0].text().then((tekst) => {
        try {
          const d = JSON.parse(tekst);
          if (!isBuddy(d)) throw new Error('geen Mijn Buddy');
          if (ingevuld() && !window.confirm('Wat nu in Mijn Buddy staat, wordt vervangen door je bestand. Doorgaan?')) return;
          staat = schoon(d);
          bewaar();
          render();
          status(toestand === 'goed' ? 'Je bestand is teruggezet.' : 'Je bestand is geopend, maar je browser bewaart het niet.');
        } catch {
          status('Dit bestand kan Mijn Buddy niet lezen. Er is niets veranderd. Kies een bestand dat je met “Bewaar als bestand” hebt gemaakt.');
        }
      });
      return;
    } else return;
    if (!t.dataset.gedaan) meet('begonnen');
    staat.profiel = schoonProfiel(p);
    bewaar();
    tijdlijn();
    if (t.matches('input[type=radio]') && !uitRadar(radarLijst())) app.querySelector('[data-mb-radar]')?.remove();
  });

  app.addEventListener('mousedown', () => { ingedrukt = true; });
  app.addEventListener('click', () => { ingedrukt = false; }, true); // de klik is aangekomen: vanaf nu direct tekenen
  window.addEventListener('mouseup', () => setTimeout(() => {
    ingedrukt = false;
    if (uitgesteld) tijdlijn();
  }));

  app.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-deel-maak]')) { toonDelen(t.closest('[data-delen]'), overzicht().antwoorden); return; }
    if (t.matches('[data-kind-erbij]')) {
      staat.profiel.kinderen.push({ geboren: '', naam: '' });
      bewaar();
      render();
      document.getElementById(`mb-kind-${staat.profiel.kinderen.length - 1}`)?.focus();
    } else if (t.dataset.kindWeg !== undefined) {
      staat.profiel.kinderen.splice(Number(t.dataset.kindWeg), 1);
      bewaar();
      render();
      app.querySelector('[data-kind-erbij]')?.focus();
    } else if (t.matches('[data-mb-ics]')) {
      meet('agenda');
      const lijst = lijstNu().filter((x) => !staat.gedaan.includes(x.sleutel));
      download('mijn-buddy.ics', ics(lijst, { basis: location.origin }), 'text/calendar;charset=utf-8');
      status(`${lijst.length} datums in het agendabestand. Open het om ze in je agenda te zetten.`);
    } else if (t.matches('[data-mb-export]')) {
      download('mijn-buddy.json', JSON.stringify({ versie: 1, gemaakt: new Date().toISOString(), ...staat }, null, 2), 'application/json');
      status('Het bestand staat in je downloads.');
    } else if (t.matches('[data-mb-radar]')) {
      Object.assign(staat.profiel, uitRadar(radarLijst()) || {});
      staat.profiel = schoonProfiel(staat.profiel);
      bewaar();
      render();
      status('Overgenomen uit je Radar-lijst.');
      (document.getElementById('mb-kind-0') || app.querySelector('#mb-p-kop')).scrollIntoView({ block: 'center' });
      document.getElementById('mb-kind-0')?.focus();
    } else if (t.dataset.eigenWeg) {
      const titel = staat.eigen.find((x) => x.id === t.dataset.eigenWeg)?.titel || '';
      staat.eigen = staat.eigen.filter((x) => x.id !== t.dataset.eigenWeg);
      bewaar();
      tijdlijn();
      status(`Verwijderd: ${titel}`);
      const kop = app.querySelector('#mb-tl-kop');
      kop.tabIndex = -1;
      kop.focus();
    } else if (t.matches('[data-mb-kapot]')) {
      try { download('mijn-buddy-oud.txt', localStorage.getItem(KAPOT) || '', 'text/plain'); } catch { /* opslag uit */ }
    } else if (t.matches('[data-mb-kapot-weg]')) {
      if (!window.confirm('De oude, onleesbare gegevens worden gewist. Doorgaan?')) return;
      try { localStorage.removeItem(KAPOT); } catch { /* opslag uit */ }
      toonMelding();
    } else if (t.matches('[data-mb-wis]')) {
      if (!window.confirm('Alles wat je in Mijn Buddy hebt ingevuld, wordt gewist. Doorgaan?')) return;
      staat = leeg();
      try {
        localStorage.removeItem(SLEUTEL);
        localStorage.removeItem(KAPOT);
      } catch {
        /* opslag uit */
      }
      render();
      status('Alles is gewist.');
    }
  });
}
