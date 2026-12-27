// Het begeleide gesprek van Helder (de motor staat in src/calc/helder-gids.js):
// kies een doel, zie in één oogopslag wat Helder nodig heeft, beantwoord één
// vraag tegelijk en krijg het resultaat. Er wordt niets verstuurd of bewaard.
import { DOELEN, doelVan, SLOTS, nodig, volgende, lijst, leesAntwoord, resultaat, tussenstand, toon, uitZin, hergebruik } from './helder-gids.js';
import { euro } from './toeslagen.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icoon = (naam) => `<svg class="ico" aria-hidden="true" focusable="false"><use href="/img/iconen.svg#${naam}"/></svg>`;
const rustig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const VRAAGZIN = /\?\s*$|^\s*(hoe|wanneer|waarom|wat|welke|wie|waar|kan|mag|moet|krijg|telt|geldt)\b/i;

/** De kaarten waarmee je begint. `eerst` is het doel dat bij de pagina past. */
export function doelenHtml(eerst, { klein = false, zonder = null } = {}) {
  const rij = DOELEN.filter((d) => d.id !== zonder).sort((a, b) => (b.id === eerst) - (a.id === eerst));
  return klein
    ? `<div class="hg-kort" role="group" aria-label="Kies een onderwerp">${rij.map((d) => `<button type="button" class="hb-chip" data-hg-doel="${d.id}">${esc(d.naam)}</button>`).join('')}</div>`
    : `<div class="hg-doelen" role="group" aria-label="Waarmee kan Helder je helpen?">${rij.map((d) => `<button type="button" class="hg-doel${d.id === eerst ? ' hg-eerst' : ''}" data-hg-doel="${d.id}">${icoon(d.icoon)}<span class="hg-doel-naam">${esc(d.naam)}</span><span class="hg-doel-uitleg">${esc(d.uitleg)}</span></button>`).join('')}</div>`;
}

const link = ([u, t], klasse) => `<a class="${klasse}" href="${esc(u)}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${esc(t)}</a>`;
const knoppen = (links, max = 3, tweede = false) => (links.length ? `<p class="hb-acties">${links.slice(0, max).map((l, i) => link(l, i === 0 && !tweede ? 'knop' : 'knop-licht')).join(' ')}</p>` : '');
const notenHtml = (n) => n.map((x) => `<p class="subtiel">${esc(x)}</p>`).join('');

function rechtHtml(r) {
  const met = r.rijen.filter((x) => x.recht);
  const zonder = r.rijen.filter((x) => !x.recht);
  const kop = r.totaal
    ? `<p class="hg-kop">Je krijgt waarschijnlijk ongeveer</p><p class="hg-groot">${euro(r.totaal)} <span>per maand</span></p>`
    : '<p class="hg-kop">Met deze gegevens krijg je waarschijnlijk geen toeslag.</p>';
  return `${kop}
${met.length ? `<ul class="hg-rijen">${met.map((x) => `<li><a href="${x.url}">${x.naam}</a> <strong>${euro(x.perMaand)}</strong></li>`).join('')}</ul>` : ''}
${zonder.length ? `<p class="subtiel">Waarschijnlijk niet: ${zonder.map((x) => `<a href="${x.url}">${x.naam.toLowerCase()}</a>${x.reden ? ` (${esc(x.reden.replace(/\.$/, '').replace(/^./, (c) => c.toLowerCase()))})` : ''}`).join(', ')}.</p>` : ''}
${notenHtml(r.noten)}
<p class="subtiel">Indicatie met de bedragen van ${r.jaar}. Dienst Toeslagen beslist.</p>
${r.mee ? `<p class="hb-acties"><a class="knop" href="/toeslagenradar/" data-radar-mee="${esc(JSON.stringify(r.mee))}">Zoek alles op in de Radar</a></p>` : ''}
${knoppen(r.totaal ? [['/toeslagen-aanvragen/', 'Zo vraag je het aan'], ['/#check', 'Reken precies na'], ...(r.opvang ? [['/kinderopvangtoeslag-berekenen/', 'Kinderopvangtoeslag']] : [])] : [['/kansen/', 'Bekijk je andere kansen'], ['/#check', 'Reken precies na']], 3, !!r.mee)}
${r.laag ? '<p><button type="button" class="knop-licht" data-hg-doel="gemeente">Zoek ook hulp van mijn gemeente</button></p>' : ''}`;
}

