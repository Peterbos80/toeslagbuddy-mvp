// ToeslagenRadar: zes korte stappen, één uitslag. Rekent met radar.js in de browser.
// Wat je invult, blijft in dit tabblad staan tot je het sluit (sessionStorage). Langer bewaren
// gebeurt alleen na een klik op 'Bewaar', en alleen op dit apparaat.
import { radar, schoonAntwoorden, spaarKeuzes, verschil, alsTekst, ZEKERHEID, KRIJGT } from './radar.js';
import { postcodeGemeente, vindGemeente, lijktPostcode, vraagAanGemeente } from './lokaal.js';
import { postcodes, lokaal, feiten } from './gemeente-data.js';
import { ics } from './buddy.js';
import { download } from './dom.js';
import { esc, eur, getal, tel, kopieer } from './hulp-gedeeld.js';
import { VRAGEN, weetAl, naarRekenhulp, vulAan, weetUit, uitHash } from './radar-route.js';
import { KLASSEN } from './snelcheck-motor.js';
import { deelBlok, toonDelen } from './deel-antwoorden.js';
import { GEMEENTE } from './overzicht.js';

const SLEUTEL = 'toeslagbuddy-radar-v1';
const BEZIG = 'tb-radar-bezig'; // alleen dit tabblad: per ongeluk weg of herladen kost geen werk
const app = document.querySelector('[data-radar]');
const $ = (s, el = app) => el.querySelector(s);
const alle = (s, el = app) => [...el.querySelectorAll(s)];
const SAMEN = 'tb-samen'; // een hulpverlener vroeg om dit in te vullen (link met #samen)
let gevraagd = false;
try {
  if (location.hash === '#samen') { sessionStorage.setItem(SAMEN, '1'); history.replaceState(history.state, '', location.pathname + location.search); }
  gevraagd = sessionStorage.getItem(SAMEN) === '1';
} catch { gevraagd = location.hash === '#samen'; }
const geteld = new Set();
const een = (naam, titel = 'ToeslagenRadar') => { if (!geteld.has(naam)) { geteld.add(naam); tel(naam, titel); } };

// Wat er kan veranderen, en welke vragen daarbij horen. Bij een ander huishouden telt ook het inkomen anders.
const ANDERS = { inkomen: ['Inkomen', [4]], huishouden: ['Huishouden', [1, 4]], woning: ['Huur of woning', [2]], kinderen: ['Kinderen', [3]] };

function lees() {
  try {
    const d = JSON.parse(localStorage.getItem(SLEUTEL) || 'null');
    if (!d?.antwoorden) return null;
    return { antwoorden: schoonAntwoorden(d.antwoorden), gedaan: (Array.isArray(d.gedaan) ? d.gedaan : []).filter((x) => typeof x === 'string').slice(0, 60), ids: Array.isArray(d.ids) ? d.ids.map(String) : null, perMaand: Number(d.perMaand) || 0, jaar: Number(d.jaar) || null, datum: String(d.datum || '').slice(0, 10) };
  } catch { return null; }
}
function bewaar(d) { try { localStorage.setItem(SLEUTEL, JSON.stringify(d)); return true; } catch { return false; } }

