// Helder – vraagbaak in de browser (de motor staat in src/calc/vraagbaak.js): typen of inspreken, direct antwoord.
// Antwoorden komen uit de gecontroleerde teksten van de site (vraagbaak-index.json)
// en uit de rekenmotor. Niets wordt opgeslagen of verstuurd; alleen bij inspreken
// zet de browser zelf spraak om in tekst (in Chrome gebeurt dat via Google).
import { maakZoeker, beantwoord } from './vraagbaak.js';
import { euro } from './toeslagen.js';
import { datumTekst } from './buddy.js';
import { onderwerpenIn } from './onderwerpen.js';

const versie = new URL(import.meta.url).searchParams.get('v') || '';
const NAMEN = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget', kinderbijslag: 'Kinderbijslag' };
const VOORBEELDEN = [
  'Ik verdien € 2.200 per maand en betaal € 800 huur',
  'Moet ik mijn toeslag terugbetalen?',
  'Ik heb een brief van Toeslagen gekregen',
  'Krijg ik zorgtoeslag als student?',
  'We wonen samen en hebben 2 kinderen van 3 en 7',
  'Hoe hoog is het eigen risico?',
];

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const tel = (pad) => { try { window.goatcounter?.count?.({ path: pad, title: 'Helder', event: true }); } catch { /* statistiek mag nooit iets breken */ } };

