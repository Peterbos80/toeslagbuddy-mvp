// Voor hulpverleners: één cliënt of een hele lijst controleren. Alles gebeurt
// lokaal in de browser. Na 'Volgende cliënt' komt de cliënt in dezelfde lijst als
// een lijst uit Excel, met totalen en een actielijst om te downloaden.
import { MAX_BYTES, rijenAlsCsv, leesCsvVeilig, importMeldingen as meldingenVan, checkLijst, checkClient, actielijstCsv, oordeel, acties, vergelijking, dossiernotitie, controlemomenten, rondeCsv, vergelijkRondes, elfproef, VOORBEELD_CSV, KOLOMMEN } from './pro.js';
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
let verschil = null; // wat er anders is sinds de vorige controle
let huidig = null; // de cliënt die nu op het scherm staat
let feiten = null; // bedragen per gemeente; pas opgehaald als er een gemeente in de lijst staat
let vorige = null; // de lijst van de vorige controle, als iemand die kiest
let gedeeld = null; // antwoorden die een cliënt zelf deelde (delen.js): wat er nog bij moet

// De gemeente zelf gaat niet mee in het verzoek: we halen altijd hetzelfde bestand op
async function haalFeiten(lijst) {
  if (feiten || !lijst.some((r) => String(r.gemeente || '').trim())) return false;
  try { feiten = await (await import('./gemeente-data.js')).feiten(); return true; } catch { return false; /* zonder deze bedragen werkt de rest gewoon */ }
}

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
  const rij = { clientnr: String(v.clientnr || '').trim() || nieuwNummer(), leeftijd: v.leeftijd, partner: v.partner, inkomen: v.inkomen, netto_maand: v.netto_maand, vermogen: v.vermogen, huurt: v.huurt };
  if (huurt) Object.assign(rij, { kale_huur: v.kale_huur, personen: String(volwassenen + kinderen.length), volwassenen: String(volwassenen), inkomen_medebewoners: v.inkomen_medebewoners, aow: v.aow });
  Object.assign(rij, { kinderen: kinderen.join('/'), voorschot_zorgtoeslag: v.voorschot_zorgtoeslag, voorschot_huurtoeslag: v.voorschot_huurtoeslag, voorschot_kgb: v.voorschot_kgb, langdurig_laag_inkomen: v.langdurig_laag_inkomen, gemeente: String(v.gemeente || '').trim() });
  const fouten = {};
  const leeftijd = getal(v.leeftijd);
  if (leeftijd === null || leeftijd < 0 || leeftijd > 120) fouten.leeftijd = 'Vul de leeftijd van je cliënt in.';
  const nettoAlleen = !String(v.inkomen || '').trim() && String(v.netto_maand || '').trim();
  if (nettoAlleen ? !(getal(v.netto_maand) >= 0) : getal(v.inkomen) === null || getal(v.inkomen) < 0) fouten[nettoAlleen ? 'netto_maand' : 'inkomen'] = nettoAlleen ? 'Vul bij het netto inkomen een bedrag in.' : 'Vul het verwachte inkomen per jaar in, of het netto bedrag per maand. Geen inkomen? Vul 0 in.';
  if (huurt && !(getal(v.kale_huur) > 0)) fouten.kale_huur = 'Vul de kale huur per maand in.';
  for (const [k, naam] of [['vermogen', 'het vermogen'], ['inkomen_medebewoners', 'het inkomen van andere bewoners'], ['voorschot_zorgtoeslag', 'de zorgtoeslag'], ['voorschot_huurtoeslag', 'de huurtoeslag'], ['voorschot_kgb', 'het kindgebonden budget']]) {
    if (String(v[k] || '').trim() && (getal(v[k]) === null || getal(v[k]) < 0)) fouten[k] = `Vul bij ${naam} een bedrag in.`;
  }
  // Je cliënt zei dat hij deze toeslag krijgt: zonder bedrag zou de controle 'niet aangevraagd' zeggen
  for (const [k, naam] of gedeeld?.moet || []) if (k.startsWith('voorschot_') && !String(v[k] || '').trim()) fouten[k] = `Vul in ${naam}. Krijgt je cliënt het toch niet? Vul 0 in.`;
  if (elfproef(rij.clientnr)) fouten.clientnr = 'Dit nummer lijkt op een BSN. Gebruik een eigen cliëntnummer.';
  return { rij, fouten };
}

