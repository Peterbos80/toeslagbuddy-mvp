// Voor hulpverleners: één cliënt of een hele lijst controleren. Alles gebeurt
// lokaal in de browser. Na 'Volgende cliënt' komt de cliënt in dezelfde lijst als
// een lijst uit Excel, met totalen en een actielijst om te downloaden.
import { MAX_BYTES, rijenAlsCsv, leesCsvVeilig, importMeldingen as meldingenVan, checkLijst, checkClient, actielijstCsv, oordeel, acties, vergelijking, dossiernotitie, controlemomenten, elfproef, VOORBEELD_CSV, KOLOMMEN } from './pro.js';
import { euro } from './toeslagen.js';
import { ics } from './buddy.js';
import { esc, getal, meldFouten, naarKop } from './hulp-gedeeld.js';

const $ = (s) => document.querySelector(s);
const invoer = $('#pro-invoer');
const uit = $('#pro-uitkomst');
const een = $('#hv-een');
const uitEen = $('#hv-uitkomst');
const kiesJaar = $('#hv-jaar');
const jaar = () => Number(kiesJaar.value);
let rijen = []; // de cliënten in de lijst; alleen in het geheugen van deze pagina
let laatste = null;
let meldingen = '';
let huidig = null; // de cliënt die nu op het scherm staat

