// Helder – vraagbaak in de browser (de motor staat in src/calc/vraagbaak.js): typen of inspreken, direct antwoord.
// Antwoorden komen uit de gecontroleerde teksten van de site (vraagbaak-index.json)
// en uit de rekenmotor. Niets wordt opgeslagen of verstuurd; alleen bij inspreken
// zet de browser zelf spraak om in tekst (in Chrome gebeurt dat via Google).
import { maakZoeker, beantwoord, lijktBsn, zonderBsn, normaliseer } from './vraagbaak.js';
import { noodIn } from './helder-nood.js';
import { euro } from './toeslagen.js';
import { datumTekst, googleAgendaUrl } from './buddy.js';
import { leesBrief } from './brieflezer.js';
import { onderwerpenIn } from './onderwerpen.js';
import { gemeenteIn, themasIn, voorGemeente, postcodeGemeente, vindGemeente } from './lokaal.js';
import { postcodes, lokaal, feiten } from './gemeente-data.js';
import { bedragVoor } from './gemeentefeiten.js';
import { herkenDoel, uitZin, doelVan } from './helder-gids.js';
import { maakGids, doelenHtml } from './gids-ui.js';
import { leesVoor, voorleesKnop } from './stem.js';

const versie = new URL(import.meta.url).searchParams.get('v') || '';
const NAMEN = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget', kinderbijslag: 'Kinderbijslag' };
const VOORBEELDEN = [
  'Ik verdien € 2.200 per maand en betaal € 800 huur',
  'Moet ik mijn toeslag terugbetalen?',
  'Ik heb een brief van Toeslagen gekregen',
  'Mijn pensioen gaat omhoog, wat nu?',
  'We wonen samen en hebben 2 kinderen van 3 en 7',
  'Ik kan mijn warmterekening niet betalen',
  'Welke hulp geeft de gemeente Utrecht?',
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
  if (s.medebewoner) noten.push('Je bent geen toeslagpartner, dus ik reken alleen met jouw eigen inkomen. Noemde je jullie inkomen samen? Zeg dan wat je zelf verdient. Voor huurtoeslag telt het inkomen van je huisgenoot wel mee: <a href="/huurtoeslag-berekenen/">reken dat hier uit</a>.');
  if (s.netto) noten.push('Toeslagen rekenen met je <strong>bruto</strong> inkomen. Je noemde een netto bedrag; je bruto inkomen is hoger, dus je toeslag is waarschijnlijk lager.');
  if (s.inkomenPerMaand) noten.push('Krijg je vakantiegeld of een 13e maand? Dan is je jaarinkomen hoger.');
  return `<div class="hb-reken"><p class="hb-reken-kop">Uitgerekend voor jouw situatie <span class="subtiel">(indicatie ${b[0].jaar})</span></p>
<ul>${rijen}</ul>
<p class="subtiel">Ik ging uit van: ${aannames.join(', ')}. Klopt iets niet? Zeg het gewoon, bijvoorbeeld “met partner” of “huur 750”.</p>
${noten.map((n) => `<p class="subtiel">${n}</p>`).join('')}
<p><a class="knop-licht" href="/#check">Doe de complete check</a></p></div>`;
}

