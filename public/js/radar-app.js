// ToeslagenRadar: zes vragen, één uitslag. Rekent met radar.js in de browser.
// Bewaren gebeurt alleen na een klik op 'Bewaar', en alleen op dit apparaat.
import { radar, schoonAntwoorden, spaarKeuzes, verschil, alsTekst, ZEKERHEID, KRIJGT } from './radar.js';
import { postcodeGemeente, vindGemeente, lijktPostcode, vraagAanGemeente } from './lokaal.js';
import { postcodes, lokaal, feiten } from './gemeente-data.js';
import { ics } from './buddy.js';
import { download } from './dom.js';
import { esc, eur, getal, tel, kopieer } from './hulp-gedeeld.js';

const SLEUTEL = 'toeslagbuddy-radar-v1';
const app = document.querySelector('[data-radar]');
const $ = (s, el = app) => el.querySelector(s);
const alle = (s, el = app) => [...el.querySelectorAll(s)];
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
  let kort = null; // na 'Is er iets veranderd?': alleen deze vragen nog, dan meteen de uitslag

  const radio = (naam) => form.querySelector(`[name=${naam}]:checked`)?.value ?? null;
  const vinkjes = (naam) => alle(`[name=${naam}]:checked`, form).map((x) => x.value);
  const bedrag = (naam) => getal(form.elements[naam].value);
  const perJaar = () => { const b = bedrag('inkomen'); return b === null ? null : radio('periode') === 'maand' ? Math.round(b * 12.96) : b; };
  const jn = (x) => (x === null ? null : x === 'ja');

  function antwoorden() {
    const krijgt = vinkjes('krijgt');
    const wonen = radio('wonen');
    return schoonAntwoorden({
      partner: jn(radio('partner')), leeftijd: bedrag('leeftijd'), wonen,
      kaleHuur: wonen === 'huur' ? bedrag('kaleHuur') : null, medebewoners: wonen === 'huur' ? bedrag('medebewoners') : 0, inkomenMedebewoners: wonen === 'huur' ? bedrag('inkomenMedebewoners') : null,
      kinderen: alle('[data-leeftijden] input').map((x) => getal(x.value) ?? 8), opvang: jn(radio('opvang')), opvangUren: bedrag('opvangUren'),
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
    $('[data-omgerekend]').textContent = j !== null && radio('periode') === 'maand' ? `Dat is ongeveer ${eur(j)} per jaar, met vakantiegeld.` : '';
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

  const fout = (t, veld) => {
    const m = $('[data-fout]');
    m.hidden = !t;
    m.textContent = t || '';
    alle('[aria-invalid]', form).forEach((x) => x.removeAttribute('aria-invalid'));
    if (veld) { veld.setAttribute('aria-invalid', 'true'); veld.focus(); }
    return !t;
  };
  // Alleen controleren wat iemand heeft ingevuld; leeg laten mag
  function klopt() {
    const vak = stappen[stap - 1];
    for (const x of alle('input[type=text], input[type=number]', vak)) {
      if (x.closest('[hidden]') || x.name === 'plaats' || !x.value.trim()) continue;
      const w = getal(x.value);
      if (w === null || w < 0) return fout('Vul alleen cijfers in, bijvoorbeeld 1.250.', x);
      if (x.type === 'number' && (w < Number(x.min) || w > Number(x.max))) return fout(`Vul een getal in tussen ${x.min} en ${x.max}.`, x);
    }
    return fout('');
  }
  function naar(n, focus = true) {
    stap = Math.min(N, Math.max(1, n));
    stappen.forEach((s, i) => { s.hidden = i + 1 !== stap; });
    $('[data-voortgang]').hidden = !!kort;
    $('[data-nu]').textContent = stap;
    $('.rd-balk i').style.width = `${Math.round((stap / N) * 100)}%`;
    $('[data-terug]').hidden = stap === 1 || !!kort;
    $('[data-verder]').textContent = stap === N || kort?.length === 0 ? 'Bekijk mijn uitslag' : 'Volgende';
    fout('');
    live();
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
    const eigen = `<a class="${klaar ? 'rd-link' : eerst}" href="${x.url}" data-verder-id="${x.id}">${klaar ? 'Reken het precies na' : esc(x.knop)}</a>`;
    const ambt = x.aanvraag ? `<a class="${klaar ? eerst : 'rd-link'}" href="${x.aanvraag[1]}" rel="noopener" target="_blank" data-aanvraag-id="${x.id}">${esc(x.aanvraag[0])}<span class="skip"> (opent in nieuw tabblad)</span></a>` : '';
    return `<p class="rd-acties">${klaar ? `${ambt} ${eigen}` : `${eigen} ${ambt}`}</p>`;
  }
  const mits = (x) => (['uitgerekend', 'kans'].includes(x.zeker) ? 'Voorwaarde' : 'Hangt af van');
  const vink = (x) => `<label class="rd-klaar"><input type="checkbox" data-gedaan="${x.id}"${gedaan.includes(x.id) ? ' checked' : ''}> Geregeld</label>`;

  const eersteKaart = (x, i) => `<li class="rd-eerst"><span class="rd-nr" aria-hidden="true">${i + 1}</span><div><h4>${esc(x.naam)}</h4>${bedragHtml(x)}<p>${esc(x.wat)}</p>${x.nodig ? `<p class="rd-mits"><strong>${mits(x)}:</strong> ${esc(x.nodig)}</p>` : ''}${wanneer(x) ? `<p class="kans-wanneer">${esc(wanneer(x))}</p>` : ''}${knoppen(x, i === 0)}</div></li>`;
  const rij = (x) => `<li class="rd-rij k-${x.soort}${gedaan.includes(x.id) ? ' is-klaar' : ''}" data-rij="${x.id}"><details><summary><span class="rd-naam">${esc(x.naam)}${x.krijgt ? ' <small class="rd-al">krijg je al</small>' : ''}</span>${bedragHtml(x)}${merk(x.zeker)}</summary><div class="rd-meer">
<p>${esc(x.wat)}</p>
${x.nodig ? `<p class="rd-nodig"><strong>${mits(x)}:</strong> ${esc(x.nodig)}</p>` : ''}
${wanneer(x) ? `<p class="kans-wanneer">${esc(wanneer(x))}</p>` : ''}
${x.vorig && !x.krijgt ? `<p>Gold dit ook al in ${x.vorig.jaar}? Met dezelfde gegevens was dat ongeveer ${eur(x.vorig.perJaar)} over het hele jaar. Aanvragen kan nog tot en met ${x.vorig.tot}.</p>` : ''}
${x.regels?.length ? `<p><strong>De regels van gemeente ${esc(x.gemeente)}:</strong></p><ul>${x.regels.map((r) => `<li><a href="${esc(r.url)}" rel="noopener" target="_blank">${esc(r.titel)}</a></li>`).join('')}</ul>` : ''}
${x.stappen.length ? `<h5>Zo regel je het</h5><ol>${x.stappen.map((s) => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
${x.papieren.length ? `<h5>Dit heb je nodig</h5><ul>${x.papieren.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>` : ''}
${knoppen(x)}</div></details>${x.soort === 'let-op' ? '' : vink(x)}</li>`;
  const groep = (kop, uitleg, l) => (l.length ? `<h3>${kop}</h3>${uitleg ? `<p>${uitleg}</p>` : ''}<ul class="rd-lijst">${l.map(rij).join('')}</ul>` : '');

  function toonUitslag({ welkom = null } = {}) {
    const u = (uitslag = radar(antwoorden(), { lokaal: lok, feiten: bedragen }));
    const erbij = u.items.filter((x) => x.soort === 'erbij');
    const kansen = erbij.filter((x) => !x.krijgt);
    const open = Object.entries(KRIJGT).length && u.antwoorden.krijgt;
    const kop = u.gemist.perMaand ? `Je laat misschien ${eur(u.gemist.perMaand)} per maand liggen` : u.totaal.perMaand ? `Je kunt ongeveer ${eur(u.totaal.perMaand)} per maand krijgen` : kansen.length ? `We vonden ${kansen.length} ${kansen.length === 1 ? 'regeling' : 'regelingen'} om na te kijken` : 'We vonden nu geen toeslag voor je';
    const onder = u.gemist.perMaand ? `Dat is het deel dat je nu niet krijgt. Samen kun je ongeveer ${eur(u.totaal.perMaand)} per maand aan toeslagen en kinderbijslag krijgen.` : u.totaal.perMaand ? (open ? 'Dat zijn je toeslagen en kinderbijslag samen. Van de uitgerekende toeslagen mis je er geen.' : 'Dat zijn je toeslagen en kinderbijslag samen, uitgerekend met de officiële bedragen.') : 'Verandert je inkomen, je huur of je gezin? Doe de check dan opnieuw.';
    vragen.hidden = true;
    uit.innerHTML = `<div class="rd-uitslag">
${welkom ? `<div class="rd-welkom"><p>${welkom.nu ? '<strong>Je uitslag is bijgewerkt.</strong>' : `<strong>Welkom terug.</strong> Je vorige check was op ${datumNl(welkom.datum)}.`}${welkom.v?.jaar ? ` We rekenen nu met de bedragen van ${welkom.v.jaar}.` : ''}${welkom.v && Math.abs(welkom.v.perMaand) >= 1 ? ` Het totaal is ${eur(Math.abs(welkom.v.perMaand))} per maand ${welkom.v.perMaand > 0 ? 'hoger' : 'lager'} dan ${welkom.nu ? 'eerst' : 'toen'}.` : welkom.nu ? ' Het bedrag blijft gelijk.' : ''}${welkom.v?.nieuw.length ? ` Nieuw in je lijst: ${welkom.v.nieuw.slice(0, 3).map(esc).join(', ')}${welkom.v.nieuw.length > 3 ? ` en nog ${welkom.v.nieuw.length - 3}` : ''}.` : ''}</p>${welkom.nu ? '<p>Krijg je al toeslag? Geef de verandering dan binnen 4 weken door in <a href="https://www.toeslagen.nl" rel="noopener" target="_blank">Mijn toeslagen<span class="skip"> (opent in nieuw tabblad)</span></a>. Zo hoef je later niets terug te betalen.</p>' : ''}
<p id="rd-anders">${welkom.nu ? 'Is er nog iets veranderd?' : 'Is er iets veranderd?'} Pas alleen dat aan:</p><p class="rd-anders" role="group" aria-labelledby="rd-anders">${Object.entries(ANDERS).map(([k, [t]]) => `<button type="button" class="knop-licht" data-anders="${k}">${t}</button>`).join(' ')}</p></div>` : ''}
<div class="rd-kop"><div><h3 class="rd-som" tabindex="-1" data-kop>${kop}</h3><p>${onder}</p>
${u.opvang ? `<p>Daarnaast ongeveer ${eur(u.opvang.perMaand)} per maand kinderopvangtoeslag. Dat geld is voor je opvangkosten.</p>` : ''}
<p class="rd-tel">${Object.keys(ZEKERHEID).map((z) => [z, erbij.filter((x) => x.zeker === z).length]).filter(([, c]) => c).map(([z, c]) => `<span>${merk(z)} ${c}</span>`).join('')}</p>
<p class="rd-acties"><button type="button" class="knop-licht" data-wijzig>Antwoorden aanpassen</button></p></div>
<div aria-hidden="true">${$('.rd-rechts svg').outerHTML}</div></div>
${u.eerst.length ? `<h3>Doe dit eerst</h3><ol class="rd-eerste">${u.eerst.map(eersteKaart).join('')}</ol>` : ''}
${groep('Geld erbij', 'Klik op een regel voor de stappen en de papieren.', erbij)}
${u.antwoorden.gemeente && u.themas.length ? `<div class="rd-gemeente"><h3>Vraag het in één keer aan gemeente ${esc(u.antwoorden.gemeente)}</h3><p>Deze vraag past bij jouw uitslag. Kopieer hem en stuur hem via het contactformulier van je gemeente.</p><details><summary>Bekijk de tekst</summary><pre>${esc(vraagAanGemeente(u.antwoorden.gemeente, u.themas))}</pre></details><p class="rd-acties"><button type="button" class="knop-licht" data-brief>Kopieer de vraag</button> <a class="rd-link" href="/regelingen-gemeente/">Alle regels van je gemeente</a></p></div>` : ''}
${groep('Lagere rekeningen', '', u.items.filter((x) => x.soort === 'lager'))}
${groep('Voorkom dat je moet terugbetalen', '', u.items.filter((x) => x.soort === 'let-op'))}
${u.af.length ? `<details class="rd-af"><summary>Dit past nu niet (${u.af.length})</summary><ul>${u.af.map((x) => `<li><strong>${esc(x.naam)}:</strong> ${esc(x.reden)}</li>`).join('')}</ul></details>` : ''}
<div class="rd-bewaar" data-bewaarvak></div>
<h3>Waar we mee rekenen</h3><ul>${u.aannames.map((x) => `<li>${esc(x)}</li>`).join('')}<li>Toeslag over ${u.alsnog.jaar} nog niet aangevraagd? Dat kan nog tot en met ${u.alsnog.tot}. <a href="/toeslagen-aanvragen/#terug">Zo doe je dat</a>.</li><li>Dit is een indicatie. De instantie die het geld uitkeert, beslist.</li></ul>
<p class="rd-acties"><a class="knop-licht" href="/brief-uitleggen/" data-verder-id="briefbuddy">Een brief gekregen? BriefBuddy legt hem uit</a> <a class="rd-link" href="/besparen/" data-verder-id="besparen">Verlaag ook je vaste lasten</a></p>
</div>`;
    teken(u.items, uit.querySelector('.rd-kop svg'));
    bewaarVak();
    const brief = uit.querySelector('[data-brief]');
    if (brief) kopieer(brief, () => { een('radar-gemeentevraag'); return vraagAanGemeente(u.antwoorden.gemeente, u.themas); });
    een('radar-klaar');
    if (kansen.length) een('radar-kans'); // het belangrijkste cijfer: iemand ziet iets wat hij nog niet krijgt
    if (u.gemist.perMaand) een('radar-gemist');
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
<p class="rd-klein"><a href="/herinneringen/">Liever een mail</a> op vaste momenten? Dat kan ook. Je deadlines staan in <a href="/mijn-buddy/">Mijn Buddy</a>.</p>
<p role="status" data-meld>${melding}</p>`;
    kopieer(vak.querySelector('[data-tekst]'), () => { een('radar-gekopieerd'); return alsTekst(uitslag, { gedaan }); });
  }
  const meld = (t) => { const m = uit.querySelector('[data-meld]'); if (m) m.textContent = t; };

  // ── Bediening ──
  form.addEventListener('input', () => { een('start-radar'); live(); });
  form.addEventListener('change', (e) => {
    // 'Ik krijg nog niets' en een toeslag sluiten elkaar uit
    if (e.target.name === 'krijgt' && e.target.checked) for (const x of alle('[name=krijgt]', form)) if ((e.target.value === 'geen') !== (x.value === 'geen')) x.checked = false;
    if (e.target.name === 'plaats') gemeente = null;
    live();
  });
  form.elements.plaats.addEventListener('focus', () => { postcodes().catch(() => {}); lokaal().catch(() => {}); }, { once: true });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!klopt()) return;
    een('start-radar');
    if (kort) {
      if (kort.length) { naar(kort.shift()); return; }
      const v = uitslag && { ids: uitslag.items.map((x) => x.id), perMaand: uitslag.totaal.perMaand, jaar: uitslag.jaar };
      kort = null;
      een('radar-hercheck');
      toonUitslag({ welkom: { nu: true, v: verschil(v, radar(antwoorden(), { lokaal: lok, feiten: bedragen })) } });
      if (bewaard) slaOp();
      return;
    }
    if (stap < N) { een(`radar-stap-${stap}`); naar(stap + 1); return; }
    if (!(await zoekGemeente())) return;
    een(`radar-stap-${stap}`);
    toonUitslag();
    if (bewaard) slaOp();
  });
  $('[data-terug]').addEventListener('click', () => naar(stap - 1));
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
    if (l) { een(l.dataset.verderId ? `radar-verder-${l.dataset.verderId}` : `radar-aanvraag-${l.dataset.aanvraagId}`); return; }
    const b = e.target.closest('button');
    if (!b) return;
    if (b.matches('[data-anders]')) { kort = [...ANDERS[b.dataset.anders][1]]; uit.innerHTML = ''; vragen.hidden = false; naar(kort.shift()); } else if (b.matches('[data-wijzig]')) { kort = null; uit.innerHTML = ''; vragen.hidden = false; naar(1); } else if (b.matches('[data-bewaar]')) {
      bewaard = slaOp();
      if (bewaard) een('radar-bewaard');
      bewaarVak(bewaard ? 'Bewaard. Je lijst staat nu op dit apparaat.' : 'Bewaren lukt niet. Misschien gebruik je een privévenster.');
      uit.querySelector('[data-wis], [data-bewaar]').focus();
    } else if (b.matches('[data-wis]')) {
      try { localStorage.removeItem(SLEUTEL); } catch { /* opslag uit */ }
      bewaard = false;
      bewaarVak('Je lijst is gewist.');
      uit.querySelector('[data-bewaar]').focus();
    } else if (b.matches('[data-agenda]')) {
      const j = new Date().getFullYear() + 1;
      download('toeslagenradar.ics', ics([{ id: 'radar-jaarcheck', datum: `${j}-01-05`, titel: `ToeslagenRadar ${j}: laat geen geld liggen`, tekst: 'De bedragen zijn op 1 januari veranderd. Doe de check opnieuw.', url: '/toeslagenradar/' }], { basis: 'https://www.toeslagbuddy.nl', naam: 'ToeslagenRadar' }), 'text/calendar');
      een('radar-agenda');
      meld('Het agendabestand is gedownload. Open het om de afspraak toe te voegen.');
    } else if (b.matches('[data-deel]')) {
      const d = { title: 'ToeslagenRadar', text: 'Doe deze gratis check en zie of je geld laat liggen. Zes vragen, zonder account.', url: 'https://www.toeslagbuddy.nl/toeslagenradar/?ref=deel' };
      een('radar-gedeeld');
      try { if (navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(`${d.text} ${d.url}`); meld('De tekst met de link is gekopieerd. Je antwoorden staan er niet in.'); } } catch { /* gesloten of geweigerd */ }
    }
  });

  // ── Vooraf invullen: bewaarde lijst, of antwoorden die je net op de startpagina gaf ──
  function vul(a) {
    const kies = (naam, w) => { const x = w === null || w === undefined ? null : form.querySelector(`[name=${naam}][value="${w}"]`); if (x) x.checked = true; };
    const zet = (naam, w) => { if (w !== null && w !== undefined && w !== 0) form.elements[naam].value = String(w).replace('.', ','); };
    kies('partner', a.partner === null ? null : a.partner ? 'ja' : 'nee');
    zet('leeftijd', a.leeftijd); kies('wonen', a.wonen); zet('kaleHuur', a.kaleHuur); zet('medebewoners', a.medebewoners); zet('inkomenMedebewoners', a.inkomenMedebewoners);
    if (a.kinderen.length) kies('aantal', Math.min(6, a.kinderen.length));
    kies('opvang', a.opvang === null ? null : a.opvang ? 'ja' : 'nee'); zet('opvangUren', a.opvangUren);
    if (a.inkomen !== null) form.elements.inkomen.value = String(a.inkomen).replace('.', ',');
    kies('spaargeld', a.spaargeld);
    a.speelt.forEach((x) => kies('speelt', x));
    if (a.krijgt) (a.krijgt.length ? a.krijgt : ['geen']).forEach((x) => kies('krijgt', x));
    toonVervolg();
    alle('[data-leeftijden] input').forEach((x, i) => { x.value = a.kinderen[i] ?? ''; });
    if (a.gemeente) { gemeente = a.gemeente; form.elements.plaats.value = a.gemeente; }
  }

  naar(1, false);
  const vorige = lees();
  let mee = null;
  try { mee = JSON.parse(sessionStorage.getItem('tb-radar-mee') || 'null'); sessionStorage.removeItem('tb-radar-mee'); } catch { /* opslag uit */ }
  const hash = new URLSearchParams(location.hash.slice(1));
  if (mee) {
    vul(schoonAntwoorden(mee));
    een('radar-vanaf-check');
    naar(mee.inkomen > 0 ? 5 : 1, false);
  } else if (vorige) {
    vul(vorige.antwoorden);
    gedaan = vorige.gedaan;
    bewaard = true;
    een('radar-terug');
    (async () => {
      if (vorige.antwoorden.gemeente) { try { [lok, bedragen] = await Promise.all([lokaal(), feiten().catch(() => null)]); } catch { /* dan zonder lokale regels */ } }
      toonUitslag({ welkom: { datum: vorige.datum || new Date().toISOString().slice(0, 10), v: verschil(vorige, radar(antwoorden(), { lokaal: lok, feiten: bedragen })) } });
    })();
  } else {
    // Vanaf een gemeentepagina of uitlegpagina: /toeslagenradar/#gemeente=Zwolle&speelt=energie&partner=nee&kinderen=1
    if (hash.get('gemeente')) form.elements.plaats.value = hash.get('gemeente').slice(0, 40);
    for (const x of (hash.get('speelt') || '').split(',')) { const el = form.querySelector(`[name=speelt][value="${x.replace(/[^a-z]/g, '')}"]`); if (el) el.checked = true; }
    for (const [vraag, naam] of [['wonen', 'wonen'], ['partner', 'partner'], ['kinderen', 'aantal']]) {
      const x = form.querySelector(`[name=${naam}][value="${(hash.get(vraag) || '').replace(/[^a-z0-9]/g, '')}"]`);
      if (x) x.checked = true;
    }
    toonVervolg();
    live();
  }
}