function download(naam, inhoud, type) {
  const url = URL.createObjectURL(new Blob([inhoud], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: naam });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

// Print alleen de uitkomst, niet de hele pagina
function print(wat) {
  document.body.dataset.print = wat;
  window.print();
  delete document.body.dataset.print;
}

// ── Eén cliënt of een lijst ──
function toon(soort) {
  document.querySelectorAll('[data-hv]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.hv === soort)));
  een.hidden = soort !== 'een';
  $('#hv-lijst').hidden = soort !== 'lijst';
}
document.querySelectorAll('[data-hv]').forEach((b) => b.addEventListener('click', () => toon(b.dataset.hv)));
if (location.hash === '#lijst') toon('lijst');
// De knoppen bovenaan: kies de controle en ga erheen; het voorbeeld staat meteen klaar
document.querySelectorAll('[data-hv-start], a[href="#lijst"]').forEach((a) => a.addEventListener('click', (e) => {
  e.preventDefault();
  const wat = a.dataset.hvStart || 'lijst';
  toon(wat === 'een' ? 'een' : 'lijst');
  if (wat === 'voorbeeld') $('#pro-voorbeeld').click();
  else { $('#check').scrollIntoView({ block: 'start' }); $(wat === 'een' ? '#hv-leeftijd' : '#pro-kies').focus({ preventScroll: true }); }
}));

const huurAan = () => { $('[data-hv-huur]').hidden = een.elements.huurt.value !== 'ja'; };
een.addEventListener('change', huurAan);
huurAan();

// Tel alleen dát iemand de controle gebruikt, elk hoogstens één keer per bezoek. Nooit aantallen, uitkomsten of iets uit een
// lijst (staat zo in de privacyverklaring). Op deze pagina draait geen teller van een ander, alleen die van ons.
const geteld = new Set();
const tel = (naam) => {
  if (geteld.has(naam)) return;
  geteld.add(naam);
  try { window.goatcounter?.count({ path: naam, title: 'Hulpverleners', event: true }); } catch { /* tellen mag nooit de controle breken */ }
};

const nieuwNummer = () => {
  let n = rijen.length + 1;
  while (rijen.some((r) => r.clientnr === `Cliënt ${n}`)) n++;
  return `Cliënt ${n}`;
};

function leesFormulier() {
  const v = Object.fromEntries(new FormData(een));
  const huurt = v.huurt === 'ja';
  const kinderen = String(v.kinderen || '').match(/\d+/g) || [];
  const minimaal = v.partner === 'ja' ? 2 : 1;
  const volwassenen = huurt ? Math.max(minimaal, getal(v.volwassenen) || 1) : minimaal;
  const rij = { clientnr: String(v.clientnr || '').trim() || nieuwNummer(), leeftijd: v.leeftijd, partner: v.partner, inkomen: v.inkomen, vermogen: v.vermogen, huurt: v.huurt };
  if (huurt) Object.assign(rij, { kale_huur: v.kale_huur, personen: String(volwassenen + kinderen.length), volwassenen: String(volwassenen), inkomen_medebewoners: v.inkomen_medebewoners, aow: v.aow });
  Object.assign(rij, { kinderen: kinderen.join('/'), voorschot_zorgtoeslag: v.voorschot_zorgtoeslag, voorschot_huurtoeslag: v.voorschot_huurtoeslag, voorschot_kgb: v.voorschot_kgb, langdurig_laag_inkomen: v.langdurig_laag_inkomen });
  const fouten = {};
  const leeftijd = getal(v.leeftijd);
  if (leeftijd === null || leeftijd < 0 || leeftijd > 120) fouten.leeftijd = 'Vul de leeftijd van je cliënt in.';
  if (getal(v.inkomen) === null || getal(v.inkomen) < 0) fouten.inkomen = 'Vul het verwachte inkomen per jaar in. Geen inkomen? Vul 0 in.';
  if (huurt && !(getal(v.kale_huur) > 0)) fouten.kale_huur = 'Vul de kale huur per maand in.';
  for (const [k, naam] of [['vermogen', 'het vermogen'], ['inkomen_medebewoners', 'het inkomen van andere bewoners'], ['voorschot_zorgtoeslag', 'de zorgtoeslag'], ['voorschot_huurtoeslag', 'de huurtoeslag'], ['voorschot_kgb', 'het kindgebonden budget']]) {
    if (String(v[k] || '').trim() && (getal(v[k]) === null || getal(v[k]) < 0)) fouten[k] = `Vul bij ${naam} een bedrag in.`;
  }
  if (elfproef(rij.clientnr)) fouten.clientnr = 'Dit nummer lijkt op een BSN. Gebruik een eigen cliëntnummer.';
  return { rij, fouten };
}

een.addEventListener('submit', (e) => {
  e.preventDefault();
  const { rij, fouten } = leesFormulier();
  const foutvak = $('[data-hv-fout]');
  foutvak.innerHTML = '';
  if (fouten.clientnr) $('.hv-meer').open = true;
  if (meldFouten(een, foutvak, fouten)) return;
  huidig = { rij, uitkomst: checkClient(rij, { jaar: jaar() }) };
  toonClient();
  tel('hulpverleners-een');
});

function toonClient() {
  const c = huidig.uitkomst;
  const o = oordeel(c);
  const notitie = dossiernotitie(huidig.rij, c);
  uitEen.innerHTML = `<section class="hv-antwoord hv-${o.soort}" aria-labelledby="hv-kop">
<h3 id="hv-kop" data-kop tabindex="-1">${esc(o.kop)}</h3>
<p class="hv-groot">${esc(o.tekst)}</p>
${vergelijkTabel(c)}
${puntenHtml(c)}
<div class="hv-dossier"><h4>Voor het dossier</h4><textarea id="hv-notitie" rows="9" readonly aria-label="Notitie voor het dossier">${esc(notitie)}</textarea><pre class="hv-print">${esc(notitie)}</pre>
<div class="pro-knoppen geen-print"><button type="button" class="knop" data-hv-kopieer>Kopieer de notitie</button><button type="button" class="knop-licht" data-hv-print>Printen of PDF</button><button type="button" class="knop-licht" data-hv-volgende>Volgende cliënt</button></div>
<p class="hint geen-print">Met ‘Volgende cliënt’ bewaar je deze uitkomst in een lijst op dit scherm. Die lijst kun je straks downloaden.</p></div>
</section>`;
  uitEen.querySelector('[data-hv-kopieer]').addEventListener('click', async (e) => {
    const vak = $('#hv-notitie');
    try {
      await navigator.clipboard.writeText(vak.value);
      e.target.textContent = 'Gekopieerd ✓';
    } catch {
      vak.focus();
      vak.select();
      e.target.textContent = 'Geselecteerd: kopieer met Ctrl+C';
    }
  });
  uitEen.querySelector('[data-hv-print]').addEventListener('click', () => print('client'));
  uitEen.querySelector('[data-hv-volgende]').addEventListener('click', () => {
    rijen = rijen.filter((r) => r.clientnr !== huidig.rij.clientnr).concat(huidig.rij);
    huidig = null;
    uitEen.innerHTML = '';
    meldingen = '';
    toonLijst();
    een.reset();
    huurAan();
    een.elements.leeftijd.focus();
    een.scrollIntoView({ block: 'start' });
  });
  naarKop(uitEen);
}

// ── Een hele lijst ──
$('#pro-kies')?.addEventListener('click', () => $('#pro-bestand').click());
$('#pro-bestand')?.addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = ''; // hetzelfde bestand opnieuw kiezen moet ook werken
  if (/\.xlsx$/i.test(f.name) && f.size <= MAX_BYTES) {
    try {
      const { leesXlsx } = await import('./xlsx.js');
      invoer.value = rijenAlsCsv(await leesXlsx(await f.arrayBuffer()));
    } catch {
      uit.innerHTML = '<p class="melding" data-pro-import role="alert">We kunnen dit Excel-bestand niet lezen. Kopieer de rijen in Excel en plak ze hierboven, of sla het bestand op als CSV.</p>';
      return;
    }
  } else invoer.value = await f.text();
  controleer();
});
$('#pro-voorbeeld')?.addEventListener('click', () => {
  invoer.value = VOORBEELD_CSV;
  controleer();
});
$('#pro-sjabloon')?.addEventListener('click', () =>
  download('toeslagbuddy-lijst.csv', '\ufeff' + KOLOMMEN.map(([k]) => k).join(';') + '\r\n', 'text/csv;charset=utf-8'),
);
$('#pro-controleer')?.addEventListener('click', controleer);
kiesJaar.addEventListener('change', () => {
  if (huidig) {
    huidig.uitkomst = checkClient(huidig.rij, { jaar: jaar() });
    toonClient();
  }
  if (rijen.length) toonLijst();
});
$('[data-hv-agenda]')?.addEventListener('click', () => download('controles-toeslagen.ics', ics(controlemomenten()), 'text/calendar;charset=utf-8'));