// Noemt iemand een gemeente of postcode, dan zoekt Helder de lokale regels erbij.
// De tabellen worden pas geladen als de vraag erover lijkt te gaan.
const LOKAAL = /gemeente|postcode|regeling|subsidie|stadspas|kindpakket|kwijtscheld|bijstand|inkomenstoeslag|recht op|\bhulp\b|woon|wonen|\b[1-9]\d{3} ?[a-z]{2}\b/i;
async function gemeenteBlok(tekst, { zeker = false } = {}) {
  if (!zeker && !LOKAAL.test(tekst)) return null;
  try {
    const tabel = await postcodes();
    const pc = tekst.match(/\b[1-9]\d{3} ?[A-Za-z]{2}\b/) || tekst.match(/postcode\D{0,12}\b([1-9]\d{3})\b/i) || (zeker && tekst.match(/^\s*[1-9]\d{3}\s*$/));
    const g = (pc && postcodeGemeente(tabel, pc[1] || pc[0])) || (zeker && vindGemeente(tabel.namen, tekst)) || gemeenteIn(tabel.namen, tekst);
    if (!g) return null;
    const themas = themasIn(tekst);
    const lijst = (voorGemeente(await lokaal(), g, themas) || []);
    const met = lijst.filter((t) => t.regels.length).slice(0, 4);
    const d = met.some((t) => t.id === 'inkomenstoeslag') ? await feiten().catch(() => null) : null;
    const x = bedragVoor(d?.gemeenten[g], 'alleen', d?.norm);
    const bedrag = (t) => (t.id === 'inkomenstoeslag' && x ? ` In ${esc(g)} is dat <strong>vanaf ${x.geschat ? 'ongeveer ' : ''}€ ${x.bedrag} per jaar</strong> (<a href="${esc(d.paginas[g] || '/individuele-inkomenstoeslag/')}">bekijk de inkomensgrens</a>).` : '');
    const rij = met.map((t) => `<li><strong>${esc(t.naam)}</strong>: ${esc(t.uitleg)}${bedrag(t)} <a href="${esc(t.regels[0].url)}" rel="noopener">Bekijk de regel</a></li>`).join('');
    return `<div class="hb-reken"><p class="hb-reken-kop">Hulp van de gemeente ${esc(g)}</p>${met.length ? `<ul>${rij}</ul>` : `<p>Ik vond hiervoor geen aparte regel van de gemeente ${esc(g)}. Dat betekent niet dat het er niet is. Vraag ernaar bij je gemeente.</p>`}
<p class="subtiel">Uit de officiële regelingenbank van de overheid. Vraag altijd na of je nog kunt aanvragen.</p>
<p><a class="knop-licht" href="/regelingen-gemeente/${themas[0] ? `#${themas[0]}` : ''}">Alles van je gemeente, met een kant-en-klare vraag</a></p></div>`;
  } catch { return null; }
}

function bronHtml(d) {
  const delen = [];
  if (d.b?.length) delen.push(`Officiële bron: ${d.b.map(([t, u]) => `<a href="${esc(u)}" rel="noopener">${esc(t)}</a>`).join(' · ')}`);
  delen.push(`Uit: <a href="${esc(d.u)}">${esc(d.pt || d.t)}</a>`);
  return `<p class="hb-bron">${delen.join('<br>')}</p>`;
}

// Bezwaar, herziening of in gebreke stellen: de termijn en een knop naar BriefBuddy
function briefHtml(b) {
  if (!b) return '';
  if (b.wat === 'traag') return `<div class="hb-reken"><p class="hb-reken-kop">Dienst Toeslagen te laat?</p><p>Is hun beslistermijn voorbij, dan kun je ze <strong>in gebreke stellen</strong>. Ze krijgen dan nog 2 weken. BriefBuddy rekent uit of het al mag en maakt de brief.</p><p><a class="knop" href="${esc(b.url)}">Maak je brief →</a></p></div>`;
  let termijn = '<p>Bezwaar maken kan tot <strong>6 weken na de datum op de brief</strong>. Noem de datum van je brief, dan reken ik uit tot wanneer.</p>';
  if (b.uiterlijk && !b.verlopen) termijn = `<p>Je brief is van <strong>${datumTekst(b.datum)}</strong>. Bezwaar maken kan tot en met <strong>${datumTekst(b.uiterlijk)}</strong> (${b.dagenOver === 0 ? 'vandaag' : `nog ${b.dagenOver} dagen`}). Verstuur je brief een paar dagen eerder.</p>`;
  if (b.uiterlijk && b.verlopen) termijn = `<p>Je brief is van <strong>${datumTekst(b.datum)}</strong>. De 6 weken voor bezwaar zijn voorbij. Je kunt Dienst Toeslagen wel vragen de beslissing te <strong>herzien</strong>: dat kan tot 5 jaar na het einde van het toeslagjaar.</p>`;
  const extra = b.brief === 'voorschot' ? '<p class="subtiel">Klopt je voorschot niet door je inkomen, huur of opvang? Dan is geen bezwaar nodig: geef het door in Mijn toeslagen.</p>' : b.brief === 'definitief' ? '<p class="subtiel">Tegen een definitieve berekening gebruik je het officiële bezwaarformulier. BriefBuddy geeft je de tekst om in te vullen.</p>' : '';
  return `<div class="hb-reken"><p class="hb-reken-kop">Bezwaar of herziening</p>${termijn}${extra}<p><a class="knop" href="${esc(b.url)}">Maak je brief in 2 minuten →</a></p></div>`;
}