if (app) {
  const form = $('[data-radar-form]');
  const stappen = alle('[data-stap]');
  const uit = $('[data-radar-uit]');
  const vragen = $('[data-radar-vragen]');
  const N = stappen.length;
  let stap = 1;
  let gemeente = null;
  let lok = null;
  let bedragen = null; // inkomenstoeslag per gemeente; zonder dit bestand werkt alles ook
  let gedaan = [];
  let bewaard = false;
  let uitslag = null;
  let kort = null; // na 'Is er iets veranderd?': alleen deze stappen nog, dan meteen de uitslag
  let aanvullen = false; // kort, maar dan om iets in te vullen wat nog ontbrak
  let bij = null; // vanaf welke regel je iets invulde: daar kom je weer terug
  let weet = new Set(); // vragen die we overslaan, omdat je het antwoord net al gaf
  let klasse = null; // inkomensgroep uit de Snelcheck
  let aangepast = false; // aangepaste woning, aangevinkt bij de huurtoeslaghulp

  const radio = (naam) => form.querySelector(`[name=${naam}]:checked`)?.value ?? null;
  const vinkjes = (naam) => alle(`[name=${naam}]:checked`, form).map((x) => x.value);
  const bedrag = (naam) => getal(form.elements[naam].value);
  const perJaar = () => { const b = bedrag('inkomen'); return b === null ? null : radio('periode') === 'maand' ? Math.round(b * 12.96) : b; };
  const bedragVan = (x) => (x === null ? null : Number(x));
  const jn = (x) => (x === null ? null : x === 'ja');

  function antwoorden() {
    const krijgt = vinkjes('krijgt');
    const wonen = radio('wonen');
    return schoonAntwoorden({
      partner: jn(radio('partner')), leeftijd: bedrag('leeftijd'), wonen, aangepast: aangepast && wonen === 'huur',
      kaleHuur: wonen === 'huur' ? bedrag('kaleHuur') : null, medebewoners: wonen === 'huur' ? bedrag('medebewoners') : 0, inkomenMedebewoners: wonen === 'huur' ? bedrag('inkomenMedebewoners') : null,
      kinderen: alle('[data-leeftijden] input').map((x) => getal(x.value) ?? 8), geschat: alle('[data-leeftijden] input').flatMap((x, i) => (getal(x.value) === null ? [i] : [])), aantal: bedragVan(radio('aantal')), opvang: jn(radio('opvang')), opvangUren: bedrag('opvangUren'),
      inkomen: perJaar(), spaargeld: radio('spaargeld'), speelt: vinkjes('speelt'), krijgt: krijgt.length ? krijgt.filter((x) => x !== 'geen') : null, gemeente,
    });
  }

  // Vervolgvragen alleen tonen als ze nodig zijn
  function toonVervolg() {
    for (const el of alle('[data-als]', form)) {
      const [, naam, op, w] = el.dataset.als.match(/^(\w+)([=>])(\w+)$/);
      const v = radio(naam) ?? form.elements[naam]?.value;
      el.hidden = op === '=' ? v !== w : !(Number(v) > Number(w));
    }
    for (const el of alle('[data-vraag]', form)) el.hidden = weet.has(el.dataset.vraag);
    const aantal = Number(radio('aantal') || 0);
    const vak = $('[data-leeftijden]');
    while (vak.children.length > aantal) vak.lastElementChild.remove();
    while (vak.children.length < aantal) {
      const i = vak.children.length + 1;
      vak.insertAdjacentHTML('beforeend', `<div class="rd-veld"><label for="rd-k${i}">${aantal > 1 ? `Kind ${i}` : 'Je kind'}</label><div class="rd-invoer"><input id="rd-k${i}" type="number" inputmode="numeric" min="0" max="17" autocomplete="off"><span aria-hidden="true">jaar</span></div></div>`);
    }
    const k = spaarKeuzes(radio('partner') === 'ja');
    for (const el of alle('[data-spaar]', form)) el.textContent = k.tekst[el.dataset.spaar];
    const j = perJaar();
    const kl = $('[data-klasse]');
    kl.hidden = klasse === null || weet.has('inkomen');
    if (!kl.hidden) kl.textContent = `In de Snelcheck koos je ${klasse === KLASSEN.length - 1 ? `meer dan ${eur(KLASSEN[klasse][0])}` : `${klasse ? eur(KLASSEN[klasse][0]) : ''} tot ${eur(KLASSEN[klasse][1])}`.trim()} per jaar. Met het bedrag zelf rekenen we het uit.`;
    // Even omrekenen, zodat je meteen ziet of je per maand en per jaar niet hebt verwisseld
    const maand = radio('periode') === 'maand';
    const vreemd = j === null || j === 0 ? '' : maand && j > 200000 ? ' Bedoel je misschien per jaar?' : !maand && j < 6000 ? ' Bedoel je misschien per maand?' : '';
    $('[data-omgerekend]').textContent = !j ? '' : maand ? `Dat is ongeveer ${eur(j)} per jaar, met vakantiegeld.${vreemd}` : `Dat is ongeveer ${eur(j / 12.96)} per maand, zonder vakantiegeld.${vreemd}`;
  }

  // Het beeld: hoe dichter bij het midden, hoe zekerder
  const RING = { uitgerekend: 55, kans: 92, nodig: 128, beslist: 146 };
  function teken(items, svg) {
    const vak = svg?.querySelector('[data-stippen]');
    if (!vak) return;
    vak.innerHTML = items.map((x, i) => {
      const h = -Math.PI / 2 + i * 2.39996; // gulden hoek: stippen vallen niet over elkaar
      const r = RING[x.zeker] || 128;
      return `<circle class="s-${x.soort}${gedaan.includes(x.id) || x.krijgt ? ' s-klaar' : ''}" cx="${(160 + r * Math.cos(h)).toFixed(1)}" cy="${(160 + r * Math.sin(h)).toFixed(1)}" r="${x.perMaand ? 10 : 7.5}" style="--i:${i}"/>`;
    }).join('');
  }
  function live() {
    toonVervolg();
    const a = antwoorden();
    const leeg = stap === 1 && a.partner === null && a.leeftijd === null;
    const u = radar(a, { lokaal: lok, feiten: bedragen });
    const l = leeg ? [] : u.items.filter((x) => x.soort !== 'let-op');
    teken(l, $('.rd-rechts svg'));
    $('[data-teller]').innerHTML = leeg ? 'Je Radar is nog leeg. Bij elke vraag komt er meer in beeld.' : `<b>${l.length}</b> ${l.length === 1 ? 'regeling' : 'regelingen'} in beeld${u.totaal.perMaand ? `<br>samen al ongeveer <b>${eur(u.totaal.perMaand)}</b> per maand` : ''}`;
  }

  // De melding staat bij het veld zelf, zodat je op de telefoon ziet waar hij over gaat
  const fout = (t, veld) => {
    const m = $('[data-fout]');
    m.hidden = !t;
    m.textContent = t || '';
    alle('[aria-invalid]', form).forEach((x) => { x.removeAttribute('aria-invalid'); if (x.dataset.hint !== undefined) { if (x.dataset.hint) x.setAttribute('aria-describedby', x.dataset.hint); else x.removeAttribute('aria-describedby'); } });
    if (veld) {
      veld.closest('.rd-veld').append(m);
      if (veld.dataset.hint === undefined) veld.dataset.hint = veld.getAttribute('aria-describedby') || '';
      veld.setAttribute('aria-describedby', `${veld.dataset.hint} rd-fout`.trim());
      veld.setAttribute('aria-invalid', 'true');
      veld.focus();
    }
    return !t;
  };
  // Alleen controleren wat iemand heeft ingevuld; leeg laten mag
  const HOOGSTE = { kaleHuur: [10000, 'Dit lijkt te hoog. Vul je huur per maand in.'], inkomen: [10000000, 'Dit lijkt te hoog. Controleer het bedrag.'], inkomenMedebewoners: [10000000, 'Dit lijkt te hoog. Controleer het bedrag.'] };
  function klopt() {
    const vak = stappen[stap - 1];
    for (const x of alle('input[type=text], input[type=number]', vak)) {
      if (x.closest('[hidden]') || x.name === 'plaats' || (!x.value.trim() && !x.validity.badInput)) continue;
      const w = getal(x.value);
      if (w === null || w < 0) return fout(x.type === 'number' ? 'Vul alleen een getal in, bijvoorbeeld 34.' : 'Vul alleen een bedrag in, bijvoorbeeld 1.250.', x);
      if (x.type === 'number' && (w < Number(x.min) || w > Number(x.max))) return fout(`Vul een getal in tussen ${x.min} en ${x.max}.`, x);
      if (HOOGSTE[x.name] && w > HOOGSTE[x.name][0]) return fout(HOOGSTE[x.name][1], x);
    }
    return fout('');
  }
  // De stappen waar nog iets te vragen is. Weten we alles van een stap al, dan slaan we hem over.
  const teDoen = () => stappen.map((_, i) => i + 1).filter((n) => alle('[data-vraag]', stappen[n - 1]).some((v) => !weet.has(v.dataset.vraag)));
  const volgende = (n) => teDoen().find((x) => x > n) ?? null;
  const vorigeStap = (n) => teDoen().filter((x) => x < n).pop() ?? null;

  // Wat staat er nu in? Bewaard in dit tabblad, dus ook na de terugknop of per ongeluk herladen.
  function onthoud(waar = stap) {
    try { sessionStorage.setItem(BEZIG, JSON.stringify({ waar, antwoorden: { ...antwoorden(), kinderen: alle('[data-leeftijden] input').map((x) => x.value) }, periode: radio('periode'), inkomen: form.elements.inkomen.value, plaats: form.elements.plaats.value, weet: [...weet], klasse, gedaan, ...(waar === 'uit' && uitslag ? { n: uitslag.items.filter((x) => x.soort !== 'let-op').length, perMaand: uitslag.totaal.perMaand } : {}) })); } catch { /* opslag uit */ }
  }
  // Elke stap is een plek in de browsergeschiedenis: de terugknop gaat één stap terug, niet van de pagina af
  const plek = (waar, nieuw) => { const i = history.state?.i || 0; history[nieuw ? 'pushState' : 'replaceState']({ rd: waar, i: nieuw ? i + 1 : i }, ''); };

  function toonWeet() {
    const vak = $('[data-weet]');
    const l = weetAl(antwoorden(), [...weet], eur);
    vak.hidden = !l.length || !!kort;
    vak.innerHTML = l.length ? `<p><strong>Dit weten we al:</strong> ${esc(l.join(', '))}. <button type="button" class="rd-link" data-weet-weg>Aanpassen</button></p>` : '';
  }
  function naar(n, focus = true, nieuw = focus) {
    stap = Math.min(N, Math.max(1, n));
    stappen.forEach((s, i) => { s.hidden = i + 1 !== stap; });
    const lijst = teDoen();
    $('[data-voortgang]').hidden = !!kort;
    $('[data-nu]').textContent = lijst.indexOf(stap) + 1 || stap;
    $('[data-van]').textContent = lijst.length || N;
    $('.rd-balk i').style.width = `${Math.round(((lijst.indexOf(stap) + 1) / (lijst.length || N)) * 100)}%`;
    $('[data-terug]').hidden = !kort && !vorigeStap(stap);
    const h = stappen[stap - 1].querySelector('h3');
    h.dataset.kop ||= h.textContent;
    h.textContent = aanvullen ? 'Vul je overzicht aan' : h.dataset.kop;
    $('[data-verder]').textContent = (!kort && !volgende(stap)) || kort?.length === 0 ? aanvullen ? 'Zet in mijn overzicht' : 'Bekijk mijn uitslag' : 'Volgende';
    vragen.classList.toggle('is-begin', stap === lijst[0]);
    vragen.dataset.klaar = ''; // vanaf nu regelt dit script welke vraag je ziet
    fout('');
    toonWeet();
    live();
    if (!kort) { plek(stap, nieuw); onthoud(); }
    if (focus) { stappen[stap - 1].querySelector('h3').focus({ preventScroll: true }); const y = vragen.getBoundingClientRect().top; if (y < 0 || y > innerHeight * 0.6) vragen.scrollIntoView({ block: 'start' }); }
  }

  async function zoekGemeente() {
    const q = form.elements.plaats.value.trim();
    const m = $('[data-plaats-fout]');
    m.hidden = true;
    if (!q) { gemeente = null; return true; }
    try {
      const [t, d] = await Promise.all([postcodes(), lokaal(), feiten().then((x) => { bedragen = x; }).catch(() => {})]);
      lok = d;
      gemeente = lijktPostcode(q) ? postcodeGemeente(t, q) : vindGemeente(t.namen, q);
    } catch { gemeente = null; return true; } // zonder lokale regels is er nog steeds een uitslag
    if (gemeente) return true;
    m.textContent = lijktPostcode(q) ? 'Deze postcode kennen we niet. Controleer de cijfers of maak het veld leeg.' : 'Deze gemeente vinden we niet. Vul je postcode in of maak het veld leeg.';
    m.hidden = false;
    form.elements.plaats.focus();
    return false;
  }

  // ── De uitslag ──
  const datumNl = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const merk = (z) => `<span class="rd-merk m-${z}">${ZEKERHEID[z].naam}</span>`;
  const bedragHtml = (x) => (x.perMaand ? `<span class="rd-bedrag">${eur(x.perMaand)}<small> per maand</small></span>` : `<span class="rd-waarde">${esc(x.waarde)}</span>`);
  const wanneer = (x) => x.wanneer || (x.van && x.tot ? `Aanvragen kan van ${datumNl(x.van)} tot en met ${datumNl(x.tot)}.` : x.tot ? `Kan nog tot en met ${datumNl(x.tot)}.` : '');
  // Is het bedrag al uitgerekend, dan is aanvragen de volgende stap; anders eerst onze eigen uitleg of rekenhulp
  function knoppen(x, hoofd) {
    const klaar = !!x.aanvraag && x.zeker === 'uitgerekend' && !x.krijgt;
    const eerst = hoofd ? 'knop' : 'knop-licht';
    // Mist er maar één antwoord? Dan vraag je dat hier, en niet op een andere pagina
    const [mist, vraag] = x.thema ? ['plaats', 'Vul je gemeente in'] : HIER[x.id] || [];
    const hier = uitslag.ontbreekt.some((o) => o.id === mist) ? `<button type="button" class="${eerst}" data-hier="${mist}" data-bij="${x.id}">${vraag}</button> ` : '';
    const eigen = `${hier}<a class="${klaar || hier ? 'rd-link' : eerst}" href="${x.url}" data-verder-id="${x.id}">${klaar ? 'Reken het precies na' : esc(x.knop)}</a>`;
    const ambt = x.aanvraag ? `<a class="${klaar ? eerst : 'rd-link'}" href="${x.aanvraag[1]}" rel="noopener" target="_blank" data-aanvraag-id="${x.id}">${esc(x.aanvraag[0])}<span class="skip"> (opent in nieuw tabblad)</span></a>` : '';
    return `<p class="rd-acties">${klaar ? `${ambt} ${eigen}` : `${eigen} ${ambt}`}</p>`;
  }
  const HIER = { zorgtoeslag: ['inkomen', 'Vul je inkomen in'], huurtoeslag: ['huur', 'Vul je huur in'], kgb: ['inkomen', 'Vul je inkomen in'], opvang: ['opvang', 'Vul je opvanguren in'] };
  const mits = (x) => (['uitgerekend', 'kans'].includes(x.zeker) ? 'Voorwaarde' : 'Dit weten we nog niet');
  const vink = (x) => `<label class="rd-klaar"><input type="checkbox" data-gedaan="${x.id}"${gedaan.includes(x.id) ? ' checked' : ''}> Geregeld</label>`;

  const eersteKaart = (x, i) => `<li class="rd-eerst"><span class="rd-nr" aria-hidden="true">${i + 1}</span><div><h4>${esc(x.naam)}</h4>${bedragHtml(x)}<p>${esc(x.wat)}</p><p class="rd-mits"><strong>Waarom jij:</strong> ${esc(x.waarom)}</p>${x.nodig ? `<p class="rd-mits"><strong>${mits(x)}:</strong> ${esc(x.nodig)}</p>` : ''}${wanneer(x) ? `<p class="kans-wanneer">${esc(wanneer(x))}</p>` : ''}${knoppen(x, i === 0)}</div></li>`;
  const rij = (x) => `<li class="rd-rij k-${x.soort}${gedaan.includes(x.id) ? ' is-klaar' : ''}" data-rij="${x.id}"><details><summary><span class="rd-naam">${esc(x.naam)}${x.krijgt ? ' <small class="rd-al">krijg je al</small>' : ''}</span>${bedragHtml(x)}${merk(x.zeker)}</summary><div class="rd-meer">
<p>${esc(x.wat)}</p>
<p><strong>Waarom jij:</strong> ${esc(x.waarom)}</p>
${x.noot ? `<p>${esc(x.noot)}</p>` : ''}
${x.nodig ? `<p class="rd-nodig"><strong>${mits(x)}:</strong> ${esc(x.nodig)}</p>` : ''}
${wanneer(x) ? `<p class="kans-wanneer">${esc(wanneer(x))}</p>` : ''}
${x.vorig && !x.krijgt ? `<p>Gold dit ook al in ${x.vorig.jaar}? Met dezelfde gegevens was dat ongeveer ${eur(x.vorig.perJaar)} over het hele jaar. Aanvragen kan nog tot en met ${x.vorig.tot}.</p>` : ''}
${x.regels?.length ? `<p><strong>De regels van gemeente ${esc(x.gemeente)}:</strong></p><ul>${x.regels.map((r) => `<li><a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.titel)}</a></li>`).join('')}</ul>` : ''}
${x.stappen.length ? `<h4>Zo regel je het</h4><ol>${x.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
${x.papieren.length ? `<h4>Dit heb je nodig</h4><ul>${x.papieren.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
<p><strong>Kijk opnieuw:</strong> ${esc(x.opnieuw)}</p>
${knoppen(x)}</div></details>${x.soort === 'let-op' ? '' : vink(x)}</li>`;
  const groep = (kop, uitleg, l) => (l.length ? `<h3>${kop}</h3>${uitleg ? `<p>${uitleg}</p>` : ''}<ul class="rd-lijst">${l.map(rij).join('')}</ul>` : '');

  const opsom = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} en ${l[l.length - 1]}`);
  function toonUitslag({ welkom = null, nieuw = false, stil = false } = {}) {
    const u = (uitslag = radar(antwoorden(), { lokaal: lok, feiten: bedragen }));
    const erbij = u.items.filter((x) => x.soort === 'erbij');
    const kansen = erbij.filter((x) => !x.krijgt);
    const open = Object.entries(KRIJGT).length && u.antwoorden.krijgt;
    const kop = u.gemist.perMaand ? `Je laat misschien ${eur(u.gemist.perMaand)} per maand liggen` : u.totaal.perMaand ? `Je kunt misschien ${eur(u.totaal.perMaand)} per maand krijgen` : kansen.length ? `We vonden ${kansen.length} ${kansen.length === 1 ? 'regeling' : 'regelingen'} om na te kijken` : 'We vonden nu geen toeslag voor je';
    const onder = u.gemist.perMaand ? `Dat is het deel dat je nu niet krijgt. Alles samen is ongeveer ${eur(u.totaal.perMaand)} per maand aan toeslagen${u.items.some((x) => x.id === 'kinderbijslag') ? ' en kinderbijslag' : ''}.` : u.totaal.perMaand ? (open ? 'Dat is alles wat we konden uitrekenen. Van deze toeslagen mis je er geen.' : 'Dat is alles wat we konden uitrekenen, met de officiële bedragen.') : 'Verandert je inkomen, je huur of je gezin? Doe de check dan opnieuw.';
    vragen.hidden = true;
    uit.innerHTML = `<div class="rd-uitslag">
${welkom ? `<div class="rd-welkom"><p>${welkom.nu ? '<strong>Je uitslag is bijgewerkt.</strong>' : `<strong>Welkom terug.</strong> Je vorige check was op ${datumNl(welkom.datum)}.`}${welkom.v?.jaar ? ` We rekenen nu met de bedragen van ${welkom.v.jaar}.` : ''}${welkom.v && Math.abs(welkom.v.perMaand) >= 1 ? ` Het totaal is ${eur(Math.abs(welkom.v.perMaand))} per maand ${welkom.v.perMaand > 0 ? 'hoger' : 'lager'} dan ${welkom.nu ? 'eerst' : 'toen'}.` : welkom.nu ? ' Het bedrag blijft gelijk.' : ''}${welkom.v?.nieuw.length ? ` Nieuw in je lijst: ${welkom.v.nieuw.slice(0, 3).map(esc).join(', ')}${welkom.v.nieuw.length > 3 ? ` en nog ${welkom.v.nieuw.length - 3}` : ''}.` : ''}</p>${welkom.nu && !(welkom.erbij && Math.abs(welkom.v?.perMaand || 0) < 1) ? '<p>Krijg je al toeslag? Geef de verandering dan binnen 4 weken door in <a href="https://www.toeslagen.nl" rel="noopener" target="_blank">Mijn toeslagen<span class="skip"> (opent in nieuw tabblad)</span></a>. Zo hoef je later niets terug te betalen.</p>' : ''}
<p id="rd-anders">${welkom.nu ? 'Is er nog iets veranderd?' : 'Is er iets veranderd?'} Pas alleen dat aan:</p><p class="rd-anders" role="group" aria-labelledby="rd-anders">${Object.entries(ANDERS).map(([k, [t]]) => `<button type="button" class="knop-licht" data-anders="${k}">${t}</button>`).join(' ')}</p></div>` : ''}
<div class="rd-kop"><div><h3 class="rd-som" tabindex="-1" data-kop>${kop}</h3><p>${onder}</p>
<p><strong>Dit is een indicatie, geen toezegging.</strong> De instantie die het geld uitkeert, beslist.</p>
${u.opvang ? `<p>Daarnaast ongeveer ${eur(u.opvang.perMaand)} per maand kinderopvangtoeslag. Dat geld is voor je opvangkosten.</p>` : ''}
<p class="rd-tel">${Object.keys(ZEKERHEID).map((z) => [z, erbij.filter((x) => x.zeker === z).length]).filter(([, c]) => c).map(([z, c]) => `<span>${merk(z)} ${c}</span>`).join('')}</p>
<p class="rd-acties">${u.eerst.length && !gevraagd ? `<button type="button" class="knop" data-naar-eerst>Begin met ${esc(u.eerst[0].naam.replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase()))}</button> ` : ''}${bewaard ? '' : `<button type="button" class="${u.eerst.length && !gevraagd ? 'knop-licht' : 'knop'}" data-bewaar-boven>Bewaar mijn overzicht</button> `}<button type="button" class="knop-licht" data-wijzig>Antwoorden aanpassen</button>${bewaard ? '' : ' <button type="button" class="rd-link" data-opnieuw>Begin opnieuw</button>'}</p></div>
<div aria-hidden="true">${$('.rd-rechts svg').outerHTML}</div></div>
${u.klopt.length ? `<div class="rd-welkom"><p><strong>Let op: je krijgt nu ${esc(opsom(u.klopt.map((x) => x.naam.toLowerCase())))}, maar dat past niet bij wat je invulde.</strong> ${esc([...new Set(u.klopt.map((x) => x.reden))].join(' '))} Controleer je gegevens in <a href="https://www.toeslagen.nl" rel="noopener" target="_blank">Mijn toeslagen<span class="skip"> (opent in nieuw tabblad)</span></a>. Zo voorkom je dat je later moet terugbetalen.</p></div>` : ''}
${u.ontbreekt.length ? `<div class="rd-mist"><p><strong>Dit weten we nog niet:</strong> ${esc(opsom(u.ontbreekt.map((x) => x.tekst)))}. Vul het aan, dan klopt je lijst beter.</p><button type="button" class="knop-licht" data-aanvul>Vul aan</button></div>` : '<p class="rd-compleet"><strong>Je overzicht is compleet.</strong> Wat je op andere pagina’s invult, komt er vanzelf bij.</p>'}
${gevraagd ? deelBlok(true) : ''}
${u.eerst.length ? `<h3>Doe dit eerst</h3><ol class="rd-eerste">${u.eerst.map(eersteKaart).join('')}</ol>` : ''}
${gevraagd ? '' : deelBlok()}
${groep('Geld erbij', 'Klik op een regel voor de stappen en de papieren.', erbij)}
${u.antwoorden.gemeente && u.themas.length ? `<div class="rd-gemeente"><h3>Vraag het in één keer aan gemeente ${esc(u.antwoorden.gemeente)}</h3><p>Deze vraag past bij jouw uitslag. Kopieer hem en stuur hem via het contactformulier van je gemeente.</p><details><summary>Bekijk de tekst</summary><pre>${esc(vraagAanGemeente(u.antwoorden.gemeente, u.themas))}</pre></details><p class="rd-acties"><button type="button" class="knop-licht" data-brief>Kopieer de vraag</button> <a class="rd-link" href="/regelingen-gemeente/">Alle regels van je gemeente</a></p></div>` : ''}
${groep('Lagere rekeningen', '', u.items.filter((x) => x.soort === 'lager'))}
${groep('Voorkom dat je moet terugbetalen', '', u.items.filter((x) => x.soort === 'let-op'))}
${u.af.length ? `<details class="rd-af"><summary>Dit past nu niet (${u.af.length})</summary><ul>${u.af.map((x) => `<li><strong>${esc(x.naam)}:</strong> ${esc(x.reden)}</li>`).join('')}</ul></details>` : ''}
<div class="rd-bewaar" data-bewaarvak></div>
<h3>Waar we mee rekenen</h3><ul>${u.aannames.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Toeslag over ${u.alsnog.jaar} nog niet aangevraagd? Dat kan nog tot en met ${u.alsnog.tot}. <a href="/toeslagen-aanvragen/#terug">Zo doe je dat</a>.</li></ul>
<p class="rd-acties"><a class="knop-licht" href="/brief-uitleggen/" data-verder-id="briefbuddy">Een brief gekregen? BriefBuddy legt hem uit</a> <a class="rd-link" href="/besparen/" data-verder-id="besparen">Verlaag ook je vaste lasten</a>${u.antwoorden.inkomen === null ? '' : ' <a class="rd-link" href="/#check" data-verder-id="alles">Reken al je toeslagen precies na</a>'}</p>
</div>`;
    teken(u.items, uit.querySelector('.rd-kop svg'));
    bewaarVak();
    const brief = uit.querySelector('[data-brief]');
    if (brief) kopieer(brief, () => { een('radar-gemeentevraag'); return vraagAanGemeente(u.antwoorden.gemeente, u.themas); });
    plek('uit', nieuw);
    onthoud('uit');
    if (!stil) een('radar-klaar');
    if (!stil && kansen.length) een('radar-kans'); // het belangrijkste cijfer: iemand ziet iets wat hij nog niet krijgt
    if (!stil && u.gemist.perMaand) een('radar-gemist');
    const k = uit.querySelector('[data-kop]');
    k.focus({ preventScroll: true });
    (welkom ? app : uit).scrollIntoView({ block: 'start' });
  }

  function slaOp() {
    const d = new Date();
    return bewaar({ versie: 1, datum: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, jaar: uitslag.jaar, perMaand: uitslag.totaal.perMaand, ids: uitslag.items.map((x) => x.id), gedaan, antwoorden: uitslag.antwoorden });
  }
  function bewaarVak(melding = '') {
    const vak = uit.querySelector('[data-bewaarvak]');
    vak.innerHTML = `<h3>${bewaard ? 'Je lijst staat op dit apparaat' : 'Kom terug als er iets verandert'}</h3>
<p>${bewaard ? 'Open de Radar later opnieuw, dan zie je meteen wat er is veranderd. Wat je afvinkt, wordt ook bewaard.' : 'Bewaar je lijst in deze browser. De volgende keer zie je meteen of je meer of minder krijgt. Er gaat niets naar ons.'}</p>
<p class="rd-acties">${bewaard ? '<button type="button" class="knop-licht" data-wis>Wis mijn lijst</button>' : '<button type="button" class="knop" data-bewaar>Bewaar op dit apparaat</button>'} <button type="button" class="knop-licht" data-tekst>Kopieer mijn lijst</button> <button type="button" class="knop-licht" data-agenda>Zet de jaarlijkse check in mijn agenda</button> <button type="button" class="knop-licht" data-deel>Stuur de Radar naar iemand</button></p>
<p class="rd-klein">Je deadlines staan in <a href="/mijn-buddy/">Mijn Buddy</a>. Wil je geen termijn missen? <a href="/herinneringen/" data-verder-id="herinnering">Krijg een mail op het goede moment</a>. Gratis, en afmelden kan altijd.</p>
<p role="status" data-meld>${melding}</p>`;
    kopieer(vak.querySelector('[data-tekst]'), () => { een('radar-gekopieerd'); return alsTekst(uitslag, { gedaan }); });
  }
  const meld = (t) => { const m = uit.querySelector('[data-meld]'); if (m) m.textContent = t; };

  // ── Bediening ──
  form.addEventListener('input', () => { een('start-radar'); live(); if (!kort) onthoud(); });
  form.addEventListener('change', (e) => {
    // 'Ik krijg nog niets' en een toeslag sluiten elkaar uit
    if (e.target.name === 'krijgt' && e.target.checked) for (const x of alle('[name=krijgt]', form)) if ((e.target.value === 'geen') !== (x.value === 'geen')) x.checked = false;
    if (e.target.name === 'plaats') gemeente = null;
    live();
    if (!kort) onthoud();
  });
  form.elements.plaats.addEventListener('focus', () => { postcodes().catch(() => {}); lokaal().catch(() => {}); }, { once: true });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!klopt()) return;
    een('start-radar');
    if (kort) {
      if (kort.length) { naar(kort.shift()); return; }
      if (!(await zoekGemeente())) return; // ook hier: je gemeente kan net zijn ingevuld
      const v = uitslag && { ids: uitslag.items.map((x) => x.id), perMaand: uitslag.totaal.perMaand, jaar: uitslag.jaar };
      kort = null;
      if (aanvullen) { aanvullen = false; allesOpen(); toonUitslag({ stil: true }); if (bewaard) slaOp(); terugBij(); return; }
      een('radar-hercheck');
      toonUitslag({ welkom: { nu: true, v: verschil(v, radar(antwoorden(), { lokaal: lok, feiten: bedragen })) } });
      if (bewaard) slaOp();
      return;
    }
    if (volgende(stap)) { een(`radar-stap-${stap}`); naar(volgende(stap)); return; }
    if (!(await zoekGemeente())) return;
    een(`radar-stap-${stap}`);
    toonUitslag({ nieuw: true });
    if (bewaard) slaOp();
  });
  // Terug bij de regel waar je op klikte, met het nieuwe antwoord erin
  function terugBij() {
    const rij = bij && uit.querySelector(`[data-rij="${bij}"]`);
    bij = null;
    if (!rij) return;
    rij.querySelector('details').open = true;
    rij.querySelector('summary').focus({ preventScroll: true });
    rij.scrollIntoView({ block: 'center' });
  }
  async function terugZonder() {
    if (!(await zoekGemeente())) { gemeente = uitslag.antwoorden.gemeente; form.elements.plaats.value = gemeente || ''; $('[data-plaats-fout]').hidden = true; }
    kort = null; aanvullen = false; allesOpen();
    toonUitslag({ stil: true });
    terugBij();
  }
  /** Alleen de vragen die nog missen, zonder de antwoorden die we al hebben. */
  function vulHierAan(ids) {
    const open = new Set(ids);
    if (open.has('wonen')) open.add('huur').add('mede');
    if (open.has('aantal')) open.add('leeftijden').add('opvang');
    kort = [...new Set(uitslag.ontbreekt.filter((x) => ids.includes(x.id)).map((x) => x.stap))];
    aanvullen = true;
    weet = new Set(VRAGEN.filter((x) => !open.has(x)));
    uit.innerHTML = ''; vragen.hidden = false;
    naar(kort.shift());
  }
  $('[data-terug]').addEventListener('click', () => { if (kort) { terugZonder(); return; } if (history.state?.i > 0) history.back(); else naar(vorigeStap(stap) || 1, true, false); });
  addEventListener('popstate', (e) => {
    const waar = e.state?.rd;
    if (!waar) return;
    kort = null; aanvullen = false;
    if (waar === 'uit') { toonUitslag({ stil: true }); return; }
    uit.innerHTML = ''; vragen.hidden = false;
    naar(waar, true, false);
  });
  const allesOpen = () => { weet = new Set(); };
  vragen.addEventListener('click', (e) => { if (e.target.closest('[data-weet-weg]')) { allesOpen(); naar(1); } });
  uit.addEventListener('change', (e) => {
    const id = e.target.dataset.gedaan;
    if (!id) return;
    gedaan = e.target.checked ? [...new Set([...gedaan, id])] : gedaan.filter((x) => x !== id);
    e.target.closest('[data-rij]').classList.toggle('is-klaar', e.target.checked);
    teken(uitslag.items, uit.querySelector('.rd-kop svg'));
    if (e.target.checked) een('radar-geregeld');
    if (bewaard) slaOp(); else meld('Bewaar je lijst als je dit later terug wilt zien.');
  });
  uit.addEventListener('click', async (e) => {
    const l = e.target.closest('[data-verder-id], [data-aanvraag-id]');
    // Naar een rekenhulp: je antwoorden staan daar al klaar, in dit tabblad
    const mee = l?.dataset.verderId && naarRekenhulp(l.dataset.verderId, uitslag.antwoorden);
    if (mee) { try { sessionStorage.setItem(mee[0], JSON.stringify(mee[1])); } catch { /* opslag uit */ } }
    if (l) { een(l.dataset.verderId ? `radar-verder-${l.dataset.verderId}` : `radar-aanvraag-${l.dataset.aanvraagId}`); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('[data-naar-eerst]')) { een('radar-naar-eerst'); const k = uit.querySelector('.rd-eerst h4'); k.tabIndex = -1; k.focus({ preventScroll: true }); k.closest('.rd-eerst').scrollIntoView({ block: 'start' }); return; }
    if (b.matches('[data-deel-maak]')) { toonDelen(b.closest('[data-delen]'), uitslag.antwoorden); return; }
    if (b.matches('[data-hier]')) { bij = b.dataset.bij; vulHierAan([b.dataset.hier]); return; }
    if (b.matches('[data-bewaar-boven]')) {
      bewaard = slaOp();
      if (bewaard) { een('radar-bewaard'); b.outerHTML = '<span class="rd-bewaard" role="status" tabindex="-1">Bewaard op dit apparaat</span>'; uit.querySelector('.rd-bewaard').focus(); }
      bewaarVak(bewaard ? '' : 'Bewaren lukt niet. Misschien gebruik je een privévenster.');
      if (!bewaard) uit.querySelector('[data-meld]').scrollIntoView({ block: 'center' });
      return;
    }
    if (b.matches('[data-anders]')) { kort = [...ANDERS[b.dataset.anders][1]]; aanvullen = false; allesOpen(); uit.innerHTML = ''; vragen.hidden = false; naar(kort.shift()); } else if (b.matches('[data-wijzig]')) { kort = null; allesOpen(); uit.innerHTML = ''; vragen.hidden = false; naar(1); } else if (b.matches('[data-aanvul]')) {
      vulHierAan(uitslag.ontbreekt.map((x) => x.id));
    } else if (b.matches('[data-opnieuw]')) {
      try { sessionStorage.removeItem(BEZIG); } catch { /* opslag uit */ }
      history.replaceState(null, '', location.pathname);
      form.reset(); // anders vult de browser zelf de oude antwoorden weer in
      location.reload();
    } else if (b.matches('[data-bewaar]')) {
      bewaard = slaOp();
      if (bewaard) { een('radar-bewaard'); uit.querySelector('[data-bewaar-boven]')?.remove(); }
      bewaarVak(bewaard ? 'Bewaard. Je lijst staat nu op dit apparaat.' : 'Bewaren lukt niet. Misschien gebruik je een privévenster.');
      uit.querySelector('[data-wis], [data-bewaar]').focus();
    } else if (b.matches('[data-wis]')) {
      try { localStorage.removeItem(SLEUTEL); } catch { /* opslag uit */ }
      bewaard = false;
      uit.querySelector('.rd-bewaard')?.remove();
      bewaarVak('Je lijst is gewist.');
      uit.querySelector('[data-bewaar]').focus();
    } else if (b.matches('[data-agenda]')) {
      const j = new Date().getFullYear() + 1;
      download('toeslagenradar.ics', ics([{ id: 'radar-jaarcheck', datum: `${j}-01-05`, titel: `ToeslagenRadar ${j}: laat geen geld liggen`, tekst: 'De bedragen zijn op 1 januari veranderd. Doe de check opnieuw.', url: '/toeslagenradar/' }], { basis: 'https://www.toeslagbuddy.nl', naam: 'ToeslagenRadar' }), 'text/calendar');
      een('radar-agenda');
      meld('Het agendabestand is gedownload. Open het om de afspraak toe te voegen.');
    } else if (b.matches('[data-deel]')) {
      const d = { title: 'ToeslagenRadar', text: 'Doe deze gratis check en zie of je geld laat liggen. Zes korte stappen, zonder account.', url: 'https://www.toeslagbuddy.nl/toeslagenradar/?ref=deel' };
      een('radar-gedeeld');
      try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${d.text} ${d.url}`); meld('De tekst met de link is gekopieerd. Je antwoorden staan er niet in.'); } } catch { /* gesloten of geweigerd */ }
    }
  });

  // ── Vooraf invullen: bewaarde lijst, of antwoorden die je net op de startpagina gaf ──
  function vul(a) {
    const kies = (naam, w) => { const x = w === null || w === undefined ? null : form.querySelector(`[name=${naam}][value="${w}"]`); if (x) x.checked = true; };
    const zet = (naam, w) => { if (w !== null && w !== undefined && w !== 0) form.elements[naam].value = String(w).replace('.', ','); };
    aangepast = a.aangepast;
    kies('partner', a.partner === null ? null : a.partner ? 'ja' : 'nee');
    zet('leeftijd', a.leeftijd); kies('wonen', a.wonen); zet('kaleHuur', a.kaleHuur); zet('medebewoners', a.medebewoners); zet('inkomenMedebewoners', a.inkomenMedebewoners);
    kies('aantal', a.kinderen.length ? Math.min(8, a.kinderen.length) : a.aantal);
    kies('opvang', a.opvang === null ? null : a.opvang ? 'ja' : 'nee'); zet('opvangUren', a.opvangUren);
    if (a.inkomen !== null) form.elements.inkomen.value = String(a.inkomen).replace('.', ',');
    kies('spaargeld', a.spaargeld);
    a.speelt.forEach((x) => kies('speelt', x));
    if (a.krijgt) (a.krijgt.length ? a.krijgt : ['geen']).forEach((x) => kies('krijgt', x));
    toonVervolg();
    alle('[data-leeftijden] input').forEach((x, i) => { x.value = a.geschat.includes(i) ? '' : a.kinderen[i] ?? ''; });
    if (a.gemeente) { gemeente = a.gemeente; form.elements.plaats.value = a.gemeente; }
  }

  if (gevraagd) { vragen.insertAdjacentHTML('afterbegin', '<p class="delen-vraag"><strong>Je hulpverlener vroeg je dit in te vullen.</strong> Weet je iets niet? Sla het over. Aan het eind stuur je je antwoorden zelf.</p>'); een('delen-gevraagd', 'Samen regelen'); }

  const vorige = lees();
  let mee = null;
  let bezig = null;
  try {
    mee = JSON.parse(sessionStorage.getItem('tb-radar-mee') || 'null'); sessionStorage.removeItem('tb-radar-mee');
    const g = JSON.parse(sessionStorage.getItem(GEMEENTE) || 'null'); sessionStorage.removeItem(GEMEENTE);
    if (typeof g === 'string') mee = { kinderen: [], weet: [], ...mee, gemeente: g };
    bezig = JSON.parse(sessionStorage.getItem(BEZIG) || 'null');
  } catch { /* opslag uit */ }
  const hash = new URLSearchParams(location.hash.slice(1));
  const alEerder = !!history.state?.rd; // herladen of teruggekomen: dan verder waar je was
  function herstel() {
    vul(schoonAntwoorden({ ...bezig.antwoorden, kinderen: (bezig.antwoorden.kinderen || []).map((x) => getal(x) ?? 8) }));
    if (bezig.periode === 'maand') form.querySelector('[name=periode][value=maand]').checked = true;
    form.elements.inkomen.value = String(bezig.inkomen || '').slice(0, 20);
    form.elements.plaats.value = String(bezig.plaats || '').slice(0, 40);
    weet = new Set((Array.isArray(bezig.weet) ? bezig.weet : []).filter((x) => VRAGEN.includes(x)));
    klasse = Number.isInteger(bezig.klasse) ? bezig.klasse : null;
    gedaan = (Array.isArray(bezig.gedaan) ? bezig.gedaan : []).filter((x) => typeof x === 'string').slice(0, 60);
  }
  const laadGemeente = async (g) => { if (g) { try { [lok, bedragen] = await Promise.all([lokaal(), feiten().catch(() => null)]); } catch { /* dan zonder lokale regels */ } } };
  // Kom je van een andere check? Dan vullen we aan wat je al had. Had je al een uitslag, dan ga je daar meteen naar terug.
  const had = bezig?.antwoorden ? { a: schoonAntwoorden({ ...bezig.antwoorden, kinderen: (bezig.antwoorden.kinderen || []).map((x) => getal(x) ?? 8) }), klaar: bezig.waar === 'uit', gedaan: bezig.gedaan, weet: bezig.weet } : vorige ? { a: vorige.antwoorden, klaar: true, gedaan: vorige.gedaan, weet: [] } : null;
  const erbij = mee || (alEerder ? null : uitHash(location.hash));
  if (erbij && had) {
    const plaats = erbij.gemeente || '';
    const samen = schoonAntwoorden(vulAan(had.a, { ...erbij, gemeente: null }));
    vul(samen);
    if (plaats) { form.elements.plaats.value = plaats; gemeente = null; }
    gedaan = (Array.isArray(had.gedaan) ? had.gedaan : []).filter((x) => typeof x === 'string').slice(0, 60);
    bewaard = !!vorige;
    history.replaceState(history.state, '', location.pathname); // eenmaal overgenomen hoort het niet meer in het adres
    een('radar-aangevuld');
    if (had.klaar) { vragen.dataset.klaar = ''; vragen.hidden = true; uit.innerHTML = '<p role="status">We vullen je overzicht aan…</p>'; } else naar(1, false);
    (async () => {
      await laadGemeente(had.a.gemeente);
      const oud = radar(had.a, { lokaal: lok, feiten: bedragen });
      if (plaats && !((await zoekGemeente()) && gemeente)) { gemeente = had.a.gemeente; form.elements.plaats.value = had.a.gemeente || ''; $('[data-plaats-fout]').hidden = true; } // niet gevonden? Dan houden we wat er stond
      if (had.klaar) {
        toonUitslag({ welkom: { nu: true, erbij: true, v: verschil({ ids: oud.items.map((x) => x.id), perMaand: oud.totaal.perMaand, jaar: oud.jaar }, radar(antwoorden(), { lokaal: lok, feiten: bedragen })) }, stil: true });
        if (bewaard) slaOp();
        return;
      }
      weet = new Set([...(Array.isArray(had.weet) ? had.weet : []), ...(erbij.weet || []), ...weetUit(antwoorden())].filter((x) => VRAGEN.includes(x)));
      const eerste = teDoen()[0];
      if (eerste) naar(eerste, false); else toonUitslag({ stil: true });
    })();
  } else if (mee) {
    vul(schoonAntwoorden(mee));
    weet = new Set((Array.isArray(mee.weet) ? mee.weet : []).filter((x) => VRAGEN.includes(x)));
    klasse = KLASSEN[mee.klasse] ? mee.klasse : null;
    een('radar-vanaf-check');
    naar(teDoen()[0] || 1, false);
  } else if (bezig?.antwoorden && bezig.waar !== 'uit' && (alEerder || !location.hash)) {
    herstel();
    bewaard = !!vorige;
    naar(Number(bezig.waar) || 1, false);
  } else if (vorige) {
    vul(vorige.antwoorden);
    gedaan = vorige.gedaan;
    bewaard = true;
    een('radar-terug');
    naar(1, false);
    (async () => {
      await laadGemeente(vorige.antwoorden.gemeente);
      toonUitslag({ welkom: { datum: vorige.datum || new Date().toISOString().slice(0, 10), v: verschil(vorige, radar(antwoorden(), { lokaal: lok, feiten: bedragen })) } });
    })();
  } else if (bezig?.antwoorden && (alEerder || !location.hash)) {
    herstel();
    (async () => { await laadGemeente(gemeente); toonUitslag({ stil: true }); })();
  } else {
    if (bezig?.antwoorden) { herstel(); weet = new Set(); } // eerst wat je al had, daarna de situatie van die pagina
    // Vanaf een gemeentepagina of uitlegpagina: /toeslagenradar/#gemeente=Zwolle&speelt=energie&partner=nee&kinderen=1
    if (hash.get('gemeente')) form.elements.plaats.value = hash.get('gemeente').slice(0, 40);
    for (const x of (hash.get('speelt') || '').split(',')) { const el = form.querySelector(`[name=speelt][value="${x.replace(/[^a-z]/g, '')}"]`); if (el) el.checked = true; }
    for (const [vraag, naam] of [['wonen', 'wonen'], ['partner', 'partner'], ['kinderen', 'aantal'], ['opvang', 'opvang']]) {
      const x = form.querySelector(`[name=${naam}][value="${(hash.get(vraag) || '').replace(/[^a-z0-9]/g, '')}"]`);
      if (x) x.checked = true;
    }
    naar(1, false);
  }
}