const LABEL = {
  gemist: ['Niet aangevraagd', 'badge-groen'],
  'te-laag': ['Te laag', 'badge-groen'],
  terugbetaling: ['Te hoog', 'badge-rood'],
  vermogen: ['Vermogen', 'badge-geel'],
  leeftijd: ['Verandering', 'badge-geel'],
  gemeente: ['Gemeente', 'badge-blauw'],
  info: ['Controleren', 'badge-grijs'],
};

function vergelijkTabel(c) {
  return `<div class="tabel-scroll" tabindex="0" role="region" aria-label="Nu en recht per maand"><table class="hv-tabel"><thead><tr><th scope="col">Per maand</th><th scope="col">Krijgt nu</th><th scope="col">Recht op</th><th scope="col">Verschil</th></tr></thead><tbody>${vergelijking(c)
    .map((v) => {
      const d = v.recht - v.nu;
      const klein = Math.abs(d) <= 10;
      return `<tr><th scope="row">${v.naam}</th><td>${euro(v.nu)}</td><td>${euro(v.recht)}</td><td class="${klein ? '' : d > 0 ? 'hv-plus' : 'hv-min'}">${klein ? 'Klopt' : `${d > 0 ? '+' : '−'} ${euro(Math.abs(d))}`}</td></tr>`;
    })
    .join('')}</tbody></table></div>`;
}

// Eerst wat er moet gebeuren; tips staan er kleiner onder
function puntenHtml(c) {
  const doen = acties(c);
  const tips = c.signalen.filter((s) => s.prioriteit > 2);
  const badge = (s) => `<span class="badge ${LABEL[s.soort][1]}">${LABEL[s.soort][0]}</span>`;
  return `${doen.length ? `<h4>Wat moet er gebeuren?</h4><ul class="signalen">${doen.map((a) => `<li>${badge(a)} <strong>${esc(a.doen)}</strong>${a.redenen.map((r) => `<span class="hv-reden">${esc(r)}</span>`).join('')}</li>`).join('')}</ul>` : ''}${tips.length ? `<details class="hv-tips"><summary>Kijk ook naar (${tips.length})</summary><ul class="signalen">${tips.map((s) => `<li>${badge(s)} ${esc(s.tekst)}</li>`).join('')}</ul></details>` : ''}`;
}

