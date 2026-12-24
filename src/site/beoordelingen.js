// Beoordelingen van bezoekers op de site. De cijfers en teksten haalt
// scripts/beoordelingen.js bij elke publicatie op uit Supabase
// (data/beoordelingen.json, niet in git). Regels die we onszelf opleggen:
// - hoog en laag telt even zwaar en staat er allebei op;
// - een gemiddelde tonen we pas vanaf een minimum aantal, en dan pas ook aan Google;
// - we zeggen eerlijk dat we niet controleren wie iemand is.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const ONDERDELEN = {
  zorgtoeslag: 'Zorgtoeslag berekenen',
  huurtoeslag: 'Huurtoeslag berekenen',
  kindgebondenBudget: 'Kindgebonden budget berekenen',
  kinderopvangtoeslag: 'Kinderopvangtoeslag berekenen',
  kinderbijslag: 'Kinderbijslag berekenen',
  alles: 'Alle toeslagen berekenen',
  zzp: 'Toeslagbewaker voor zzp’ers',
  toetsingsinkomen: 'Toetsingsinkomen berekenen',
  'brief-uitleggen': 'BriefBuddy: brief begrijpen',
  'brief-maken': 'BriefBuddy: brief maken',
  site: 'De hele site',
};

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LEEG = { onderdelen: {}, teksten: [] };

// Alleen wat precies de verwachte vorm heeft; de rest valt weg
export function opschonen(ruw) {
  const d = ruw && typeof ruw === 'object' ? ruw : {};
  const onderdelen = {};
  for (const [k, v] of Object.entries(d.onderdelen || {})) {
    if (k in ONDERDELEN && Array.isArray(v) && v.length === 5 && v.every((n) => Number.isInteger(n) && n >= 0)) onderdelen[k] = v;
  }
  const teksten = (Array.isArray(d.teksten) ? d.teksten : [])
    .filter((t) => t && t.onderdeel in ONDERDELEN && Number.isInteger(t.sterren) && t.sterren >= 1 && t.sterren <= 5 && typeof t.tekst === 'string' && t.tekst.trim() && t.tekst.length <= 300 && /^\d{4}-\d\d-\d\d$/.test(t.datum))
    .map((t) => ({ onderdeel: t.onderdeel, sterren: t.sterren, tekst: t.tekst.trim(), voornaam: typeof t.voornaam === 'string' && t.voornaam.length <= 30 ? t.voornaam.trim() : '', datum: t.datum }));
  return { onderdelen, teksten };
}

export function leesBeoordelingen(pad = fileURLToPath(new URL('../../data/beoordelingen.json', import.meta.url))) {
  try {
    return existsSync(pad) ? opschonen(JSON.parse(readFileSync(pad, 'utf8'))) : LEEG;
  } catch {
    return LEEG;
  }
}

// Aantal en gemiddelde van één onderdeel, of (zonder id) van alles samen
export function score(data, id) {
  const rijen = id ? [data.onderdelen[id] || [0, 0, 0, 0, 0]] : Object.values(data.onderdelen);
  const verdeling = [0, 1, 2, 3, 4].map((i) => rijen.reduce((t, r) => t + r[i], 0));
  const aantal = verdeling.reduce((a, b) => a + b, 0);
  const som = verdeling.reduce((t, n, i) => t + n * (i + 1), 0);
  return { aantal, verdeling, gemiddelde: aantal ? Math.round((som / aantal) * 10) / 10 : 0 };
}

const cijfer = (n) => n.toFixed(1).replace('.', ',');
const datumNl = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const sterren = (n) => `<span class="bo-sterren" role="img" aria-label="${n} van 5 sterren">${'★'.repeat(n)}<span class="bo-uit">${'★'.repeat(5 - n)}</span></span>`;

// Voor Google: alleen op een pagina waar de score ook zichtbaar is
export function aggregateRating(s, minimum) {
  if (s.aantal < minimum) return null;
  return { '@type': 'AggregateRating', ratingValue: s.gemiddelde, bestRating: 5, worstRating: 1, ratingCount: s.aantal };
}