// Een geplakte brief herkennen: lang, of met de vaste onderdelen van een brief
export function lijktBrief(tekst) {
  if (tekst.length < 160) return false;
  const regels = tekst.split(/\n/).filter((r) => r.trim()).length;
  return regels >= 3 || /\b(geachte|beste heer|beste mevrouw|met vriendelijke groet|dagtekening|ons kenmerk|uw kenmerk|betalingskenmerk|referentienummer|aanslagnummer|vervaldatum)\b/i.test(tekst);
}

// Een korte vraag over een brief van een andere afzender ("aanmaning van het CJIB")
const BRIEFWOORD = /\b(brief|aanmaning|herinnering|aanslag|beschikking|boete|acceptgiro|rekening|nota|incasso|deurwaarder|dwangbevel|jaaroverzicht|jaarafrekening|besluit)\b/i;
function briefVraag(tekst) {
  if (!BRIEFWOORD.test(tekst)) return null;
  const r = leesBrief(tekst);
  if (r.leeg || !r.afzender || r.afzender.id === 'toeslagen' || !r.soort) return null;
  return r;
}

const wanneer = (d) => (d < 0 ? 'deze datum is voorbij: neem vandaag contact op met de afzender' : d === 0 ? 'dat is vandaag' : d === 1 ? 'dat is morgen' : `nog ${d} dagen`);