function veranderHtml(r) {
  const v = r.verschil;
  const kop = v === null
    ? `<p class="hg-kop">Met je nieuwe huur krijg je ongeveer</p><p class="hg-groot">${euro(r.na)} <span>per maand</span></p>`
    : v === 0 ? '<p class="hg-kop">Je toeslag blijft waarschijnlijk ongeveer gelijk.</p>'
      : `<p class="hg-kop">Je krijgt waarschijnlijk ongeveer</p><p class="hg-groot ${v < 0 ? 'hg-min' : 'hg-plus'}">${euro(Math.abs(v))} <span>per maand ${v < 0 ? 'minder' : 'meer'}</span></p>`;
  const tabel = r.rijen.length ? `<ul class="hg-rijen">${r.rijen.map((x) => `<li><a href="${x.url}">${x.naam}</a> <strong>${x.voor === null ? euro(x.na) : `${euro(x.voor)} → ${euro(x.na)}`}</strong></li>`).join('')}</ul>` : '';
  return `${kop}${tabel}
<p class="hb-reken-kop">Dit doe je nu</p><ol>${r.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
${notenHtml(r.noten)}<p class="subtiel">Indicatie per maand met de bedragen van ${r.jaar}, als de verandering het hele jaar geldt.</p>
${knoppen(r.links)}`;
}

function stappenHtml(r) {
  const reg = r.regeling && !r.regeling.fout ? `<div class="hg-regeling"><p class="hg-kop">In ${r.regeling.maanden} maanden betaal je</p><p class="hg-groot">${euro(r.regeling.maandbedrag, 2)} <span>per maand</span></p><p class="subtiel">Daar komt naar schatting ${euro(r.regeling.rente)} rente bij. Sneller aflossen mag.</p></div>` : '';
  return `<p class="hb-kop">${esc(r.kop)}</p>
${r.spoed ? '<p class="hg-spoed"><strong>Dit heeft haast.</strong> Doe vandaag nog iets.</p>' : ''}
${r.uitleg ? `<p>${esc(r.uitleg)}</p>` : ''}${reg}
<p class="hb-reken-kop">Dit doe je nu</p><ol>${r.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>
${knoppen(r.links)}
${r.bel ? `<p class="hg-bel">${r.bel.map(([nr, t, wie]) => `<a href="tel:${nr}">${t}</a> ${esc(wie)}`).join('<br>')}</p>` : ''}
${r.hulp ? `<p><button type="button" class="knop-licht" data-hg-doel="gemeente">Hulp van mijn gemeente zoeken</button></p>` : ''}`;
}

let teller = 0;

/**
 * @param {object} o
 * @param {HTMLElement} o.root     het blok van Helder
 * @param {Function} o.voegToe     (wie, html) => element: een bericht in het gesprek
 * @param {Function} o.briefHtml   (uitleg) => html
 * @param {Function} o.gemeenteHtml async (plaats) => html of null
 * @param {Function} o.klaar       (element) na een resultaat
 * @param {Function} o.tel         telt alleen vaste woorden
 */