// Regel bij een rekenhulp of op de startpagina; leeg onder het minimum
export function scoreRegel(s, minimum) {
  if (s.aantal < minimum) return '';
  return `<p class="bo-regel"><a href="/beoordelingen/"><span class="bo-ster" aria-hidden="true">★</span> <strong>${cijfer(s.gemiddelde)}</strong> van 5, uit ${s.aantal} beoordelingen</a></p>`;
}

export function beoordelingenPagina(data, { minimum, trustpilot }) {
  const s = score(data);
  const max = Math.max(...s.verdeling, 1);
  const cijfers = s.aantal >= minimum
    ? `<section class="bo-score" aria-labelledby="bo-score-kop"><h2 id="bo-score-kop">${cijfer(s.gemiddelde)} van 5</h2><p>Gemiddelde van ${s.aantal} beoordelingen. Hoge en lage scores tellen even zwaar.</p>
<ul class="bo-verdeling">${[5, 4, 3, 2, 1].map((n) => `<li><span>${n} ${n === 1 ? 'ster' : 'sterren'}</span><span class="bo-balk" aria-hidden="true"><i style="width:${Math.round((100 * s.verdeling[n - 1]) / max)}%"></i></span><span>${s.verdeling[n - 1]}</span></li>`).join('')}</ul></section>`
    : `<section class="bo-score" aria-labelledby="bo-score-kop"><h2 id="bo-score-kop">Nog te weinig voor een eerlijk cijfer</h2><p>We tonen een gemiddelde vanaf ${minimum} beoordelingen. ${s.aantal === 0 ? 'Er is er nog geen.' : `Nu ${s.aantal === 1 ? 'is er 1' : `zijn het er ${s.aantal}`}.`} Jouw mening helpt dus meteen.</p></section>`;
  const lijst = data.teksten.length
    ? `<h2>Wat bezoekers schrijven</h2>
<ul class="bo-lijst">${data.teksten.map((t) => `<li><p class="bo-kop">${sterren(t.sterren)} <strong>${esc(t.voornaam || 'Anoniem')}</strong></p><p class="bo-tekst">${esc(t.tekst)}</p><p class="subtiel">${esc(ONDERDELEN[t.onderdeel])}, ${datumNl(t.datum)}</p></li>`).join('')}</ul>`
    : '';
  const tp = /^https:\/\/([a-z-]+\.)*trustpilot\.com\/[\w./-]+$/.test(trustpilot || '')
    ? `<h2>Ook op Trustpilot</h2>\n<p>Wil je je ervaring liever op een onafhankelijke site delen? Dat kan op <a href="${esc(trustpilot)}" rel="noopener" target="_blank">Trustpilot<span class="skip"> (opent in nieuw tabblad)</span></a>. Een lage score is net zo welkom als een hoge.</p>`
    : '';
  return `${cijfers}
<div data-beoordeel="site" data-beoordeel-open><p class="melding">Beoordelen met sterren werkt in deze browser niet. Laat je mening achter via het <a href="/contact/">contactformulier</a>.</p></div>
${lijst}
${tp}
<h2>Hoe eerlijk zijn deze beoordelingen?</h2>
<ul>
<li><strong>Iedereen kan beoordelen</strong>, onder een berekening, na een brief of op deze pagina. Je hebt geen account nodig. We controleren dus niet wie je bent en of je de site echt hebt gebruikt.</li>
<li><strong>Elke score telt mee</strong>, hoog of laag. We betalen er niet voor en je krijgt er niets voor terug.</li>
<li><strong>Teksten gaan langs een automatisch filter.</strong> Persoonsgegevens en links weigeren we. Bij scheldwoorden, namen of beschuldigingen lezen we de tekst eerst zelf. De score telt dan al mee.</li>
<li><strong>Alleen nep en misbruik verwijderen we</strong>, zoals veel dezelfde scores achter elkaar. Kritiek blijft staan.</li>
</ul>
<p>Staat er iets wat niet klopt, of wil je dat je eigen tekst weggaat? Laat het weten via het <a href="/contact/">contactformulier</a> en noem de datum en de eerste woorden.</p>`;
}