function briefUitlegHtml(r, { geplakt, bsn }) {
  if (r.leeg) return '<p>Plak de tekst van je brief (minstens een paar zinnen), dan leg ik hem uit.</p>';
  const delen = [];
  if (bsn) delen.push('<p class="subtiel"><strong>Let op:</strong> in de tekst stond een nummer dat op een BSN lijkt. Ik heb het niet gebruikt en niets bewaard. Je hoeft je BSN hier nooit te geven.</p>');
  const kop = r.soort ? `${r.soort.naam}${r.afzender && !/ van /i.test(r.soort.naam) ? ` van ${r.afzender.naam}` : ''}` : r.afzender ? `Brief van ${r.afzender.naam}` : 'Ik herken deze brief niet zeker';
  delen.push(`<p class="hb-kop">${esc(kop)}</p>`);
  if (r.zekerheid !== 'hoog' && geplakt) delen.push('<p class="subtiel">Controleer de titel bovenaan je brief. Herken ik hem niet goed, plak dan het begin van de brief.</p>');
  if (r.soort?.spoed) delen.push('<p><strong>Snel handelen:</strong> hoe eerder je reageert, hoe minder extra kosten.</p>');
  if (r.soort) delen.push(`<p>${esc(r.soort.betekenis)}</p>`);
  for (const t of r.termijnen) {
    const agenda = t.dagenOver >= 0 ? ` <a href="${esc(googleAgendaUrl({ datum: t.datum, titel: `${t.label}: ${r.soort?.naam || 'brief'}`, tekst: 'Uitleg: toeslagbuddy.nl/brief-uitleggen/', url: '/brief-uitleggen/' }, location.origin))}" target="_blank" rel="noopener">Zet in Google Agenda<span class="skip"> (opent nieuw venster)</span></a>` : '';
    delen.push(`<div class="hb-reken"><p>${esc(t.label)} <strong>${datumTekst(t.datum)}</strong> (${wanneer(t.dagenOver)}).${agenda}</p></div>`);
  }
  if (r.zoekBriefdatum) delen.push('<p>Bezwaar maken kan tot 6 weken na de datum van de brief. Die datum vond ik niet in je tekst. Plak ook het bovenste stuk van je brief, dan reken ik de laatste dag uit.</p>');
  else if (!r.termijnen.length && r.soort?.termijnTekst) delen.push(`<p>${esc(r.soort.termijnTekst)}</p>`);
  const doen = (r.soort ? r.soort.doen : r.algemeen) || [];
  if (doen.length) delen.push(`<p class="hb-reken-kop">Wat moet je doen?</p><ol>${doen.slice(0, 4).map((d) => `<li>${esc(d)}</li>`).join('')}</ol>`);
  const links = [...r.acties, ...(r.soort?.links || [])].slice(0, 3);
  if (links.length) delen.push(`<p class="hb-acties">${links.map(([u, t], i) => `<a class="${i === 0 && r.acties.length ? 'knop' : 'knop-licht'}" href="${esc(u)}"${u.startsWith('http') ? ' rel="noopener"' : ''}>${esc(t)}</a>`).join(' ')}</p>`);
  delen.push(geplakt
    ? '<p class="hb-bron">Automatische uitleg met vaste teksten, geen persoonlijk advies. De tekst van je brief blijft op je apparaat. Alles op een rij, met agenda-bestand: <a href="/brief-uitleggen/">BriefBuddy</a>.</p>'
    : '<p class="hb-bron">Wil je de precieze datum weten? Plak hier de tekst van je brief, of gebruik <a href="/brief-uitleggen/">BriefBuddy</a>.</p>');
  return delen.join('\n');
}

// In nood gaat hulp van mensen voor: één boodschap, één belknop, dan pas de rest
function noodHtml(n, bsn) {
  const li = (n.stappen || []).map((s) => `<li>${s}</li>`).join('');
  const bron = n.bron ? `<p class="hb-bron">Officiële bron: <a href="${esc(n.bron[1])}" rel="noopener">${esc(n.bron[0])}</a></p>` : '';
  return `<div class="hb-nood" data-nood="${n.id}"><p class="hb-kop">${n.kop}</p><p>${n.tekst}</p>
<p class="hb-nood-bel">${n.bellen.map(([t, nr], i) => `<a class="${i ? 'knop-licht' : 'knop'}" href="tel:${nr}">${t}</a>`).join(' ')}</p>
${li ? `<${n.stappen.length > 2 ? 'ol' : 'ul'}>${li}</${n.stappen.length > 2 ? 'ol' : 'ul'}>` : ''}
${n.links ? `<p>${n.links.map(([u, t]) => `<a href="${u}">${t}</a>`).join(' · ')}</p>` : ''}${n.slot ? `<p>${n.slot}</p>` : ''}
${n.doel ? `<p><button type="button" class="knop-licht" data-hg-doel="${n.doel[0]}">${n.doel[1]}</button></p>` : ''}
<p class="subtiel">Ik ben een automatische hulp, geen mens.${bsn ? ' In je bericht stond een nummer dat op een BSN lijkt. Ik heb het niet gebruikt.' : ''}</p>${bron}</div>`;
}