// Meldingen van het privacyfilter en de invoercontrole (leesCsvVeilig), als tekst
function importMeldingen(r) {
  const regels = meldingenVan(r);
  return regels.length ? `<div class="melding" data-pro-import role="status"><ul>${regels.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>` : '';
}

const isVoorbeeld = () => invoer.value.trim() === VOORBEELD_CSV.trim();
function controleer() {
  const r = leesCsvVeilig(invoer.value);
  if (r.fout) {
    uit.innerHTML = `<p class="melding" data-pro-import role="alert">${esc(r.fout)}</p>`;
    return;
  }
  if (!r.rijen.length) {
    uit.innerHTML = `${importMeldingen(r)}<p class="melding">Plak eerst je lijst, of bekijk het voorbeeld.</p>`;
    return;
  }
  rijen = r.rijen;
  tel(isVoorbeeld() ? 'hulpverleners-voorbeeld' : 'hulpverleners-lijst');
  meldingen = importMeldingen(r);
  toonLijst();
  uit.scrollIntoView({ block: 'start' });
}

function toonLijst() {
  laatste = checkLijst(rijen, { jaar: jaar() });
  render();
}

function render() {
  const { clienten, totaal } = laatste;
  const alleenActie = $('#pro-filter')?.checked ?? true;
  const lijst = alleenActie ? clienten.filter((c) => c.signalen.some((s) => s.prioriteit <= 2)) : clienten;
  uit.innerHTML = `<h3 class="hv-lijstkop">Je lijst, toeslagen ${jaar()}</h3>${meldingen}
<div class="tegels">
  <div class="tegel"><span>Cliënten gecontroleerd</span><strong>${totaal.aantal}</strong></div>
  <div class="tegel"><span>Hier moet je iets doen</span><strong>${totaal.metActie}</strong></div>
  <div class="tegel groen"><span>Mist waarschijnlijk, per jaar</span><strong>${euro(totaal.gemistPerJaar)}</strong></div>
  <div class="tegel rood"><span>Krijgt te veel, per jaar</span><strong>${euro(totaal.risicoPerJaar)}</strong></div>
</div>
<div class="pro-knoppen geen-print">
  <label class="vinkje-inline"><input type="checkbox" id="pro-filter"${alleenActie ? ' checked' : ''}> Alleen cliënten waar ik iets moet doen</label>
  <button type="button" class="knop-licht" id="pro-export">Download de actielijst (Excel)</button>
  <button type="button" class="knop-licht" id="pro-print">Printen of PDF</button>
</div>
<p class="print-kop">ToeslagBuddy, controle toeslagen ${jaar()}, ${new Date().toLocaleDateString('nl-NL')}</p>
${lijst
  .map(
    (c) => {
      const o = oordeel(c);
      return `<article class="client hv-${o.soort}">
  <header><h3>${esc(c.clientnr)}</h3><p class="hv-oordeel"><strong>${esc(o.kop)}.</strong> ${esc(o.tekst)}</p></header>
  ${puntenHtml(c)}
  <details class="hv-tips"><summary>Bekijk de bedragen</summary>${vergelijkTabel(c)}</details>
</article>`;
    },
  )
  .join('') || '<p>Bij geen enkele cliënt hoef je nu iets te doen.</p>'}
<p class="hint">Dit is een indicatie met de regels van ${jaar()}. Controleer het altijd in Mijn toeslagen voordat je een wijziging doorgeeft.</p>`;
  $('#pro-filter').addEventListener('change', render);
  $('#pro-export').addEventListener('click', () => { if (!isVoorbeeld()) tel('hulpverleners-actielijst'); download(`actielijst-toeslagen-${new Date().toISOString().slice(0, 10)}.csv`, actielijstCsv(laatste), 'text/csv;charset=utf-8'); });
  $('#pro-print').addEventListener('click', () => print('lijst'));
}
