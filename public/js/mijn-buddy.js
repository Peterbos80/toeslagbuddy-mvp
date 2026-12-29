// Mijn Buddy: je geldmomenten op één rij en in je eigen agenda.
// Alles blijft op dit apparaat (localStorage); geen account, geen server.
import { momenten, ics, googleAgendaUrl, schoonProfiel, datumTekst, maandTekst, dagenTot, PROFIEL_LEEG } from './buddy.js';

const SLEUTEL = 'toeslagbuddy-buddy-v1';
const app = document.querySelector('[data-mijn-buddy]');
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const STAP = { 1: 'Krijg wat je toekomt', 2: 'Betaal niets terug', 3: 'Vaste lasten omlaag' };
const KORT = ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'];

function lees() {
  try {
    const d = JSON.parse(localStorage.getItem(SLEUTEL) || 'null');
    return { profiel: schoonProfiel(d?.profiel || PROFIEL_LEEG), gedaan: Array.isArray(d?.gedaan) ? d.gedaan.filter((x) => typeof x === 'string').slice(0, 500) : [] };
  } catch {
    return { profiel: schoonProfiel(PROFIEL_LEEG), gedaan: [] };
  }
}
let staat = lees();
let opslagWerkt = true;
function bewaar() {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify({ versie: 1, bijgewerkt: new Date().toISOString(), ...staat }));
    opslagWerkt = true;
  } catch {
    opslagWerkt = false;
  }
}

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
function radarHtml() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem('toeslagbuddy-radar-v1') || 'null'); } catch { /* opslag uit */ }
  if (!d?.antwoorden || !Array.isArray(d.ids)) return `<section class="naar-radar"><h2>Weet je al alles waar je recht op hebt?</h2><p>De ToeslagenRadar zoekt het in zes korte stappen op. Bewaar je lijst, dan zie je hem hier terug.</p><p><a class="knop-licht" href="/toeslagenradar/">Start de ToeslagenRadar</a></p></section>`;
  const klaar = Array.isArray(d.gedaan) ? d.gedaan : [];
  const open = d.ids.filter((x) => !klaar.includes(x)).length;
  const datum = /^\d{4}-\d{2}-\d{2}/.test(d.datum) ? datumTekst(d.datum.slice(0, 10)) : '';
  return `<section class="naar-radar"><h2>Je lijst van de ToeslagenRadar</h2><p>${open ? `Nog <strong>${open}</strong> ${open === 1 ? 'ding' : 'dingen'} te bekijken of te regelen.` : 'Je hebt alles afgevinkt. Doe de check opnieuw als er iets verandert.'}${datum ? ` Bewaard op ${esc(datum)}.` : ''}</p><p><a class="knop-licht" href="/toeslagenradar/">Open mijn lijst</a></p></section>`;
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
<p class="mb-meta"><span class="mb-stap">Stap ${x.stap} · ${STAP[x.stap]}</span> <span class="mb-wanneer">${wanneer}</span></p>
<h4>${esc(x.titel)}</h4>
<p>${esc(x.tekst)}</p>
<div class="mb-knoppen"><a class="knop-licht" href="${x.url}">${esc(x.knop)} →</a><a class="knop-stil" href="${esc(googleAgendaUrl(x, location.origin))}" target="_blank" rel="noopener">In Google Agenda<span class="skip"> (opent nieuw venster)</span></a>
<label class="mb-gedaan" for="${id}"><input type="checkbox" id="${id}" data-gedaan="${esc(x.sleutel)}"${gedaan ? ' checked' : ''}> Gedaan</label></div>
</div></li>`;
}

function tijdlijnHtml() {
  const nu = new Date();
  const lijst = momenten(staat.profiel, nu);
  const open = lijst.filter((x) => !staat.gedaan.includes(x.sleutel));
  const eerst = open[0];
  const perMaand = new Map();
  for (const x of lijst) {
    const k = x.datum.slice(0, 7);
    if (!perMaand.has(k)) perMaand.set(k, []);
    perMaand.get(k).push(x);
  }
  const dagen = eerst ? dagenTot(eerst.datum, nu) : 0;
  return `<div class="mb-tl-kop"><h2 id="mb-tl-kop"><span class="mb-nr" aria-hidden="true">2</span> Jouw momenten, de komende 12 maanden</h2><p class="mb-teller" role="status">${lijst.length} momenten · ${lijst.length - open.length} gedaan</p></div>
${eerst ? `<div class="mb-eerst s${eerst.stap}"><p class="mb-eerst-label">Eerstvolgend · ${dagen <= 0 ? 'vandaag' : dagen === 1 ? 'morgen' : `over ${dagen} dagen`}</p><p class="mb-eerst-titel">${esc(eerst.titel)}</p><a class="knop" href="${eerst.url}">${esc(eerst.knop)}</a></div>` : '<p class="mb-leeg">Alles gedaan. Mooi zo!</p>'}
${[...perMaand].map(([k, xs]) => `<section class="mb-maand" aria-labelledby="mb-m-${k}"><h3 id="mb-m-${k}">${maandTekst(`${k}-01`)}</h3><ul>${xs.map((x) => momentHtml(x, nu)).join('')}</ul></section>`).join('')}
${staat.profiel.toeslag ? '<p class="mb-tip"><strong>Altijd:</strong> verandert je inkomen, huur of gezin? Geef het binnen 4 weken door bij Mijn toeslagen. Zo hoef je achteraf niets terug te betalen.</p>' : ''}`;
}

function render() {
  app.innerHTML = `${radarHtml()}<div class="mb">