const PRAATJES = {
  groet: '<p>Hoi! Ik ben Helder. Stel je vraag of vertel je situatie, dan zoek ik het antwoord op of reken ik het voor je uit.</p>',
  dank: '<p>Graag gedaan! Nog een vraag? Typ of zeg hem gewoon.</p>',
  wie: '<p>Ik ben Helder, een <strong>automatische vraagbaak</strong> en geen mens. Ik hoor bij ToeslagBuddy, niet bij de overheid. Mijn antwoorden komen uit de gecontroleerde teksten van deze site, met de officiële bron erbij, en ik reken met dezelfde rekenmotor als de rekenhulpen. Ik verzin niets en bewaar niets.</p>',
  kan: '<p>Ik reken je toeslagen uit, leg een brief uit en zoek hulp als je iets niet kunt betalen. Kies een onderwerp of stel je vraag.</p>',
  bellen: '<p>Ik ben een automatische hulp, geen mens. Deze mensen kun je wel spreken:</p><ul><li>Over je toeslag: de BelastingTelefoon, gratis. <a href="tel:08000543">0800 0543</a></li><li>Over geldzorgen: Geldfit, gratis. <a href="tel:08008115">0800 8115</a></li><li>Over iets anders bij de Rijksoverheid: <a href="tel:1400">1400</a></li></ul>',
  gratis: '<p>Ja, alles op ToeslagBuddy is gratis voor jou. Je hebt geen account nodig.</p>',
  privacy: '<p>Nee. Wat je hier typt, blijft op je apparaat. Sluit je de pagina, dan is het weg. <a href="/vraag/#zo-werkt-helder">Zo werkt Helder</a></p>',
  engels: '<p lang="en">Sorry, I only understand Dutch. Our main pages are also in English: <a href="/en/" hreflang="en">ToeslagBuddy in English</a>.</p>',
  boos: '<p>Ik snap dat je boos bent. Vertel me wat er speelt, dan kijk ik wat je kunt doen. Of kies hieronder.</p>',
};
const keuzes = (ids = ['recht', 'brief', 'betalen']) => `<p class="hb-keuzes">${ids.map((id) => doelVan(id)).map((d) => `<button type="button" class="knop-licht" data-hg-doel="${d.id}">${esc(d.naam)}</button>`).join(' ')}</p>`;