let zoekerBelofte = null;
const zoeker = () => (zoekerBelofte ||= fetch(`/js/vraagbaak-index.json?v=${versie}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(maakZoeker));

function berekeningHtml(b, s) {
  if (!b.length) return '';
  const rijen = b.map(({ soort, url, r }) => r.recht
    ? `<li><a href="${url}">${NAMEN[soort]}</a>: <strong>ongeveer ${euro(r.perMaand)} per maand</strong>${r.bedragenVan && r.bedragenVan !== r.jaar ? ` <span class="subtiel">(met de bedragen van ${r.bedragenVan})</span>` : ''}</li>`
    : `<li><a href="${url}">${NAMEN[soort]}</a>: waarschijnlijk geen recht${r.reden ? ` – ${esc(r.reden)}` : ''}</li>`).join('');
  const aannames = [];
  if (s.inkomen !== undefined) aannames.push(`inkomen ${euro(s.inkomen)} per jaar${s.inkomenPerMaand ? ` (12 × ${euro(s.inkomen / 12)})` : ''}`);
  aannames.push(s.partner ? 'met toeslagpartner' : 'zonder toeslagpartner');
  if (s.huur !== undefined) aannames.push(`kale huur ${euro(s.huur)} per maand`);
  if (s.kinderen?.length) aannames.push(s.kinderenOnbekend ? `${s.kinderen.length} kind(eren), leeftijd onbekend (ik reken met 8 jaar)` : `kinderen van ${s.kinderen.join(', ')} jaar`);
  if (s.vermogen !== undefined) aannames.push(`vermogen ${euro(s.vermogen)}`);
  if (s.leeftijd !== undefined) aannames.push(`leeftijd ${s.leeftijd}`);
  const noten = [];
  if (s.netto) noten.push('Toeslagen rekenen met je <strong>bruto</strong> inkomen. Je noemde een netto bedrag; je bruto inkomen is hoger, dus je toeslag is waarschijnlijk lager.');
  if (s.inkomenPerMaand) noten.push('Krijg je vakantiegeld of een 13e maand? Dan is je jaarinkomen hoger.');
  return `<div class="hb-reken"><p class="hb-reken-kop">Uitgerekend voor jouw situatie <span class="subtiel">(indicatie ${b[0].jaar})</span></p>
<ul>${rijen}</ul>
<p class="subtiel">Ik ging uit van: ${aannames.join(', ')}. Klopt iets niet? Zeg het gewoon, bijvoorbeeld “met partner” of “huur 750”.</p>
${noten.map((n) => `<p class="subtiel">${n}</p>`).join('')}
<p><a class="knop-licht" href="/#check">Doe de complete check</a></p></div>`;
}

function bronHtml(d) {
  const delen = [];
  if (d.b?.length) delen.push(`Officiële bron: ${d.b.map(([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`).join(' · ')}`);
  delen.push(`Uit: <a href="${esc(d.u)}">${esc(d.pt || d.t)}</a>`);
  return `<p class="hb-bron">${delen.join('<br>')}</p>`;
}

// Bezwaar, herziening of in gebreke stellen: de termijn en een knop naar de brievenmaker
function briefHtml(b) {
  if (!b) return '';
  if (b.wat === 'traag') return `<div class="hb-reken"><p class="hb-reken-kop">Dienst Toeslagen te laat?</p><p>Is hun beslistermijn voorbij, dan kun je ze <strong>in gebreke stellen</strong>. Ze krijgen dan nog 2 weken. De brievenmaker rekent uit of het al mag en maakt de brief.</p><p><a class="knop" href="${esc(b.url)}">Maak je brief →</a></p></div>`;
  let termijn = '<p>Bezwaar maken kan tot <strong>6 weken na de datum op de brief</strong>. Noem de datum van je brief, dan reken ik uit tot wanneer.</p>';
  if (b.uiterlijk && !b.verlopen) termijn = `<p>Je brief is van <strong>${datumTekst(b.datum)}</strong>. Bezwaar maken kan tot en met <strong>${datumTekst(b.uiterlijk)}</strong> (${b.dagenOver === 0 ? 'vandaag' : `nog ${b.dagenOver} dagen`}). Verstuur je brief een paar dagen eerder.</p>`;
  if (b.uiterlijk && b.verlopen) termijn = `<p>Je brief is van <strong>${datumTekst(b.datum)}</strong>. De 6 weken voor bezwaar zijn voorbij. Je kunt Dienst Toeslagen wel vragen de beslissing te <strong>herzien</strong>: dat kan tot 5 jaar na het einde van het toeslagjaar.</p>`;
  const extra = b.brief === 'voorschot' ? '<p class="subtiel">Klopt je voorschot niet door je inkomen, huur of opvang? Dan is geen bezwaar nodig: geef het door in Mijn toeslagen.</p>' : b.brief === 'definitief' ? '<p class="subtiel">Tegen een definitieve berekening gebruik je het officiële bezwaarformulier. De brievenmaker geeft je de tekst om in te vullen.</p>' : '';
  return `<div class="hb-reken"><p class="hb-reken-kop">Bezwaar of herziening</p>${termijn}${extra}<p><a class="knop" href="${esc(b.url)}">Maak je brief in 2 minuten →</a></p></div>`;
}

function antwoordHtml(r) {
  if (r.soort === 'bsn') return '<p><strong>Let op: typ nooit je BSN in.</strong> Ik heb je vraag niet gebruikt. Je hebt je BSN hier niet nodig.</p>';
  if (r.soort === 'praat') {
    if (r.praat === 'groet') return '<p>Hoi! Ik ben Helder. Stel je vraag of vertel je situatie, dan zoek ik het antwoord op of reken ik het voor je uit.</p>';
    if (r.praat === 'dank') return '<p>Graag gedaan! Nog een vraag? Typ of zeg hem gewoon.</p>';
    return '<p>Ik ben Helder, een <strong>automatische vraagbaak</strong> en geen mens. Mijn antwoorden komen uit de gecontroleerde teksten van ToeslagBuddy, met de officiële bron erbij, en ik reken met dezelfde rekenmotor als de rekenhulpen. Ik verzin niets en bewaar niets.</p>';
  }
  const delen = [briefHtml(r.brief), berekeningHtml(r.berekening, r.situatie)];
  // Alleen een situatie verteld en uitgerekend: geen los tekstantwoord erachter, wel verder lezen
  const alleenSom = r.berekening.length && !r.vraagt;
  const meer = alleenSom && r.beste ? [r.beste, ...(r.meer || [])].slice(0, 3) : r.meer;
  if (r.beste && r.soort !== 'onbekend' && !alleenSom) {
    const d = r.beste;
    if (r.soort === 'twijfel') delen.push('<p class="subtiel">Ik weet niet zeker of dit je vraag beantwoordt, maar dit lijkt erop:</p>');
    if (d.s === 'faq') delen.push(`<p class="hb-kop">${esc(d.v)}</p><p>${esc(d.a)}</p>`);
    else delen.push(`<p class="hb-kop">${esc(d.t)}</p><p>${esc(d.p)}</p>`);
    delen.push(bronHtml(d));
  }
  if (r.vraagNaar?.includes('inkomen')) delen.push('<p>Wil je dat ik het uitreken? Vertel me je <strong>inkomen</strong> (per maand of per jaar), of je <strong>samenwoont</strong>, je <strong>huur</strong> en of je <strong>kinderen</strong> hebt.</p>');
  else if (r.vraagNaar?.includes('huur')) delen.push('<p>Voor huurtoeslag heb ik ook je <strong>kale huur</strong> nodig, bijvoorbeeld “huur 750”.</p>');
  if (r.soort === 'onbekend' && !r.berekening.length) {
    delen.push('<p>Daar heb ik geen goed antwoord op. Probeer het anders te zeggen, of kies hieronder een onderwerp.</p><p>Liever iemand spreken? Bel gratis de BelastingTelefoon: <a href="tel:08000543">0800 0543</a>. Hulp bij geldzorgen: Geldfit, <a href="tel:08008115">0800 8115</a>.</p>');
  }
  if (meer?.length && (r.soort !== 'onbekend' || alleenSom)) delen.push(`<p class="hb-meer">Meer hierover: ${meer.map((d) => `<a href="${esc(d.u)}">${esc(d.s === 'faq' ? d.v : d.t)}</a>`).join(' · ')}</p>`);
  return delen.join('\n');
}

// Korte tekst om voor te lezen
function voorleesTekst(el) {
  const kop = el.querySelector('.hb-reken li, .hb-kop');
  const tekst = [...el.querySelectorAll('.hb-reken li, .hb-kop, .hb-kop + p, :scope > p:not(.subtiel):not(.hb-bron):not(.hb-meer)')].map((x) => x.textContent.trim());
  return (tekst.length ? tekst : [kop?.textContent || el.textContent]).slice(0, 4).join('. ').replace(/€\s?/g, '').slice(0, 600);
}

function spreek(tekst) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(tekst);
  u.lang = 'nl-NL';
  const stem = speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith('nl'));
  if (stem) u.voice = stem;
  speechSynthesis.speak(u);
}

export function start(root) {
  if (root.dataset.klaar) return;
  root.dataset.klaar = '1';
  const compact = root.hasAttribute('data-compact');
  const Herkenner = window.SpeechRecognition || window.webkitSpeechRecognition;
  root.innerHTML = `
<div class="hb-gesprek" role="log" aria-live="polite" aria-label="Gesprek met Helder"></div>
<form class="hb-vraag" novalidate>
<label for="hb-invoer-${root.id || 'x'}" class="hb-label">Typ of zeg wat je wilt weten</label>
<div class="hb-rij">
<input id="hb-invoer-${root.id || 'x'}" name="vraag" type="text" autocomplete="off" enterkeyhint="send" maxlength="400" placeholder="Bijvoorbeeld: ik verdien € 2.000 per maand en huur voor € 750">
${Herkenner ? '<button type="button" class="hb-mic" aria-pressed="false" aria-label="Inspreken"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z"/></svg></button>' : ''}
<button type="submit" class="knop hb-stuur">Vraag</button>
</div>
</form>
<div class="hb-voorbeelden" role="group" aria-label="Voorbeeldvragen">${VOORBEELDEN.slice(0, compact ? 3 : 6).map((v) => `<button type="button" class="hb-chip">${esc(v)}</button>`).join('')}</div>
<p class="hb-melding subtiel">Helder is een automatische vraagbaak, geen mens. Antwoorden komen uit de gecontroleerde teksten van deze site, met de officiële bron erbij. Je vraag blijft op je apparaat${Herkenner ? '; bij inspreken zet je browser spraak om in tekst (in Chrome via Google)' : ''}. <a href="/vraag/#zo-werkt-helder">Zo werkt Helder</a></p>`;

  const gesprek = root.querySelector('.hb-gesprek');
  const form = root.querySelector('form');
  const invoer = form.vraag;
  const mic = root.querySelector('.hb-mic');
  let situatie = {};
  let voorlezen = false;

  const voegToe = (wie, html) => {
    const el = document.createElement('div');
    el.className = `hb-bericht hb-${wie}`;
    el.innerHTML = html;
    gesprek.append(el);
    el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    return el;
  };

  async function vraag(tekst) {
    tekst = tekst.trim();
    if (!tekst) return invoer.focus();
    voegToe('jij', `<p>${esc(tekst)}</p>`);
    invoer.value = '';
    let z;
    try {
      z = await zoeker();
    } catch {
      voegToe('helder', '<p>Helder kan nu even niet laden. Probeer het zo opnieuw, of gebruik de <a href="/#check">complete check</a>.</p>');
      return;
    }
    const r = beantwoord(tekst, z, situatie);
    situatie = r.situatie;
    const el = voegToe('helder', `${antwoordHtml(r)}<div class="hb-acties">${'speechSynthesis' in window ? '<button type="button" class="hb-lees knop-stil">Lees voor</button>' : ''}<button type="button" class="hb-wis knop-stil">Begin opnieuw</button></div>`);
    el.querySelector('.hb-lees')?.addEventListener('click', () => spreek(voorleesTekst(el)));
    el.querySelector('.hb-wis')?.addEventListener('click', () => { situatie = {}; gesprek.innerHTML = ''; invoer.focus(); });
    if (voorlezen) spreek(voorleesTekst(el));
    // Geen antwoord: tel alleen onderwerpen uit een vaste lijst, nooit de vraag zelf
    const ow = onderwerpenIn(tekst).join('-');
    tel(r.soort === 'onbekend' && !r.berekening.length && !r.brief ? `helder-geen-antwoord${ow ? `/${ow}` : ''}` : r.soort === 'twijfel' && ow ? `helder-twijfel/${ow}` : `helder-${r.berekening.length ? 'berekening' : r.soort}${r.beste ? r.beste.u.replace(/#.*$/, '').replace(/\/$/, '').replace(/\//g, '-') : ''}`);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); vraag(invoer.value); });
  root.querySelectorAll('.hb-chip').forEach((b) => b.addEventListener('click', () => vraag(b.textContent)));
  invoer.addEventListener('focus', () => zoeker().catch(() => {}), { once: true });

  if (mic) {
    let herkenner = null;
    mic.addEventListener('click', () => {
      if (herkenner) { herkenner.stop(); return; }
      herkenner = new Herkenner();
      herkenner.lang = 'nl-NL';
      herkenner.interimResults = true;
      herkenner.maxAlternatives = 1;
      mic.setAttribute('aria-pressed', 'true');
      mic.classList.add('luistert');
      invoer.placeholder = 'Ik luister…';
      let definitief = '';
      herkenner.onresult = (e) => {
        let tussen = '';
        for (let i = e.resultIndex; i < e.results.length; i++) {
          if (e.results[i].isFinal) definitief += e.results[i][0].transcript;
          else tussen += e.results[i][0].transcript;
        }
        invoer.value = definitief + tussen;
      };
      herkenner.onerror = (e) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') voegToe('helder', '<p>Ik mag de microfoon niet gebruiken. Geef toestemming in je browser, of typ je vraag.</p>');
      };
      herkenner.onend = () => {
        mic.setAttribute('aria-pressed', 'false');
        mic.classList.remove('luistert');
        invoer.placeholder = 'Typ of zeg wat je wilt weten';
        herkenner = null;
        if (definitief.trim()) { voorlezen = true; tel('helder-spraak'); vraag(definitief); }
      };
      herkenner.start();
    });
  }
}

document.querySelectorAll('[data-vraagbaak]').forEach(start);