een.addEventListener('submit', async (e) => {
  e.preventDefault();
  const { rij, fouten } = leesFormulier();
  const foutvak = $('[data-hv-fout]');
  foutvak.innerHTML = '';
  if (fouten.clientnr) $('.hv-meer').open = true;
  if (meldFouten(een, foutvak, fouten)) return;
  await haalFeiten([rij]);
  huidig = { rij, uitkomst: checkClient(rij, { jaar: jaar(), feiten }) };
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
<div class="hv-verder geen-print"><h4>En je andere cliënten?</h4>
<p>Je kunt je hele lijst in één keer nakijken. Een nummer per cliënt is genoeg.</p>
<div class="pro-knoppen"><button type="button" class="knop-licht" data-hv-naar-lijst>Controleer je hele lijst</button></div>
<p><a href="#samen">Laat een cliënt het zelf invullen</a> of <a href="#hv-mail-kop">krijg vier keer per jaar een seintje</a>.</p></div>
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
  // Van één cliënt naar het hele kantoor. Kwam de cliënt via een gedeelde link, dan tellen we dat apart (alleen dát, niet wie)
  uitEen.querySelector('[data-hv-naar-lijst]').addEventListener('click', () => {
    if (gedeeld) tel('delen-naar-lijst');
    toon('lijst');
    $('#check').scrollIntoView({ block: 'start' });
    $('#pro-kies').focus({ preventScroll: true });
  });
  uitEen.querySelector('[data-hv-volgende]').addEventListener('click', () => {
    rijen = rijen.filter((r) => r.clientnr !== huidig.rij.clientnr).concat(huidig.rij);
    huidig = null;
    uitEen.innerHTML = '';
    meldingen = '';
    toonLijst();
    een.reset();
    gedeeld = null;
    $('[data-hv-gedeeld]').innerHTML = '';
    huurAan();
    een.elements.leeftijd.focus();
    een.scrollIntoView({ block: 'start' });
  });
  naarKop(uitEen);
}

// ── Je cliënt deelde zijn antwoorden: ze staan achter het # en zijn dus alleen hier te lezen ──
async function neemOver() {
  const { leesDeel, naarControle } = await import('./delen.js');
  const d = leesDeel(location.hash);
  history.replaceState(null, '', location.pathname + location.search); // eenmaal overgenomen hoort het niet meer in het adres
  toon('een');
  const vak = $('[data-hv-gedeeld]');
  if (!d) {
    vak.innerHTML = '<div class="hv-gedeeld" role="alert"><h3 tabindex="-1" data-kop>Deze link is niet compleet</h3><p>Vraag je cliënt om de hele link te kopiëren, tot en met het laatste teken. Of vul het hieronder zelf in.</p></div>';
  } else {
    gedeeld = naarControle(d.antwoorden);
    een.reset();
    for (const [k, w] of Object.entries(gedeeld.velden)) if (een.elements[k] && w !== '') een.elements[k].value = w;
    huurAan();
    const lijst = (kop, l) => (l.length ? `<p><strong>${kop}</strong></p><ul>${l.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
    const hoofd = (x) => x[0].toUpperCase() + x.slice(1);
    vak.innerHTML = `<div class="hv-gedeeld"><h3 tabindex="-1" data-kop>Je cliënt heeft dit ingevuld</h3>
<p>${d.datum ? `Op ${new Date(`${d.datum}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}. ` : ''}De antwoorden staan hieronder. Kijk ze na en klik dan op ‘Controleer deze cliënt’.</p>
${lijst('Vul dit nog in:', gedeeld.moet.map((x) => `${hoofd(x[1])}.`))}${lijst('Vraag dit nog na:', gedeeld.vraag)}
<p class="subtiel">De antwoorden staan alleen in je eigen browser. Sluit je de pagina, dan zijn ze weg.</p></div>`;
    tel('delen-geopend');
  }
  $('#check').scrollIntoView({ block: 'start' });
  vak.querySelector('[data-kop]').focus({ preventScroll: true });
}
if (location.hash.startsWith('#overzicht=')) neemOver();
addEventListener('hashchange', () => { if (location.hash.startsWith('#overzicht=')) neemOver(); });
// Het bericht waarmee je een cliënt vraagt om het zelf in te vullen
$('[data-hv-vraag]')?.addEventListener('click', async (e) => {
  const vak = $('#hv-bericht');
  try { await navigator.clipboard.writeText(vak.value); e.target.textContent = 'Gekopieerd ✓'; } catch { vak.focus(); vak.select(); e.target.textContent = 'Geselecteerd: kopieer met Ctrl+C'; }
  tel('delen-uitgenodigd');
});

// ── Een hele lijst ──
$('#pro-kies')?.addEventListener('click', () => $('#pro-bestand').click());
// Een melding in plaats van een lijst: de vorige lijst mag er dan ook niet later nog overheen komen
function geenLijst(html) { rijen = []; uit.innerHTML = html; }
const NIET_LEESBAAR = 'We kunnen dit Excel-bestand niet lezen. Kopieer de rijen in Excel en plak ze hierboven, of sla het bestand op als CSV.';
async function leesBestand(f) {
  if (!/\.xlsx$/i.test(f.name) || f.size > MAX_BYTES) return f.text();
  const { leesXlsx } = await import('./xlsx.js');
  return rijenAlsCsv(await leesXlsx(await f.arrayBuffer()));
}
$('#pro-bestand')?.addEventListener('change', async (e) => {
  const f = e.target.files[0];
  if (!f) return;
  e.target.value = ''; // hetzelfde bestand opnieuw kiezen moet ook werken
  try { invoer.value = await leesBestand(f); } catch {
    geenLijst(`<p class="melding" data-pro-import role="alert">${NIET_LEESBAAR}</p>`);
    return;
  }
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
    huidig.uitkomst = checkClient(huidig.rij, { jaar: jaar(), feiten });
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
  bruto: ['Bruto nodig', 'badge-geel'],
};

function vergelijkTabel(c) {
  const rij = (v) => {
    const mist = v.minst - v.nu, teveel = v.nu - v.recht;
    const [klasse, tekst] = mist > 10 ? ['hv-plus', `+ ${euro(mist)}`] : teveel > 10 ? ['hv-min', `− ${euro(teveel)}`] : ['', v.recht - v.minst > 10 ? (v.nu ? 'Kan kloppen' : 'Hangt af van bruto') : 'Klopt'];
    return `<tr><th scope="row">${v.naam}</th><td>${euro(v.nu)}</td><td>${v.minst === v.recht ? euro(v.recht) : `${euro(v.minst)} tot ${euro(v.recht)}`}</td><td class="${klasse}">${tekst}</td></tr>`;
  };
  return `<div class="tabel-scroll" tabindex="0" role="region" aria-label="Nu en recht per maand"><table class="hv-tabel"><thead><tr><th scope="col">Per maand</th><th scope="col">Krijgt nu</th><th scope="col">Recht op</th><th scope="col">Verschil</th></tr></thead><tbody>${vergelijking(c).map(rij).join('')}</tbody></table></div>`;
}

const bronLink = (s) => (s.url ? ` <a href="${esc(s.url)}" target="_blank" rel="noopener">Bekijk de regel van de gemeente</a>` : '');

// Eerst wat er moet gebeuren; tips staan er kleiner onder
function puntenHtml(c) {
  const doen = acties(c);
  const tips = c.signalen.filter((s) => s.prioriteit > 2);
  const badge = (s) => `<span class="badge ${LABEL[s.soort][1]}">${LABEL[s.soort][0]}</span>`;
  return `${doen.length ? `<h4>Wat moet er gebeuren?</h4><ul class="signalen">${doen.map((a) => `<li>${badge(a)} <strong>${esc(a.doen)}</strong>${bronLink(a)}${a.redenen.map((r) => `<span class="hv-reden">${esc(r)}</span>`).join('')}</li>`).join('')}</ul>` : ''}${tips.length ? `<details class="hv-tips"><summary>Kijk ook naar (${tips.length})</summary><ul class="signalen">${tips.map((s) => `<li>${badge(s)} ${esc(s.tekst)}${s.doen ? ` ${esc(s.doen)}` : ''}${bronLink(s)}</li>`).join('')}</ul></details>` : ''}`;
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
    geenLijst(`<p class="melding" data-pro-import role="alert">${esc(r.fout)}</p>`);
    return;
  }
  if (!r.rijen.length) {
    geenLijst(`${importMeldingen(r)}<p class="melding">Plak eerst je lijst, of bekijk het voorbeeld.</p>`);
    return;
  }
  rijen = r.rijen;
  tel(isVoorbeeld() ? 'hulpverleners-voorbeeld' : 'hulpverleners-lijst');
  meldingen = importMeldingen(r);
  toonLijst();
  uit.scrollIntoView({ block: 'start' });
  const deze = rijen;
  haalFeiten(deze).then((nieuw) => { if (nieuw && rijen === deze) toonLijst(); }); // eerst de uitkomst, daarna de bedragen van de gemeente erbij
}

function toonLijst() {
  laatste = checkLijst(rijen, { jaar: jaar(), feiten });
  verschil = vorige && vergelijkRondes(vorige, rijen, laatste, { jaar: jaar(), feiten });
  render();
}

// Het verschil met de vorige keer: hoeveel is geregeld, wat is nieuw, wat staat nog open
const datumTekst = (d) => new Date(`${d}T12:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const aantal = (n, een, meer) => `${n} ${n === 1 ? een : meer}`;
function verschilHtml() {
  if (!verschil) return '';
  if (verschil.fout) return `<p class="melding" data-hv-verschil role="alert">${esc(verschil.fout)}</p>`;
  const { nieuw, open, opgelost, geregeldPerJaar } = verschil.totaal;
  return `<div class="hv-verschil" data-hv-verschil><h4 tabindex="-1">Wat is er anders sinds ${verschil.datum ? datumTekst(verschil.datum) : 'de vorige keer'}?</h4>
<ul><li><strong>${opgelost}</strong> opgelost</li><li><strong>${nieuw}</strong> nieuw</li><li><strong>${open}</strong> nog open</li></ul>
${geregeldPerJaar ? `<p>Cliënten krijgen nu <strong>${euro(geregeldPerJaar)} per jaar</strong> meer van toeslagen die vorige keer ontbraken of te laag waren.</p>` : ''}
${verschil.weg.length ? `<p class="hint">Niet meer in je lijst: ${esc(verschil.weg.slice(0, 12).join(', '))}${verschil.weg.length > 12 ? ` en nog ${verschil.weg.length - 12}` : ''}.</p>` : ''}</div>`;
}
function verschilClient(c) {
  const v = verschil && !verschil.fout && verschil.perClient.get(c.clientnr);
  if (!v) return '';
  const regels = [
    v.nieuweClient && 'Nieuw in je lijst.',
    !v.nieuweClient && v.nieuw.length && `${aantal(v.nieuw.length, 'punt is', 'punten zijn')} nieuw.`,
    v.open.length && `${aantal(v.open.length, 'punt stond', 'punten stonden')} vorige keer ook open.`,
    v.opgelost.length && `Opgelost: ${v.opgelost.map((s) => s.toeslag.toLowerCase()).join(', ')}.`,
    v.anders.length && `Veranderd: ${v.anders.map((a) => `${a.naam.toLowerCase()} van ${a.van} naar ${a.naar}`).join('; ')}.`,
  ].filter(Boolean);
  return regels.length ? `<p class="hv-sinds">${esc(regels.join(' '))}</p>` : '';
}
const isAnders = (c) => { const v = verschil.perClient.get(c.clientnr); return !!v && (v.nieuweClient || v.nieuw.length || v.opgelost.length || v.anders.length); };

// Alle cliënten in één tabel, ook wie in orde is: bewijs dat er is gecontroleerd. Alleen zichtbaar bij printen.
function verslagHtml() {
  const { clienten, totaal } = laatste;
  return `<div class="hv-verslag"><h2>Controle toeslagen ${jaar()}</h2><p>Gecontroleerd op ${datumTekst(vandaag())}, ${aantal(totaal.aantal, 'cliënt', 'cliënten')}. Bij ${totaal.metActie} is actie nodig.${verschil && !verschil.fout ? ` Sinds de vorige controle: ${verschil.totaal.opgelost} opgelost, ${verschil.totaal.nieuw} nieuw, ${verschil.totaal.open} nog open.` : ''}</p>
<table><thead><tr><th scope="col">Cliënt</th><th scope="col">Uitkomst</th><th scope="col">Mist per jaar</th><th scope="col">Te veel per jaar</th><th scope="col">Actie</th></tr></thead><tbody>${clienten.map((c) => `<tr><th scope="row">${esc(c.clientnr)}</th><td>${esc(oordeel(c).kop)}</td><td>${c.gemistPerJaar ? euro(c.gemistPerJaar) : '–'}</td><td>${c.risicoPerJaar ? euro(c.risicoPerJaar) : '–'}</td><td>${acties(c).map((a) => esc(a.doen)).join('<br>') || 'Geen'}</td></tr>`).join('')}</tbody></table>
<p>Berekend met ToeslagBuddy (toeslagbuddy.nl/hulpverleners) en de regels van ${jaar()}. Dit is een indicatie. Dienst Toeslagen beslist.</p></div>`;
}
const vandaag = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

function render() {
  const { clienten, totaal } = laatste;
  const alleenActie = $('#pro-filter')?.checked ?? true;
  const vergeleken = verschil && !verschil.fout;
  const alleenAnders = vergeleken && ($('#pro-anders')?.checked ?? true);
  const lijst = clienten.filter((c) => alleenAnders ? isAnders(c) : !alleenActie || c.signalen.some((s) => s.prioriteit <= 2));
  uit.innerHTML = `<h3 class="hv-lijstkop">Je lijst, toeslagen ${jaar()}</h3>${meldingen}
<div class="tegels">
  <div class="tegel"><span>Cliënten gecontroleerd</span><strong>${totaal.aantal}</strong></div>
  <div class="tegel"><span>Hier moet je iets doen</span><strong>${totaal.metActie}</strong></div>
  <div class="tegel groen"><span>Mist waarschijnlijk, per jaar</span><strong>${euro(totaal.gemistPerJaar)}</strong></div>
  <div class="tegel rood"><span>Krijgt te veel, per jaar</span><strong>${euro(totaal.risicoPerJaar)}</strong></div>
</div>
${verschilHtml()}
<div class="pro-knoppen geen-print">
  ${vergeleken ? `<label class="vinkje-inline"><input type="checkbox" id="pro-anders"${alleenAnders ? ' checked' : ''}> Alleen wat nieuw of veranderd is</label>` : ''}
  <label class="vinkje-inline"${alleenAnders ? ' hidden' : ''}><input type="checkbox" id="pro-filter"${alleenActie ? ' checked' : ''}> Alleen cliënten waar ik iets moet doen</label>
  <button type="button" class="knop-licht" id="pro-export">Download de actielijst (Excel)</button>
  <button type="button" class="knop-licht" id="pro-print">Printen of PDF</button>
  <button type="button" class="knop-licht" id="pro-verslag">Verslag van alle cliënten</button>
</div>
<div class="hv-ronde geen-print">${vergeleken ? '<p>Bewaar ook deze controle, dan kun je volgende keer weer vergelijken.</p>' : `<h4>Volgende keer alleen zien wat er is veranderd</h4>
<p>Bewaar deze controle bij je dossiers. Kies het bestand de volgende keer, dan zie je wat is opgelost, wat nieuw is en wat nog open staat. Wij bewaren niets.</p>`}
<div class="pro-knoppen"><button type="button" class="knop" id="pro-bewaar">Bewaar deze controle</button><button type="button" class="knop-licht" id="pro-vorige">${vergeleken ? 'Kies een ander bestand' : 'Vergelijk met de vorige keer'}</button><input type="file" id="pro-vorige-bestand" accept=".xlsx,.csv,text/csv" hidden></div></div>
<p class="print-kop">ToeslagBuddy, controle toeslagen ${jaar()}, ${new Date().toLocaleDateString('nl-NL')}</p>
${lijst
  .map(
    (c) => {
      const o = oordeel(c);
      return `<article class="client hv-${o.soort}">
  <header><h3>${esc(c.clientnr)}</h3><p class="hv-oordeel"><strong>${esc(o.kop)}.</strong> ${esc(o.tekst)}</p></header>
  ${verschilClient(c)}${puntenHtml(c)}
  <details class="hv-tips"><summary>Bekijk de bedragen</summary>${vergelijkTabel(c)}</details>
</article>`;
    },
  )
  .join('') || `<p>${alleenAnders ? 'Er is niets nieuws of veranderd sinds de vorige keer.' : 'Bij geen enkele cliënt hoef je nu iets te doen.'}</p>`}
<p class="hint">Dit is een indicatie met de regels van ${jaar()}. Controleer het altijd in Mijn toeslagen voordat je een wijziging doorgeeft.</p>${verslagHtml()}`;
  $('#pro-filter').addEventListener('change', render);
  $('#pro-export').addEventListener('click', () => { if (!isVoorbeeld()) tel('hulpverleners-actielijst'); download(`actielijst-toeslagen-${new Date().toISOString().slice(0, 10)}.csv`, actielijstCsv(laatste), 'text/csv;charset=utf-8'); });
  $('#pro-print').addEventListener('click', () => print('lijst'));
  $('#pro-verslag').addEventListener('click', () => print('verslag'));
  $('#pro-anders')?.addEventListener('change', render);
  $('#pro-bewaar').addEventListener('click', () => { if (!isVoorbeeld()) tel('hulpverleners-bewaard'); download(`controle-toeslagen-${vandaag()}.csv`, rondeCsv(rijen, jaar()), 'text/csv;charset=utf-8'); });
  $('#pro-vorige').addEventListener('click', () => $('#pro-vorige-bestand').click());
  $('#pro-vorige-bestand').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    if (!f) return;
    let r;
    try { r = leesCsvVeilig(await leesBestand(f)); } catch { r = { fout: NIET_LEESBAAR }; }
    vorige = r.fout ? null : r.rijen;
    if (vorige) { await haalFeiten(vorige); tel('hulpverleners-ronde'); toonLijst(); } else { verschil = { fout: r.fout }; render(); }
    const kop = uit.querySelector('[data-hv-verschil]');
    kop?.querySelector('h4')?.focus({ preventScroll: true });
    kop?.scrollIntoView({ block: 'center' });
  });
}