function antwoordHtml(r) {
  if (r.soort === 'nood') return noodHtml(r.nood);
  if (r.soort === 'bsn') return '<p><strong>Let op: typ nooit je BSN in.</strong> Ik heb het nummer weggehaald en niets bewaard. Je vraag staat zonder nummer weer in het veld: druk op Vraag om hem te stellen.</p>';
  if (r.soort === 'praat') return `${PRAATJES[r.praat] || PRAATJES.wie}${['kan', 'boos'].includes(r.praat) ? keuzes() : ''}`;
  const delen = [];
  if (r.gelezen?.length) delen.push(`<p class="subtiel">Ik lees: ${r.gelezen.map(([, goed]) => `‘${esc(goed)}’`).join(' en ')}.</p>`);
  delen.push(briefHtml(r.brief), berekeningHtml(r.berekening, r.situatie));
  // Alleen een situatie verteld en uitgerekend: geen los tekstantwoord erachter, wel verder lezen
  const alleenSom = (r.berekening.length || r.vraagNaar?.includes('partner')) && !r.vraagt;
  const meer = alleenSom && r.beste ? [r.beste, ...(r.meer || [])].slice(0, 3) : r.meer;
  if (r.beste && r.soort !== 'onbekend' && !alleenSom) {
    const d = r.beste;
    if (r.soort === 'twijfel') delen.push('<p class="subtiel">Ik weet niet zeker of dit je vraag beantwoordt, maar dit lijkt erop:</p>');
    if (d.s === 'faq') delen.push(`<p class="hb-kop">${esc(d.v)}</p><p>${esc(d.a)}</p>`);
    else delen.push(`<p class="hb-kop">${esc(d.t)}</p><p>${esc(d.p)}</p>`);
    delen.push(bronHtml(d));
  }
  if (r.vraagNaar?.includes('partner')) delen.push('<div class="hb-reken"><p class="hb-reken-kop">Zijn jullie toeslagpartners?</p><p>Samenwonen alleen is niet genoeg. Je bent het wel als je getrouwd bent, of samenwoont én een samenlevingscontract, een kind, een koophuis of partnerpensioen samen hebt.</p><p class="hb-keuzes"><button type="button" class="knop-licht" data-hb-zeg="Ja, we zijn toeslagpartners">Ja</button> <button type="button" class="knop-licht" data-hb-zeg="Nee, geen toeslagpartner">Nee</button> <a href="/toeslagpartner/">Weet ik niet</a></p></div>');
  if (r.vraagNaar?.includes('inkomen')) delen.push('<p>Wil je dat ik het uitreken? Vertel me je <strong>inkomen</strong> (per maand of per jaar), of je <strong>samenwoont</strong>, je <strong>huur</strong> en of je <strong>kinderen</strong> hebt.</p>');
  else if (r.vraagNaar?.includes('huur')) delen.push('<p>Voor huurtoeslag heb ik ook je <strong>kale huur</strong> nodig, bijvoorbeeld “huur 750”.</p>');
  if (r.soort === 'onbekend' && !r.berekening.length) {
    delen.push(`<p><strong>Dat weet ik niet.</strong> Ik verzin geen antwoord. Ik help alleen met toeslagen, brieven en rondkomen. Zeg het in andere woorden, of kies:</p>${keuzes()}<p class="subtiel">Liever een mens? Over toeslagen: BelastingTelefoon, gratis <a href="tel:08000543">0800 0543</a>. Over andere zaken van de Rijksoverheid: <a href="tel:1400">1400</a>. Geldzorgen: Geldfit, gratis <a href="tel:08008115">0800 8115</a>.</p>`);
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

export function start(root) {
  if (root.dataset.klaar) return;
  root.dataset.klaar = '1';
  const compact = root.hasAttribute('data-compact');
  let voorbeelden = VOORBEELDEN;
  try { if (root.dataset.voorbeelden) voorbeelden = JSON.parse(root.dataset.voorbeelden); } catch { /* standaardvragen */ }
  const Herkenner = window.SpeechRecognition || window.webkitSpeechRecognition;
  root.innerHTML = `
<div class="hb-bericht hb-helder chat-welkom"><img class="hg-gezicht" src="/img/helder.svg" alt="" width="56" height="56"><p class="hg-hoi"><strong>Hoi, ik ben Helder. Waarmee kan ik je helpen?</strong></p>
<p class="hg-hoi-uitleg">Kies iets. Ik zeg wat ik van je nodig heb en vraag het één voor één.</p>
${doelenHtml(root.dataset.doel || null)}</div>
<div class="hb-gesprek" role="log" aria-live="polite" aria-label="Gesprek met Helder"></div>
<form class="hb-vraag" novalidate>
<label for="hb-invoer-${root.id || 'x'}" class="hb-label">Of stel zelf je vraag. Een brief plakken kan ook.</label>
<div class="hb-rij">
<textarea id="hb-invoer-${root.id || 'x'}" name="vraag" rows="1" autocomplete="off" enterkeyhint="send" maxlength="8000" placeholder="Typ je vraag"></textarea>
${Herkenner ? '<button type="button" class="hb-mic" aria-pressed="false" aria-label="Inspreken"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M12 15a3 3 0 0 0 3-3V6a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.9V21h2v-2.1A7 7 0 0 0 19 12h-2Z"/></svg></button>' : ''}
<button type="submit" class="knop hb-stuur">Vraag</button>
</div>
</form>
<div class="hb-voorbeelden" role="group" aria-label="Voorbeeldvragen">${voorbeelden.slice(0, compact ? 3 : 6).map((v) => `<button type="button" class="hb-chip">${esc(v)}</button>`).join('')}</div>
<p class="hb-melding subtiel">Helder is een automatische chatassistent, geen mens. Antwoorden komen uit gecontroleerde teksten met de officiële bron. Wat je vertelt blijft op je apparaat${Herkenner ? '; bij inspreken zet je browser spraak om in tekst (in Chrome via Google)' : ''}. <a href="/vraag/#zo-werkt-helder">Zo werkt Helder</a></p>`;

  const gesprek = root.querySelector('.hb-gesprek');
  const form = root.querySelector('form');
  const invoer = form.vraag;
  const mic = root.querySelector('.hb-mic');
  let situatie = {};
  let verteld = {}; // wat iemand in gewone zinnen vertelde, voor het begeleide gesprek
  let voorlezen = false;

  const voegToe = (wie, html) => {
    const el = document.createElement('div');
    el.className = `hb-bericht hb-${wie}`;
    el.innerHTML = html;
    gesprek.append(el);
    // Een lang antwoord begint bovenaan, zodat je de eerste zin (en de belknop) ziet
    const ruimte = root.closest('.chat-paneel')?.querySelector('.chat-inhoud')?.clientHeight || window.innerHeight;
    requestAnimationFrame(() => el.scrollIntoView({ block: el.offsetHeight > ruimte * 0.7 ? 'start' : 'nearest', behavior: 'smooth' }));
    return el;
  };

  const acties = () => `<div class="hb-acties"><button type="button" class="hb-lees knop-stil" hidden>Lees voor</button><button type="button" class="hb-wis knop-stil">Begin opnieuw</button></div>`;
  const bindActies = (el) => {
    voorleesKnop(el.querySelector('.hb-lees'), () => voorleesTekst(el));
    el.querySelector('.hb-wis')?.addEventListener('click', () => { situatie = {}; verteld = {}; gids.stop(); gesprek.innerHTML = ''; root.closest('.chat-paneel')?.classList.remove('chat-bezig'); root.querySelector('.hg-doel')?.focus(); });
  };
  const gids = maakGids({
    root,
    voegToe,
    tel,
    briefHtml: (r) => briefUitlegHtml(r, { geplakt: false }),
    gemeenteHtml: (plaats) => gemeenteBlok(plaats, { zeker: true }),
    klaar: (el) => { el.insertAdjacentHTML('beforeend', acties()); bindActies(el); if (voorlezen) leesVoor(voorleesTekst(el)); },
  });
  // Een doel kiezen: op de startkaarten, onder een antwoord of na een resultaat
  root.addEventListener('click', (e) => {
    const zeg = e.target.closest('[data-hb-zeg]');
    if (zeg) { vraag(zeg.dataset.hbZeg); return; }
    const k = e.target.closest('[data-hg-doel]');
    if (!k) return;
    if (!k.matches('.hg-aanvullen')) voegToe('jij', `<p>${esc(k.querySelector('.hg-doel-naam')?.textContent || k.textContent)}</p>`);
    gids.start(k.dataset.hgDoel, verteld);
  });
  // Het invoerveld groeit mee met de tekst (bijvoorbeeld een geplakte brief)
  const passHoogte = () => { invoer.style.height = 'auto'; invoer.style.height = `${Math.min(invoer.scrollHeight, 220)}px`; };
  invoer.addEventListener('input', passHoogte);
  invoer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); vraag(invoer.value); }
  });

  async function vraag(tekst) {
    tekst = tekst.trim();
    if (!tekst) return invoer.focus();
    const geplakt = lijktBrief(tekst);
    const nood = geplakt ? null : noodIn(normaliseer(tekst));
    const bsn = !geplakt && lijktBsn(tekst);
    voegToe('jij', geplakt ? `<p><em>Je plakte een brief (${tekst.length} tekens).</em> Die blijft op je apparaat.</p>` : `<p>${esc(bsn ? zonderBsn(tekst) : tekst)}</p>`);
    invoer.value = bsn && !nood ? zonderBsn(tekst, '').replace(/\s+/g, ' ').trim() : '';
    passHoogte();
    // Nood gaat voor een lopend gesprek, een berekening of een zoekresultaat
    if (nood) {
      gids.stop();
      const el = voegToe('helder', `${noodHtml(nood, bsn)}${acties()}`);
      bindActies(el);
      if (voorlezen) leesVoor(voorleesTekst(el));
      tel('helder-hulplijn');
      return;
    }
    // Midden in een begeleid gesprek: eerst kijken of dit het antwoord op de vraag is
    const inGesprek = gids.actief();
    if (inGesprek && !geplakt && !lijktBsn(tekst)) {
      if (gids.antwoord(tekst)) return;
    }
    const brief = geplakt ? leesBrief(tekst) : briefVraag(tekst);
    if (brief) {
      gids.stop();
      const el = voegToe('helder', `${briefUitlegHtml(brief, { geplakt, bsn: geplakt && lijktBsn(tekst) })}${acties()}`);
      bindActies(el);
      if (voorlezen) leesVoor(voorleesTekst(el));
      tel(`helder-brief-${brief.afzender?.id || 'onbekend'}-${brief.soort?.id || 'onbekend'}`);
      return;
    }
    // Vertelt iemand een situatie die Helder stap voor stap kan uitzoeken, dan begint dat gesprek meteen
    verteld = { ...verteld, ...uitZin(tekst) };
    const doel = !inGesprek && !lijktBsn(tekst) && herkenDoel(tekst);
    if (doel) { gids.start(doel.doel, { ...verteld, ...doel.antwoorden }); return; }
    let z;
    try {
      z = await zoeker();
    } catch {
      voegToe('helder', '<p>Helder kan nu even niet laden. Probeer het zo opnieuw, of gebruik de <a href="/#check">complete check</a>.</p>');
      return;
    }
    const r = beantwoord(tekst, z, situatie);
    situatie = r.situatie;
    const plaats = r.soort === 'bsn' || r.soort === 'praat' ? null : await gemeenteBlok(tekst);
    const hoofd = plaats && (r.soort === 'onbekend' || r.soort === 'twijfel') && !r.berekening.length && !r.brief ? '' : antwoordHtml(r);
    const aanvullen = !inGesprek && r.berekening.length ? '<p><button type="button" class="knop hg-aanvullen" data-hg-doel="recht">Maak het compleet met een paar korte vragen</button></p>' : '';
    const el = voegToe('helder', `${plaats || ''}${hoofd}${aanvullen}${acties()}`);
    bindActies(el);
    if (voorlezen) leesVoor(voorleesTekst(el));
    if (inGesprek) gids.herhaal();
    // Geen antwoord: tel alleen onderwerpen uit een vaste lijst, nooit de vraag zelf
    const ow = onderwerpenIn(tekst).join('-');
    tel(plaats ? 'helder-gemeente' : r.soort === 'onbekend' && !r.berekening.length && !r.brief ? `helder-geen-antwoord${ow ? `/${ow}` : ''}` : r.soort === 'twijfel' && ow ? `helder-twijfel/${ow}` : `helder-${r.berekening.length ? 'berekening' : r.soort}${r.beste ? r.beste.u.replace(/#.*$/, '').replace(/\/$/, '').replace(/\//g, '-') : ''}`);
  }

  form.addEventListener('submit', (e) => { e.preventDefault(); vraag(invoer.value); });
  root.querySelectorAll('.hb-chip').forEach((b) => b.addEventListener('click', () => vraag(b.textContent)));
  invoer.addEventListener('focus', () => zoeker().catch(() => {}), { once: true });

  // Een link als /vraag/#helder-betalen begint meteen met dat gesprek
  const uitLink = !compact && location.hash.match(/^#helder-(\w+)$/)?.[1];
  if (uitLink) gids.start(uitLink);
  root.helder = { start: (id) => gids.start(id, verteld), bezig: () => gesprek.children.length > 0 };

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
        invoer.placeholder = 'Typ je vraag';
        herkenner = null;
        if (definitief.trim()) { voorlezen = true; tel('helder-spraak'); vraag(definitief); }
      };
      herkenner.start();
    });
  }
}

document.querySelectorAll('[data-vraagbaak]').forEach(start);