export function maakGids({ root, voegToe, briefHtml, gemeenteHtml, klaar, tel }) {
  const gesprek = root.querySelector('.hb-gesprek');
  const paneel = document.createElement('section');
  paneel.className = 'hg-nodig';
  paneel.hidden = true;
  paneel.setAttribute('aria-label', 'Dit heeft Helder van je nodig');
  gesprek.before(paneel);

  let doel = null;
  let a = {};
  let bezigMet = null; // de vraag die nu openstaat
  let vak = null; // het antwoordvak onder de vraag
  let beurt = 0;

  const chipKlaar = (x) => `<li class="klaar"><button type="button" data-hg-wijzig="${x.id}" aria-label="${esc(x.label)}: ${esc(x.waarde)}. Wijzig">${icoon('vink')}<span>${esc(x.waarde)}</span></button></li>`;

  function toonLijst() {
    if (!doel) { paneel.hidden = true; return; }
    const l = lijst(doel, a);
    const af = l.filter((x) => x.klaar).length;
    const stand = tussenstand(doel, a);
    // Alles bekend: de lijst verhuist naar het antwoord ('Klopt iets niet?')
    paneel.hidden = af === l.length;
    paneel.innerHTML = `<div class="hg-nodig-kop"><p><strong>Dit heb ik van je nodig</strong> <span class="hg-stand">${af} van ${l.length}</span></p><button type="button" class="hg-stop">Stop</button></div>
<progress class="hg-balk" max="${l.length}" value="${af}" aria-label="Voortgang">${af} van ${l.length}</progress>
${af ? `<ul class="hg-lijst hg-af" aria-label="Al verteld">${l.filter((x) => x.klaar).map(chipKlaar).join('')}</ul>` : ''}
<ul class="hg-lijst" aria-label="Nog nodig">${l.filter((x) => !x.klaar).map((x) => `<li class="${x.nu ? 'nu' : ''}"${x.nu ? ' aria-current="step"' : ''}><span class="hg-open">${esc(x.label)}</span></li>`).join('')}</ul>
${stand !== null ? `<p class="hg-tussen">Tot nu toe: ongeveer <strong>${euro(stand)}</strong> per maand</p>` : ''}`;
    const rij = paneel.querySelector('.hg-af');
    if (rij) rij.scrollLeft = rij.scrollWidth;
  }

  function sluitVak() { vak?.remove(); vak = null; }

  const oudeLijstenWeg = () => gesprek.querySelectorAll('.hg-verteld').forEach((e) => e.remove());

  function stop() {
    doel = null; bezigMet = null; beurt++;
    sluitVak();
    gesprek.querySelectorAll('.hb-typt').forEach((e) => e.remove());
    paneel.hidden = true;
    root.classList.remove('hg-bezig');
  }

  async function wacht(mijn) {
    if (rustig()) return beurt === mijn;
    const t = document.createElement('div');
    t.className = 'hb-typt';
    t.setAttribute('aria-hidden', 'true');
    t.innerHTML = '<i></i><i></i><i></i>';
    gesprek.append(t);
    t.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    await new Promise((r) => { setTimeout(r, 420); });
    t.remove();
    return beurt === mijn;
  }

  // Het antwoordvak: knoppen of één invoerveld, altijd met een uitweg
  function maakVak(id, labelId) {
    const s = SLOTS[id];
    const v = document.createElement('div');
    v.className = 'hg-antwoord';
    v.setAttribute('role', 'group');
    v.setAttribute('aria-labelledby', labelId);
    const weet = s.weetNiet ? '<button type="button" class="hg-weetniet" data-hg-weetniet>Weet ik niet</button>' : '';
    if (s.soort === 'keuze') {
      v.innerHTML = s.keuzes(a).map((k) => `<button type="button" class="hg-keuze" data-hg-waarde="${esc(k[0])}">${esc(k[1])}</button>`).join('') + weet;
    } else {
      const n = `hg-in-${teller}`;
      const veld = s.soort === 'bedrag'
        ? `<span class="hg-euro"><span aria-hidden="true">€</span><input id="${n}" name="w" type="text" inputmode="decimal" autocomplete="off" aria-labelledby="${labelId}" maxlength="12"></span>`
        : s.soort === 'datum' ? `<input id="${n}" name="w" type="date" aria-labelledby="${labelId}">`
          : `<input id="${n}" name="w" type="text" autocomplete="${s.soort === 'plaats' ? 'postal-code' : 'off'}" aria-labelledby="${labelId}" maxlength="60" placeholder="${s.soort === 'plaats' ? '3511 AB' : '3 en 7'}">`;
      const per = s.perJaar ? `<span class="hg-per" role="radiogroup" aria-label="Per maand of per jaar">${['maand', 'jaar'].map((p, i) => `<label><input type="radio" name="per" value="${p}"${i ? '' : ' checked'}><span>per ${p}</span></label>`).join('')}</span>` : '';
      const snel = s.snel ? `<span class="hg-snel">${s.snel(a).map((b) => `<button type="button" class="hb-chip" data-hg-snel="${b}">${b ? `Rond ${euro(b)}` : 'Geen inkomen'}</button>`).join('')}</span>` : '';
      v.innerHTML = `${s.geen ? `<button type="button" class="hg-keuze" data-hg-geen>${esc(s.geen)}</button>` : ''}<form class="hg-form" novalidate>${veld}${per}<button type="submit" class="knop hg-verder">Verder</button></form>${snel}${weet}`;
    }
    v.insertAdjacentHTML('beforeend', '<p class="hg-fout" role="alert"></p>');
    return v;
  }

  async function stelVraag({ opnieuw = false } = {}) {
    const id = volgende(doel, a);
    toonLijst();
    if (!id) return rondAf();
    const mijn = ++beurt;
    bezigMet = id;
    sluitVak();
    if (!opnieuw && !(await wacht(mijn))) return undefined;
    const s = SLOTS[id];
    const labelId = `hg-v-${++teller}`;
    const bericht = voegToe('helder', `<p class="hg-vraag" id="${labelId}">${esc(s.vraag(a))}</p>${s.hulp ? `<p class="subtiel">${esc(s.hulp)}</p>` : ''}`);
    vak = maakVak(id, labelId);
    gesprek.append(vak);
    // Eerst het antwoordvak in beeld, dan de vraag: die mag nooit onder de lijst schuiven
    const kop = root.closest('.chat-paneel') ? 0 : document.querySelector('header')?.offsetHeight || 0;
    bericht.style.scrollMarginTop = `${paneel.offsetHeight + kop + 10}px`;
    vak.scrollIntoView({ block: 'nearest' });
    bericht.scrollIntoView({ block: 'nearest' });
    // Toetsenbord en schermlezer gaan mee naar de nieuwe vraag; op de telefoon springt het toetsenbord niet vanzelf open
    const veld = vak.querySelector('input:not([type=radio])');
    if (veld && matchMedia('(hover: hover)').matches) veld.focus({ preventScroll: true });
    else { vak.tabIndex = -1; vak.focus({ preventScroll: true }); }
    return undefined;
  }

  function neem(id, waarde, extra = {}, getypt = false) {
    a = { ...a, ...extra, [id]: waarde };
    // Een ander antwoord kan latere antwoorden onzin maken (andere afzender, andere brief)
    if (id === 'afzender') { delete a.brief; delete a.datum; }
    if (id === 'brief') delete a.datum;
    if (id === 'woning' && waarde !== 'huur') delete a.huur;
    if (id === 'wonen' || id === 'woning') delete a.vermogen;
    if (id === 'product') delete a.contract;
    sluitVak();
    if (!getypt) voegToe('jij', `<p>${esc(toon(id, a))}</p>`);
    bezigMet = null;
    stelVraag();
  }

  async function rondAf() {
    const mijn = ++beurt;
    sluitVak();
    if (!(await wacht(mijn))) return;
    const r = resultaat(doel, a);
    const d = doel;
    let html;
    if (r.soort === 'gemeente') {
      html = await gemeenteHtml(r.plaats);
      if (beurt !== mijn) return;
      if (!html) {
        delete a.plaats;
        voegToe('helder', '<p>Die postcode of gemeente ken ik niet. Controleer hem nog even.</p>');
        stelVraag();
        return;
      }
    } else html = r.soort === 'recht' ? rechtHtml(r) : r.soort === 'verandert' ? veranderHtml(r) : r.soort === 'brief' ? briefHtml(r.brief) : stappenHtml(r);
    const el = voegToe('helder', `${html}<div class="hg-nog"><p class="hb-reken-kop">Kan ik nog iets voor je doen?</p>${doelenHtml(null, { klein: true, zonder: d })}</div>`);
    const verteld = lijst(d, a);
    if (verteld.length) el.querySelector('.hg-nog').insertAdjacentHTML('beforebegin', `<details class="hg-verteld"><summary>Klopt iets niet? Wijzig wat je vertelde</summary><ul class="hg-lijst">${verteld.map(chipKlaar).join('')}</ul></details>`);
    el.classList.add('hg-resultaat');
    root.classList.remove('hg-bezig');
    bezigMet = null;
    klaar(el);
    el.scrollIntoView({ block: 'start', behavior: rustig() ? 'auto' : 'smooth' });
    el.tabIndex = -1;
    el.focus({ preventScroll: true });
    tel(`helder-gids-${d}-klaar`);
  }

  function start(id, bekend = {}) {
    const d = doelVan(id);
    if (!d) return;
    const oud = { ...hergebruik(a), ...bekend };
    doel = id;
    a = {};
    // Alleen wat bij dit doel hoort; de rest vraagt Helder pas als het nodig is
    for (let i = 0; i < 8; i++) for (const k of nodig(id, a)) if (oud[k] !== undefined) a[k] = oud[k];
    root.classList.add('hg-bezig');
    oudeLijstenWeg();
    const weetAl = nodig(id, a).filter((k) => a[k] !== undefined && k !== 'verandering' && k !== 'schuld' && k !== 'afzender' && k !== 'product').map((k) => toon(k, a));
    const inleiding = {
      recht: 'Dan reken ik het voor je uit met een paar korte vragen. Een schatting is genoeg.',
      brief: 'Ik leg uit wat je brief betekent, wat je moet doen en vóór wanneer.',
      betalen: 'Vervelend. We zoeken samen uit wat je nu het beste kunt doen.',
      verandert: 'Goed dat je het nu al nakijkt. Zo voorkom je dat je moet terugbetalen of geld misloopt.',
      gemeente: 'Elke gemeente heeft eigen regelingen. Ik zoek ze op in de regelingenbank van de overheid.',
      lager: 'Goed plan. Ik wijs je de snelste weg.',
    }[id];
    voegToe('helder', `<p>${esc(inleiding)}</p>${weetAl.length ? `<p class="subtiel">Ik weet al: ${esc(weetAl.join(', '))}.</p>` : ''}`);
    tel(`helder-gids-${id}`);
    stelVraag();
  }

  /** Een getypt of ingesproken antwoord. true = verwerkt, false = laat de vraagbaak antwoorden */
  function antwoord(tekst) {
    if (!doel || !bezigMet) return false;
    const id = bezigMet;
    if (VRAAGZIN.test(tekst) && tekst.trim().length > 4) return false;
    const zin = tekst.trim().split(/\s+/).length > 2 ? uitZin(tekst) : {};
    const past = Object.fromEntries(Object.entries(zin).filter(([k]) => a[k] === undefined && k !== id && nodig(doel, { ...a, ...zin }).includes(k)));
    const r = zin[id] !== undefined ? { waarde: zin[id] } : leesAntwoord(id, tekst, a);
    if (r && 'waarde' in r) { neem(id, r.waarde, past, true); return true; }
    if (r) { voegToe('helder', `<p>${esc(r.fout || r.hulp)}</p>`); if (vak) { gesprek.append(vak); vak.scrollIntoView({ block: 'nearest' }); } return true; }
    return false;
  }

  function meld(t) {
    const p = vak?.querySelector('.hg-fout');
    if (p) p.textContent = t;
    vak?.querySelector('input:not([type=radio])')?.focus({ preventScroll: true });
  }

  function verwerk(r) {
    if (!r) return meld(SLOTS[bezigMet].hulp || 'Dat antwoord begrijp ik niet. Probeer het anders.');
    if ('waarde' in r) return neem(bezigMet, r.waarde);
    return meld(r.fout || r.hulp);
  }

  root.addEventListener('submit', (e) => {
    if (!e.target.matches('.hg-form')) return;
    e.preventDefault();
    const w = e.target.w.value.trim();
    const per = e.target.per?.value;
    if (!w) return meld(SLOTS[bezigMet].soort === 'datum' ? 'Kies een datum, of tik op “Weet ik niet”.' : 'Vul eerst iets in.');
    // Vult iemand 32000 in bij 'per maand', dan is dat bijna zeker een jaarbedrag
    const plat = leesAntwoord(bezigMet, w, a);
    verwerk(per && plat?.waarde?.per !== 'jaar' ? leesAntwoord(bezigMet, `${w} per ${per}`, a) : plat);
  });
  root.addEventListener('click', (e) => {
    const k = e.target.closest('button');
    if (!k) return;
    const x = k.dataset;
    if (x.hgWaarde !== undefined) neem(bezigMet, x.hgWaarde);
    else if (x.hgGeen !== undefined) neem(bezigMet, []);
    else if (x.hgSnel !== undefined) neem(bezigMet, SLOTS[bezigMet].perJaar ? { bedrag: Number(x.hgSnel), per: 'maand' } : Number(x.hgSnel));
    else if (x.hgWeetniet !== undefined) verwerk(leesAntwoord(bezigMet, 'weet ik niet', a));
    else if (x.hgWijzig) { delete a[x.hgWijzig]; root.classList.add('hg-bezig'); oudeLijstenWeg(); stelVraag(); }
    else if (k.matches('.hg-stop')) stop();
  });

  return {
    start,
    stop: () => { stop(); a = {}; },
    antwoord,
    actief: () => !!(doel && bezigMet),
    herhaal: () => { if (doel && bezigMet) stelVraag({ opnieuw: true }); },
  };
}