<section class="mb-blok mb-profiel" aria-labelledby="mb-p-kop">
<h2 id="mb-p-kop"><span class="mb-nr" aria-hidden="true">1</span> Wat past bij jou?</h2>
<p class="hint">Overslaan mag altijd. Je momenten worden meteen bijgewerkt.</p>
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
<p>Download alle momenten in één keer. Open het bestand en je agenda zet ze erin: Outlook, de agenda op je iPhone of Mac, en Google Agenda (via Instellingen, Importeren).</p>
<p class="mb-knoppen"><button type="button" class="knop" data-mb-ics>Alles in mijn agenda (.ics)</button></p>
<p>Liever een mail? Meld je aan voor <a href="/herinneringen/">herinneringen per e-mail</a> op de vaste momenten van het jaar.</p>
<p>Papieren bewaren? Zet ze versleuteld in je <a href="/documentenkluis/">documentenkluis</a>.</p>
<details class="mb-meer"><summary>Bewaren, verhuizen of wissen</summary>
<p>Mijn Buddy staat alleen in deze browser. Maak een kopie om het op een ander apparaat te openen.</p>
<p class="mb-knoppen"><button type="button" class="knop-licht" data-mb-export>Bewaar als bestand</button>
<label class="knop-licht" style="cursor:pointer">Zet bestand terug<input type="file" accept="application/json,.json" data-mb-import hidden></label>
<button type="button" class="knop-stil" data-mb-wis>Wis alles</button></p>
</details>
<p class="privacy-noot">Wat je hier invult, blijft op dit apparaat. Wij ontvangen niets.</p>
<p class="formulier-status" data-mb-status role="status" aria-live="polite"></p>
</section>
</div>`;
}

const status = (t) => {
  const el = app.querySelector('[data-mb-status]');
  if (el) el.textContent = t;
};
const tijdlijn = () => {
  app.querySelector('[data-mb-tijdlijn]').innerHTML = tijdlijnHtml();
  if (!opslagWerkt) status('Let op: je browser bewaart niets (privévenster?). Wat je invult, is weg als je de pagina sluit.');
};

if (app) {
  render();

  app.addEventListener('change', (e) => {
    const t = e.target;
    const p = staat.profiel;
    if (t.matches('input[type=radio]')) p[t.name] = t.value === 'null' ? null : t.value === 'true';
    else if (t.dataset.kind !== undefined) p.kinderen[Number(t.dataset.kind)].geboren = t.value;
    else if (t.dataset.kindnaam !== undefined) p.kinderen[Number(t.dataset.kindnaam)].naam = t.value.slice(0, 30);
    else if (t.dataset.contract) p.contracten[t.dataset.contract] = t.value;
    else if (t.dataset.gedaan) {
      staat.gedaan = t.checked ? [...new Set([...staat.gedaan, t.dataset.gedaan])] : staat.gedaan.filter((x) => x !== t.dataset.gedaan);
    } else if (t.matches('[data-mb-import]') && t.files?.[0]) {
      t.files[0].text().then((tekst) => {
        try {
          const d = JSON.parse(tekst);
          staat = { profiel: schoonProfiel(d.profiel), gedaan: Array.isArray(d.gedaan) ? d.gedaan.filter((x) => typeof x === 'string').slice(0, 500) : [] };
          bewaar();
          render();
          status('Je bestand is teruggezet.');
        } catch {
          status('Dit bestand kan Mijn Buddy niet lezen. Kies een bestand dat je met “Bewaar als bestand” hebt gemaakt.');
        }
      });
      return;
    } else return;
    staat.profiel = schoonProfiel(p);
    bewaar();
    const focus = document.activeElement?.id;
    tijdlijn();
    if (focus) document.getElementById(focus)?.focus();
  });

  app.addEventListener('click', (e) => {
    const t = e.target.closest('button');
    if (!t) return;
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
      const lijst = momenten(staat.profiel).filter((x) => !staat.gedaan.includes(x.sleutel));
      download('mijn-buddy.ics', ics(lijst, { basis: location.origin }), 'text/calendar;charset=utf-8');
      status(`${lijst.length} momenten in het agendabestand. Open het om ze in je agenda te zetten.`);
    } else if (t.matches('[data-mb-export]')) {
      download('mijn-buddy.json', JSON.stringify({ versie: 1, gemaakt: new Date().toISOString(), ...staat }, null, 2), 'application/json');
      status('Het bestand staat in je downloads.');
    } else if (t.matches('[data-mb-wis]')) {
      if (!window.confirm('Alles wat je in Mijn Buddy hebt ingevuld, wordt gewist. Doorgaan?')) return;
      staat = { profiel: schoonProfiel(PROFIEL_LEEG), gedaan: [] };
      try {
        localStorage.removeItem(SLEUTEL);
      } catch {
        /* opslag uit */
      }
      render();
      status('Alles is gewist.');
    }
  });
}
