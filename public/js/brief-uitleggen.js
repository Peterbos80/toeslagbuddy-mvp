// BriefBuddy: plak de tekst van een brief en zie van wie hij is, wat het
// betekent, vóór welke datum je iets moet doen en wat. Alles op het apparaat:
// de tekst gaat nergens heen. We tellen alleen welke soort brief het was
// (uit een vaste lijst), nooit de tekst zelf.
import { leesBrief, voorleesZinnen } from './brieflezer.js';
import { opnamesVoor, speelKnop } from './stem.js';
import { ics, googleAgendaUrl, datumTekst } from './buddy.js';
import { euro } from './toeslagen.js';
import { beoordeelBlok } from './beoordelen.js';
import { stapVoor, voorbeeldBrief } from './briefbuddy.js';
import { bladHtml, drukBladAf } from './brief-blad.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bedrag = (n) => euro(n, Number.isInteger(n) ? 0 : 2);
const app = document.querySelector('[data-brief-uitleggen]');

function tel(pad) {
  try {
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: pad, title: 'BriefBuddy', event: true });
  } catch (e) {
    /* statistieken mogen nooit de hulp breken */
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

let laatste = null;
let voorbeeldTekst = null;
let stap = null;
let voorbeeld = false; // de verzonnen brief, om te laten zien hoe het werkt
let vanFoto = false; // tekst uit een foto: vraag om datum en bedragen te vergelijken
const doel = () => app.querySelector('input[name="doel"]:checked')?.value || 'begrijpen';
// Welke keuze op /brief-maken/ hoort bij een link?
const watIn = (u) => (/^\/brief-maken\/\?/.test(u) ? new URLSearchParams(u.split('?')[1]).get('wat') : '');

/** Koos iemand vooraf wat hij wil, dan staat die stap bovenaan. */
function stapHtml() {
  if (!stap) return '';
  return `<div class="bu-stap"><h3>Jouw volgende stap</h3>${stap.uitleg ? `<p>${esc(stap.uitleg)}</p>` : ''}${stap.url ? `<p class="mb-knoppen"><a class="knop" href="${esc(stap.url)}">${esc(stap.tekst)} →</a></p>` : ''}</div>`;
}

function wanneer(d) {
  if (d < 0) return '<strong class="bh-te-laat">Deze datum is voorbij.</strong> Neem vandaag contact op met de afzender.';
  if (d === 0) return '<strong>Dat is vandaag.</strong>';
  if (d === 1) return 'Dat is <strong>morgen</strong>.';
  return `Nog <strong>${d} dagen</strong>.`;
}

const moment = (r, t) => ({
  id: `brief-${r.soort?.id || 'onbekend'}-${t.datum}`,
  datum: t.datum,
  stap: 2,
  titel: `${t.label}: ${r.soort?.naam || 'brief'}`,
  tekst: `${r.soort?.naam || 'Brief'}${r.afzender ? ` van ${r.afzender.naam}` : ''}. Uitleg: toeslagbuddy.nl/brief-uitleggen/`,
});

// Waar moet iemand zelf op letten? De codes komen uit twijfels() in brieflezer.js
const dagen = (l) => l.map(datumTekst).join(' en ');
const TWIJFEL = {
  nep: () => ['Pas op: dit kan een nepbericht zijn', 'Er staat in dat je via een link of heel snel moet betalen of inloggen. Klik nergens op en betaal nog niet. Zoek zelf de site of het telefoonnummer van de afzender op en vraag of dit bericht echt is.'],
  engels: () => ['Deze brief lijkt in het Engels', 'BriefBuddy kent alleen Nederlandse brieven. Bel de afzender en vraag om een brief in het Nederlands. Of neem hem mee naar de bibliotheek: het Informatiepunt Digitale Overheid helpt gratis.'],
  reclame: () => ['Dit lijkt reclame', 'Dan hoef je niets te doen. Staat er toch dat je iets moet betalen? Bel dan eerst de afzender. Zoek het telefoonnummer zelf op.'],
  briefdatums: (r) => ['We vonden twee briefdatums', `${dagen(r.datums.brief)}. Heb je twee brieven geplakt? Doe ze dan één voor één. Is het één brief? Kijk welke datum bovenaan staat. We rekenen nu met de vroegste.`],
  'uiterste-datums': (r) => ['Er staat meer dan één uiterste datum in', `${dagen(r.datums.uiterst)}. We tonen de vroegste. Kijk in je brief waar elke datum voor is.`],
};
const twijfelHtml = (r) => r.twijfel.filter((c) => TWIJFEL[c]).map((c) => { const [kop, tekst] = TWIJFEL[c](r); return `<p class="let-op" data-twijfel="${c}"><strong>${esc(kop)}.</strong> ${esc(tekst)}</p>`; }).join('\n');

/** 'Wat wil je nu doen?': de gekozen stap en de knoppen. Verandert mee met de keuze, de uitleg erboven blijft staan. */
function vervolgHtml(r) {
  stap = stapVoor(doel(), { van: r.afzender?.id, soort: r.soort });
  // Kent de brief zelf al een preciezere link voor deze keuze, neem die dan
  const zelfde = stap?.url && r.acties.find(([u]) => watIn(u) === watIn(stap.url));
  if (zelfde && !stap.zonderDatum) stap = { ...stap, url: zelfde[0] };
  const acties = r.acties.filter((a) => a !== zelfde);
  const links = [...acties, ...(r.soort?.links || [])];
  return `${stapHtml()}${links.length ? `<p class="mb-knoppen">${links.map(([u, t], i) => `<a class="${i === 0 && acties.length && !stap?.url ? 'knop' : 'knop-licht'}" href="${esc(u)}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${esc(t)} →</a>`).join(' ')}</p>` : ''}`;
}

function uitkomst(r) {
  if (r.leeg) return '<p class="melding" id="bu-fout" role="alert">Maak een foto of plak eerst de tekst van je brief (minstens een paar zinnen).</p>';
  if (geenBrief(r)) return '<p class="melding" id="bu-fout" role="alert">Dit lijkt geen brief. Maak een foto van je brief, of plak de hele tekst: van de naam bovenaan tot de groet.</p>';
  const titel = r.soort ? `${esc(r.soort.naam)}${r.afzender && !/ van /i.test(r.soort.naam) ? ` <span class="bu-van">van ${esc(r.afzender.naam)}</span>` : ''}`
    : r.twijfel.includes('reclame') ? 'Dit lijkt geen brief waar je iets mee moet' : r.afzender ? `Brief van ${esc(r.afzender.naam)}` : 'We herkennen deze brief niet';
  const twijfel = r.zekerheid === 'hoog' ? '' : r.soort
    ? '<p class="subtiel">Waarschijnlijk: controleer de titel bovenaan je brief. Klopt dit niet, plak dan meer van de brief (vooral het begin).</p>'
    : `<p data-onbekend><strong>BriefBuddy weet niet zeker ${r.afzender ? 'waar deze brief over gaat' : 'wat voor brief dit is'}.</strong> Daarom leggen we hem niet uit. Hieronder staat wat je veilig kunt doen.</p>`;
  const feiten = [];
  if (r.dagtekening) feiten.push(['Datum van de brief', datumTekst(r.dagtekening)]);
  // Weten we wat je moet betalen, dan leiden losse bedragen zonder naam alleen maar af
  const totaal = r.bedragen.some((b) => b.label === 'te betalen');
  for (const b of r.bedragen.filter((x) => x.label || !totaal)) feiten.push([b.label ? b.label[0].toUpperCase() + b.label.slice(1) : 'Bedrag', bedrag(b.bedrag)]);
  for (const k of r.kenmerken) feiten.push([k.soort[0].toUpperCase() + k.soort.slice(1), k.waarde]);
  const termijnen = r.termijnen.map((t) => `<div class="bh-datum${t.dagenOver <= 3 ? ' dringend' : ''}"><p>${esc(t.label)} <strong>${datumTekst(t.datum)}</strong>. ${wanneer(t.dagenOver)}</p>
${t.dagenOver >= 0 ? `<p class="mb-knoppen"><a class="knop-licht" href="${esc(googleAgendaUrl(moment(r, t), location.origin))}" target="_blank" rel="noopener">In Google Agenda<span class="skip"> (opent nieuw venster)</span></a> <button type="button" class="knop-licht" data-bu-ics="${esc(t.datum)}">Agenda-bestand (.ics)</button> <button type="button" class="knop-licht" data-bu-buddy="${esc(t.datum)}">Zet in Mijn Buddy</button></p>` : ''}</div>`).join('');
  return `<div class="bu-uitkomst${r.soort?.spoed ? ' spoed' : ''}${voorbeeld ? ' is-voorbeeld' : ''}">
${voorbeeld ? '<p class="bu-dit-is"><strong>Dit is een voorbeeld met een verzonnen brief.</strong> Zo ziet de uitleg van jouw brief er ook uit. <button type="button" class="link-knop" data-bu-eigen>Nu mijn eigen brief</button></p>' : ''}
<h2 tabindex="-1" data-bu-kop>${titel}</h2>
${twijfelHtml(r)}
${twijfel}
${r.soort?.spoed ? '<p class="bh-spoed"><strong>Snel handelen.</strong> Wacht niet: hoe eerder je reageert, hoe minder extra kosten.</p>' : ''}
${r.soort ? `<p>${esc(r.soort.betekenis)}</p>\n<p class="bu-luister"><button type="button" class="knop-licht" data-bu-luister hidden>Luister naar de uitleg</button></p>` : ''}
${vanFoto ? '<p class="let-op" data-van-foto><strong>Gelezen van je foto.</strong> Vergelijk de datum en de bedragen met je brief. Klopt er iets niet? Pas de tekst hierboven aan.</p>' : ''}
${feiten.length ? `<dl class="bu-feiten">${feiten.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}
<h3>Vóór welke datum?</h3>
${r.zoekBriefdatum ? `<p class="let-op" data-zoek-datum><strong>Bezwaar maken kan tot ${r.bezwaarDagen % 7 ? `${r.bezwaarDagen} dagen` : `${r.bezwaarDagen / 7} weken`} na de datum van de brief.</strong> Die datum vonden we niet in je tekst. Kijk bovenaan je brief en plak dat stuk erbij, dan rekenen we de laatste dag uit.</p>` : ''}
${termijnen || (r.zoekBriefdatum ? '' : `<p>${esc(r.soort?.termijnTekst || 'We vonden geen datum in de tekst. Kijk op de brief of er staat "vóór" of "uiterlijk", en zet die datum in je agenda.')}</p>`)}
<h3>${r.soort ? 'Wat moet je doen?' : 'Dit kun je veilig doen'}</h3>
<ol>${(r.soort ? r.soort.doen : r.algemeen).map((d) => `<li>${esc(d)}</li>`).join('')}</ol>
<div data-bu-keuze></div>
<div data-bu-vervolg>${vervolgHtml(r)}</div>
<p class="mb-knoppen"><button type="button" class="knop-licht" data-bu-print>Druk deze uitleg af</button></p>
<div data-bu-meekijk></div>
<p class="subtiel">Dit is een automatische uitleg met vaste teksten, geen persoonlijk advies. Twijfel je? Bel de afzender; het nummer staat op de brief.</p>
</div>`;
}
const geenBrief = (r) => !!r?.twijfel?.includes('geen-brief');

if (app) {
  const form = app.querySelector('form');
  const vak = app.querySelector('textarea');
  const uit = app.querySelector('[data-bu-uitkomst]');
  // Voorlezen met de ingesproken stem: alleen onze vaste uitleg, nooit tekst uit de brief
  let stil = () => {};
  // 'Wat wil je?' staat eerst onder het formulier (voor wie geen brief bij de hand heeft) en
  // verhuist na de uitleg naar de plek waar je kiest wat je nu gaat doen
  const doelVak = app.querySelector('.bu-doel');
  const thuis = doelVak.parentElement;
  const zetDoelVak = (plek) => {
    (plek || thuis).prepend(doelVak);
    thuis.closest('details').hidden = !!plek;
    doelVak.querySelector('legend').textContent = plek ? 'Wat wil je nu doen?' : 'Wat wil je?';
  };
  const toon = () => {
    stil();
    stil = () => {};
    zetDoelVak(null);
    uit.innerHTML = uitkomst(laatste);
    // Pas laden als er een uitleg is: wie de pagina opent, hoeft hier niet op te wachten
    if (!voorbeeld) import('./meekijken.js').then(({ meekijkBlok }) => { const v = uit.querySelector('[data-bu-meekijk]'); if (v) v.innerHTML = meekijkBlok(); }).catch(() => {});
    zetDoelVak(uit.querySelector('[data-bu-keuze]'));
    const knop = uit.querySelector('[data-bu-luister]');
    if (knop) opnamesVoor(voorleesZinnen(laatste.soort)).then((urls) => { if (urls && knop.isConnected) stil = speelKnop(knop, urls, () => tel('briefbuddy-stap-beluisterd')); });
  };
  // De melding hoort bij het tekstvak: de schermlezer leest hem voor en je kunt meteen verder typen
  const hint = vak.getAttribute('aria-describedby');
  const foutBijVak = (fout) => {
    const bij = [hint, fout && 'bu-fout'].filter(Boolean).join(' ');
    if (bij) vak.setAttribute('aria-describedby', bij); else vak.removeAttribute('aria-describedby');
    if (fout) vak.setAttribute('aria-invalid', 'true'); else vak.removeAttribute('aria-invalid');
  };
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    voorbeeld = vak.value === voorbeeldTekst;
    laatste = leesBrief(vak.value);
    toon();
    const goed = !laatste.leeg && !geenBrief(laatste);
    foutBijVak(!goed);
    (uit.querySelector('[data-bu-kop]') || vak).focus();
    const beoordeel = goed && !voorbeeld && beoordeelBlok('brief-uitleggen');
    if (beoordeel) uit.after(beoordeel);
    if (goed && !voorbeeld) tel(`briefbuddy-${laatste.afzender?.id || 'onbekend'}-${laatste.soort?.id || 'onbekend'}`);
  });
  // Wat wil je? De keuze bepaalt de stap bovenaan; zonder brief kun je meteen door naar je antwoord
  const direct = app.querySelector('[data-bu-direct]');
  const zetDoel = () => {
    const s = stapVoor(doel());
    direct.hidden = !s;
    if (s) direct.querySelector('a').href = s.url;
  };
  zetDoel();
  app.addEventListener('change', (e) => {
    if (e.target.name !== 'doel') return;
    tel(`briefbuddy-doel-${doel()}`);
    zetDoel();
    const vervolg = uit.querySelector('[data-bu-vervolg]');
    if (vervolg) vervolg.innerHTML = vervolgHtml(laatste);
  });
  // Foto van de brief: lezen op dit apparaat, tekst in het vak zetten en meteen uitleggen
  const fotoVak = app.querySelector('[data-bu-foto]');
  if (fotoVak && typeof WebAssembly === 'object' && typeof createImageBitmap === 'function') {
    fotoVak.hidden = false;
    const meld = (t) => { fotoVak.querySelector('[data-bu-foto-melding]').textContent = t; };
    const TIP = 'Leg de brief plat, zorg voor veel licht en houd je telefoon er recht boven. Of plak de tekst hieronder.';
    fotoVak.addEventListener('change', async (e) => {
      const bestanden = [...(e.target.files || [])];
      if (!bestanden.length) return;
      fotoVak.classList.add('bezig');
      fotoVak.querySelectorAll('input').forEach((i) => { i.disabled = true; });
      try {
        const { leesFotos } = await import('./brief-foto.js');
        const { tekst, onscherp, uitFoto } = await leesFotos(bestanden, meld);
        tel(`briefbuddy-foto-${tekst ? 'gelezen' : 'onscherp'}`);
        if (tekst) {
          vak.value = tekst;
          vanFoto = uitFoto;
          form.requestSubmit();
          meld(onscherp.length ? `Bladzijde ${onscherp.join(' en ')} was niet goed te lezen. ${TIP}` : 'Je brief is gelezen. De tekst staat hieronder.');
        } else meld(`Je brief is niet goed te lezen. We hebben niets overgenomen. ${TIP}`);
      } catch (f) {
        tel('briefbuddy-foto-fout');
        meld(f.uitleg || `Het lezen lukt niet op dit apparaat. ${TIP}`);
      }
      fotoVak.classList.remove('bezig');
      fotoVak.querySelectorAll('input').forEach((i) => { i.disabled = false; i.value = ''; });
    });
  }
  // Geen brief bij de hand? Eén tik laat zien wat je krijgt
  app.querySelector('[data-bu-voorbeeld]')?.addEventListener('click', () => {
    tel('briefbuddy-stap-voorbeeld');
    vanFoto = false;
    vak.value = voorbeeldTekst = voorbeeldBrief();
    form.requestSubmit();
  });
  uit.addEventListener('click', (e) => { if (e.target.closest('[data-bu-eigen]')) { app.querySelector('[data-bu-wis]').click(); app.scrollIntoView({ block: 'start' }); } });
  let begonnen = false;
  vak.addEventListener('input', () => { vanFoto = false; if (!begonnen) { begonnen = true; tel('briefbuddy-stap-begonnen'); } });
  app.querySelector('[data-bu-wis]')?.addEventListener('click', () => {
    vak.value = '';
    stil();
    zetDoelVak(null);
    uit.innerHTML = '';
    laatste = null;
    foutBijVak(false);
    vak.focus();
  });
  // Naar 'Brief maken': datum, kenmerk en bedrag gaan mee, alleen in dit tabblad (niet in het webadres)
  uit.addEventListener('click', (e) => {
    if (e.target.closest('a[href^="https://"]')) tel('briefbuddy-stap-officieel');
    if (!laatste || !e.target.closest('a[href^="/brief-maken/"]')) return;
    if (voorbeeld) return; // verzonnen gegevens horen niet in je eigen brief
    tel('briefbuddy-stap-naar-antwoord');
    const teBetalen = laatste.bedragen.find((b) => b.label === 'te betalen') || laatste.bedragen[0];
    try {
      sessionStorage.setItem('tb-brief', JSON.stringify({
        van: laatste.afzender?.id, datum: stap?.zonderDatum && e.target.closest('.bu-stap') ? '' : laatste.dagtekening || '', nummer: laatste.kenmerken[0]?.waarde || '', bedrag: teBetalen ? String(teBetalen.bedrag).replace('.', ',') : '', dagen: laatste.bezwaarDagen,
      }));
    } catch { /* zonder opslag vult iemand het zelf in */ }
  });
  uit.addEventListener('click', (e) => {
    if (!laatste || !e.target.closest('[data-bu-print]')) return;
    tel('briefbuddy-stap-afgedrukt');
    const d = new Date();
    drukBladAf(bladHtml(laatste, stap, `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`));
  });
  uit.addEventListener('click', (e) => {
    const knop = e.target.closest('[data-bu-ics]');
    if (!knop || !laatste) return;
    const t = laatste.termijnen.find((x) => x.datum === knop.dataset.buIcs);
    if (t) download(`brief-${t.datum}.ics`, ics([moment(laatste, t)], { basis: location.origin }), 'text/calendar;charset=utf-8');
  });
  // De datum naar Mijn Buddy: alleen soort brief, afzender en datum, op dit apparaat (BRF-17)
  uit.addEventListener('click', async (e) => {
    const knop = e.target.closest('[data-bu-buddy]');
    const t = knop && laatste?.termijnen.find((x) => x.datum === knop.dataset.buBuddy);
    if (!t) return;
    const brief = laatste; // tijdens het laden kan er een andere brief komen
    const { voegDatumToe } = await import('./buddy-opslag.js').catch(() => ({ voegDatumToe: () => 'dicht' }));
    const uitslag = voegDatumToe({ ...moment(brief, t), tekst: `Datum uit je brief${brief.afzender ? ` van ${brief.afzender.naam}` : ''}. Verstuur je reactie een paar dagen eerder.`, url: '/brief-uitleggen/', knop: 'Naar BriefBuddy' });
    const gelukt = uitslag === 'goed' || uitslag === 'staat-er-al';
    const el = document.createElement('p');
    el.setAttribute('role', 'status');
    el.innerHTML = gelukt ? 'Deze datum staat in <a href="/mijn-buddy/">Mijn Buddy</a>.' : 'Bewaren lukte niet: je browser laat geen opslag toe of is vol. Zet de datum in je agenda.';
    if (gelukt) knop.replaceWith(el);
    else if (!knop.parentElement.querySelector('[role=status]')) knop.after(el);
  });
}
