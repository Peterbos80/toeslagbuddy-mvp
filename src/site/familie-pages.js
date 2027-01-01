// Ouders en zorg (/familie/): gratis rekenhulpen, checklist en gidsen voor
// ouderen en mantelzorgers. build.js roept bouwFamilie() aan. Regels en bedragen komen uit
// data/familie/regels/ (met officiële bron); rekenen gebeurt met src/familie/.
import { briefBuddyBlok } from './briefbuddy-blok.js';
import { naarBrief } from './naar-brief.js';
import { join, dirname } from 'node:path';
import { mkdirSync, writeFileSync, readFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import config from '../../site.config.js';
import { esc, icoon, uitlegVideo, interesseBlok } from './layout.js';
import { fotoKop } from './fotos.js';
import { FASES } from '../familie/checklist.js';
import { euro, actueel, bruikbaar } from '../familie/regels.js';
import { GIDSEN } from './familie-gidsen.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const lees = (pad) => JSON.parse(readFileSync(join(ROOT, pad), 'utf8'));

export function leesRegels() {
  const uit = {};
  for (const f of readdirSync(join(ROOT, 'data/familie/regels')).filter((f) => f.endsWith('.json')).sort()) {
    const r = lees(`data/familie/regels/${f}`);
    uit[r.id] = r;
  }
  return uit;
}
const INSTANTIE = { 'hetcak.nl': 'CAK', 'belastingdienst.nl': 'Belastingdienst', 'rijksoverheid.nl': 'Rijksoverheid', 'svb.nl': 'SVB', 'zoek.officielebekendmakingen.nl': 'Staatscourant' };
export function leesBronnen() {
  const index = existsSync(join(ROOT, 'data/familie/bronnen/index.json')) ? lees('data/familie/bronnen/index.json').bronnen : {};
  const uit = {};
  for (const b of lees('data/familie/bronnen.json').bronnen) {
    const host = new URL(b.url).host.replace(/^www\./, '');
    uit[b.id] = { naam: INSTANTIE[host] || host, url: b.url, titel: (index[b.id]?.titel || '').replace(/\s*[|–-]\s*(CAK|Belastingdienst|Rijksoverheid\.nl).*$/i, ''), opgehaald: index[b.id]?.opgehaald || null, status: index[b.id]?.status || 'onbekend', onderwerp: b.onderwerp };
  }
  return uit;
}
const REGELS = leesRegels();
const BRONNEN = leesBronnen();
const datumLang = (iso) => new Date(iso).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });

// Regels (en hun bronnen) als JSON in de pagina, voor de scripts in de browser
function regelsJson(ids) {
  const regels = Object.fromEntries(ids.map((id) => [id, REGELS[id]]));
  const nodig = new Set();
  const loop = (o) => { for (const v of Object.values(o || {})) if (v && typeof v === 'object') { if (typeof v.bron === 'string') nodig.add(v.bron); loop(v); } };
  loop(regels);
  ['ro-aanvaarden', 'bd-toeslagen-partner', 'bd-ib-overledene', 'bd-erf-termijn', 'ro-salderen'].forEach((b) => nodig.add(b));
  const bronnen = Object.fromEntries([...nodig].filter((b) => BRONNEN[b]).map((b) => [b, { naam: BRONNEN[b].naam, url: BRONNEN[b].url }]));
  return `<script type="application/json" id="familie-regels">${JSON.stringify({ regels, bronnen }).replace(/</g, '\\u003c')}</script>`;
}

const bronLink = (id, tekst) => (BRONNEN[id] ? `<a class="f-bron" href="${esc(BRONNEN[id].url)}" rel="noopener" target="_blank">${icoon('bron')}${esc(tekst || BRONNEN[id].naam)}</a>` : '');
const bronnenRij = (regel) => {
  const ids = new Set(regel.bronnen || []);
  for (const groep of [regel.bedragen, regel.percentages, regel.tarieven, regel.termijnen]) for (const v of Object.values(groep || {})) if (v.bron) ids.add(v.bron);
  for (const f of regel.feiten || []) ids.add(f.bron);
  return `<p class="f-bronnen"><span>Bronnen, gecontroleerd op ${datumLang(regel.gecontroleerdOp)}:</span> ${[...ids].filter((i) => BRONNEN[i]).map((i) => bronLink(i, `${BRONNEN[i].naam}: ${BRONNEN[i].titel || i}`)).join(' ')}</p>`;
};

// ── Illustraties: rustige lijntekeningen, één vlak, één accent ──
export const ILLU = {
  tafel: `<svg class="f-illu" viewBox="0 0 520 380" role="img" aria-label="Een tafel met een map, brieven, een kalender en een kop koffie"><ellipse class="vlak" cx="262" cy="330" rx="230" ry="30"/><path class="vlak2" d="M70 250h380l-34 62H104z"/><path class="lijn" d="M70 250h380M104 312h312M104 312l-34-62M416 312l34-62"/><g transform="rotate(-7 190 200)"><rect class="wit lijn" x="110" y="150" width="150" height="110" rx="6"/><path class="lijn dun" d="M128 176h84M128 196h114M128 216h96M128 236h70"/><circle class="accent" cx="238" cy="172" r="7"/></g><g transform="rotate(5 300 190)"><rect class="wit lijn" x="230" y="128" width="140" height="118" rx="6"/><path class="lijn" d="M230 156h140"/><path class="lijn dun" d="M250 178h14M278 178h14M306 178h14M334 178h14M250 200h14M278 200h14M334 200h14M250 222h14M278 222h14"/><rect class="accent" x="302" y="191" width="22" height="18" rx="5"/><path class="lijn" d="M256 120v16M344 120v16"/></g><path class="wit lijn" d="M388 196h54v34a27 27 0 0 1-54 0z"/><path class="lijn" d="M442 204h10a12 12 0 0 1 0 24h-10M378 258h74"/><path class="lijn dun" d="M404 180c-6-10 6-14 0-24M424 180c-6-10 6-14 0-24"/><path class="lijn" d="M86 244c-8-30 6-50 30-58M96 244c2-22 14-34 30-38"/><path class="vlak lijn" d="M76 244h40l-6 34H82z"/></svg>`,
  map: `<svg class="f-illu" viewBox="0 0 320 240" role="img" aria-label="Twee handen geven een map door"><ellipse class="vlak" cx="160" cy="205" rx="130" ry="18"/><path class="vlak2 lijn" d="M96 70h54l12 16h66v90H96z"/><path class="lijn dun" d="M116 112h92M116 132h70M116 152h80"/><circle class="accent" cx="206" cy="150" r="8"/><path class="lijn" d="M20 150c26-6 46-6 66 4l22 12M20 186c30 0 60 2 88-8"/><path class="lijn" d="M300 128c-26-6-44-4-62 6l-12 8M300 164c-28 2-52 6-76-2"/></svg>`,
  kalender: `<svg class="f-illu" viewBox="0 0 320 240" role="img" aria-label="Een kalender met een lichtje bij een dag"><ellipse class="vlak" cx="160" cy="210" rx="120" ry="16"/><rect class="wit lijn" x="70" y="46" width="180" height="150" rx="14"/><path class="lijn" d="M70 86h180M112 34v24M208 34v24"/><path class="lijn dun" d="M98 112h18M134 112h18M170 112h18M206 112h18M98 140h18M134 140h18M206 140h18M98 168h18M134 168h18M170 168h18"/><rect class="accent" x="164" y="130" width="30" height="22" rx="7"/><path class="lijn" d="M262 60l12-10M270 84h16M258 38l4-14"/></svg>`,
  huis: `<svg class="f-illu" viewBox="0 0 320 240" role="img" aria-label="Een huis met een boom"><ellipse class="vlak" cx="160" cy="208" rx="130" ry="16"/><path class="vlak2 lijn" d="M84 112l68-56 68 56v84H84z"/><path class="lijn" d="M70 124l82-68 82 68M132 196v-44h40v44"/><rect class="wit lijn" x="184" y="126" width="24" height="24" rx="3"/><circle class="accent" cx="164" cy="176" r="3"/><path class="lijn" d="M262 196v-56"/><circle class="vlak lijn" cx="262" cy="118" r="28"/><path class="lijn dun" d="M262 150l12-12M262 164l-10-10"/></svg>`,
  brief: `<svg class="f-illu" viewBox="0 0 320 240" role="img" aria-label="Een brief met gemarkeerde regels"><ellipse class="vlak" cx="160" cy="210" rx="120" ry="16"/><g transform="rotate(-4 160 120)"><rect class="wit lijn" x="86" y="34" width="150" height="170" rx="8"/><path class="lijn dun" d="M106 64h60M106 92h110M106 112h96M106 152h110M106 172h50"/><rect class="accent" x="104" y="124" width="74" height="16" rx="4" opacity=".55"/><path class="lijn" d="M106 132h70"/></g><circle class="vlak2 lijn" cx="246" cy="74" r="22"/><path class="lijn" d="M237 74l7 7 12-13"/></svg>`,
  leeg: `<svg class="f-illu" viewBox="0 0 240 160" aria-hidden="true"><ellipse class="vlak" cx="120" cy="136" rx="92" ry="12"/><rect class="wit lijn" x="62" y="34" width="116" height="88" rx="10"/><path class="lijn dun" d="M82 62h76M82 80h52M82 98h64"/><circle class="accent" cx="170" cy="44" r="9"/></svg>`,
};

const KRUIMEL = (slug, naam, tussen = []) => [['/', 'Home'], ['/familie/', 'Ouders en zorg'], ...tussen, [slug, naam]];

function pagina(p) {
  return { taal: 'nl', css: ['familie'], bodyKlasse: 'familie-pagina', zonderHulp: true, ...p };
}

// ── /familie/ (Ouders en zorg) ──
// Hoort bij stap 1 van de site: krijg wat je toekomt. Voor ouderen en
// mantelzorgers gaat dat verder dan toeslagen: eigen bijdragen voor zorg,
// aftrek van zorgkosten en wat er verandert na een overlijden.
function landing() {
  const kaart = ([u, i, t, s, knop = 'Open']) => `<a class="f-kaart" href="${u}"><span class="f-ico">${icoon(i, 'groot')}</span><h3>${t}</h3><p>${s}</p><span class="f-meer">${knop} ${icoon('pijl', 'klein')}</span></a>`;
  const html = `
<section class="f-hero">
<div>
<p class="f-etiket">Ouders en zorg</p>
<h1>Wat betaal je voor zorg, en waar heb je recht op? <em>Gratis uitgerekend.</em></h1>
<p class="intro">Voor ouderen en voor wie de zaken van een ouder regelt. Reken de eigen bijdrage voor de Wmo en het verpleeghuis uit, kijk of je zorgkosten mag aftrekken en lees wat er verandert na een overlijden.</p>
<div class="f-knoppen"><a class="knop groot" href="#rekenhulpen">Naar de rekenhulpen</a><a class="knop-licht" href="/toeslagen-aow/">Toeslagen voor AOW'ers</a></div>
<ul class="vertrouwen" aria-label="Waarom je dit kunt vertrouwen"><li>Gratis, zonder account</li><li>Je gegevens blijven op je eigen apparaat</li><li>Elke regel met officiële bron</li></ul>
</div>
${fotoKop('/familie/')}
</section>

<section class="f-sectie" aria-labelledby="waarom">
<p class="f-etiket">Waarom staat dit op ToeslagBuddy?</p>
<h2 id="waarom">Meer overhouden begint bij weten wat je moet betalen</h2>
<p class="f-lead">ToeslagBuddy helpt op drie manieren: <strong>krijg wat je toekomt</strong>, <strong>betaal niets terug</strong> en <strong>verlaag je vaste lasten</strong>. Bij ouderen en mantelzorgers gaat het geld vaak naar zorg. Een te hoge eigen bijdrage, gemiste aftrek van zorgkosten of een toeslag die na een overlijden verandert: daar zit veel geld in.</p>
</section>

<section class="f-sectie" id="rekenhulpen" aria-labelledby="rekenhulpen-kop">
<p class="f-etiket">Gratis rekenhulpen</p>
<h2 id="rekenhulpen-kop">Eerst rekenen, dan beslissen</h2>
<p class="f-lead">Zonder account. Elke uitkomst laat zien hoe er gerekend is en uit welke officiële bron het bedrag komt.</p>
<div class="f-raster drie">
${[
  ['/familie/rekenhulp/wmo/', 'hand', 'Eigen bijdrage Wmo', 'Wat betaal je voor hulp via de gemeente, zoals huishoudelijke hulp of een scootmobiel?'],
  ['/familie/rekenhulp/verpleeghuis/', 'huis', 'Eigen bijdrage verpleeghuis', 'Lage en hoge eigen bijdrage (Wlz) volgens de rekenmethode van het CAK.'],
  ['/familie/rekenhulp/zorgkosten/', 'zorg', 'Aftrek zorgkosten', 'Haal je de drempel? Met de verhoging voor AOW\'ers en lage inkomens.'],
  ['/toeslagen-aow/', 'euro', 'Toeslagen voor AOW\'ers', 'Zorgtoeslag en huurtoeslag met alleen AOW en een klein pensioen.'],
  ['/familie/checklist/na-overlijden/', 'taak', 'Checklist na een overlijden', 'Stap voor stap wat je moet regelen, met termijnen en bronnen.'],
  ['/mijn-buddy/', 'kalender', 'Mijn Buddy', 'Zet de termijnen in je eigen agenda, zodat je niets misloopt.'],
].map((k) => kaart(k)).join('\n')}
</div>
</section>

<section class="f-sectie" aria-labelledby="gidsen-kop">
<p class="f-etiket">Gidsen</p>
<h2 id="gidsen-kop">Regelzaken in gewone taal</h2>
<div class="f-raster twee">
${GIDSEN.map((g) => kaart([`/familie/gids/${g.slug}/`, g.icoon, esc(g.kort), esc(g.kern[0]), 'Lees de gids'])).join('\n')}
</div>
</section>

<section class="f-band" aria-labelledby="vertrouwen">
<div><h2 id="vertrouwen">Het gaat om je ouders. Dus zijn we streng voor onszelf.</h2>
<p>Op deze pagina's staan geen advertenties en geen partnerlinks.</p></div>
<ul>
<li>${icoon('schild')}<span><strong>Geen BSN, geen account</strong><small>Wat je invult, blijft in je eigen browser.</small></span></li>
<li>${icoon('bron')}<span><strong>Elke regel met officiële bron</strong><small>Elke week vergelijken we onze bedragen automatisch met de pagina's van het CAK, de Belastingdienst en de Rijksoverheid. <a href="/familie/bronnen/">Bekijk de bronnen</a>.</small></span></li>
<li>${icoon('weegschaal')}<span><strong>Geen commissies, geen reclame</strong><small>We verwijzen door naar de notaris, het Juridisch Loket of schuldhulp als dat beter is, zonder er iets voor te krijgen.</small></span></li>
</ul>
</section>`;
  return pagina({
    slug: '/familie/',
    title: 'Ouders en zorg: eigen bijdrage, zorgkosten en regelingen',
    description: 'Gratis rekenhulpen voor ouderen en mantelzorgers: eigen bijdrage Wmo en verpleeghuis, aftrek van zorgkosten en een checklist na een overlijden.',
    h1: 'Ouders en zorg',
    kort: 'Ouders en zorg',
    kruimel: [],
    script: ['interesse.js'],
    html: html + `<section class="f-sectie" style="max-width:860px">${interesseBlok('familie', 'Zou je betalen voor een gedeelde familie-administratie?', 'Met je broers, zussen of partner samen de zaken van je ouders bijhouden: taken, deadlines, contracten en documenten op één plek, veilig gedeeld en met herinneringen.', [['ja-999', 'Ja, voor € 9,99 per maand voor de hele familie'], ['alleen-gratis', 'Alleen als het gratis is'], ['nee', 'Nee, niet nodig']])}</section>`,
    faq: [
      ['Is dit van de overheid?', 'Nee. ToeslagBuddy is onafhankelijk en hoort niet bij het CAK, de Belastingdienst of een gemeente. We leggen officiële regels uit en verwijzen naar de bron.'],
      ['Moet ik een account maken of betalen?', 'Nee. Alle rekenhulpen, gidsen en de checklist zijn gratis en werken zonder account. Wat je invult, blijft op je eigen apparaat.'],
      ['Mag ik de administratie van mijn ouder zomaar overnemen?', 'Alleen als je ouder dat goed vindt, of als er een volmacht, bewind of mentorschap is. Lees de <a href="/familie/gids/administratie-ouders-regelen/">gids over de administratie van je ouders</a>.'],
      ['Geven jullie juridisch of financieel advies?', 'Nee. We leggen standaardregels uit en rekenen ze door. Bij een testament, een erfenis, schulden of een conflict verwijzen we naar de notaris, het Juridisch Loket of schuldhulp.'],
    ],
  });
}


// ── Rekenhulpen ──
const veldEuro = (naam, label, hint = '', extra = '') => `<div class="f-veld"><label for="r-${naam}">${label}</label>${hint ? `<p class="hint" id="h-${naam}">${hint}</p>` : ''}<div class="f-euro"><input id="r-${naam}" name="${naam}" type="text" inputmode="decimal" autocomplete="off"${hint ? ` aria-describedby="h-${naam}"` : ''}${extra}></div></div>`;
const veldKeuze = (naam, legend, opties, { hint = '', gekozen = null, kaarten = false } = {}) => `<fieldset class="f-veld"><legend>${legend}</legend>${hint ? `<p class="hint">${hint}</p>` : ''}<div class="f-keuze${kaarten ? ' kaarten' : ''}">${opties.map(([w, t]) => `<input type="radio" name="${naam}" id="r-${naam}-${w}" value="${w}"${w === gekozen ? ' checked' : ''}><label for="r-${naam}-${w}">${t}</label>`).join('')}</div></fieldset>`;

/** Kop van een rekenhulp of gids; hoort er een foto bij deze pagina (data/foto-opdrachten.json), dan staat die ernaast. */
function kop(etiket, tekst, slug, extra = '') {
  const foto = fotoKop(slug), t = `<p class="f-etiket">${etiket}</p>${tekst}`;
  return `<div class="hero"${extra}>${foto ? `<div class="hero-foto"><div>${t}</div>\n${foto}</div>` : t}</div>`;
}

function rekenhulp({ slug, soort, title, description, h1, intro, regelIds, formulier, uitleg, faq }) {
  const regel = REGELS[regelIds[0]];
  const html = `
${kop('Gratis rekenhulp', `<h1>${esc(h1)}</h1><p class="intro">${intro}</p>`, slug)}
<div class="f-reken" data-rekenhulp="${soort}">
<form class="f-form" novalidate><h2>Jouw situatie</h2>
<noscript><p class="geen-js">Deze rekenhulp werkt alleen met JavaScript. De uitleg hieronder kun je wel lezen.</p></noscript>
${formulier}
<button class="knop" type="submit">Bereken</button>
<p class="privacy-noot">Wat je invult, blijft op je eigen apparaat. We slaan niets op.</p>
</form>
<div class="f-uitkomst" data-uitkomst data-leeg aria-live="polite"><div><div style="max-width:180px;margin:0 auto 12px">${ILLU.leeg}</div><p>Vul links je situatie in. De uitkomst komt hier te staan, met de berekening erbij.</p></div></div>
</div>
${bronnenRij(regel)}
${naarBrief(slug, uitleg)}
<div class="f-artikel">${uitleg}</div>
${regelsJson(regelIds)}`;
  return pagina({ slug, title, description, h1, kort: h1, kruimel: KRUIMEL(slug, h1, [['/familie/#rekenhulpen', 'Rekenhulpen']]), html, faq, script: ['familie-rekenhulp.js'], schemas: [{ '@context': 'https://schema.org', '@type': 'WebApplication', name: h1, url: config.url + slug, applicationCategory: 'FinanceApplication', operatingSystem: 'Alle', inLanguage: 'nl-NL', offers: { '@type': 'Offer', price: '0', priceCurrency: 'EUR' }, dateModified: regel.gecontroleerdOp }] });
}

function rekenhulpen() {
  const w = actueel(REGELS, 'wlz');
  const b = (r, k, d = 2) => euro(r.bedragen[k].waarde, d);
  const z = actueel(REGELS, 'zorgkosten');
  const wmo = actueel(REGELS, 'wmo');
  // Volgend jaar al bekend? Dan staat dat erbij, en schakelt de rekenhulp op 1 januari vanzelf om
  const wmoNa = REGELS[`wmo-${wmo.jaar + 1}`];
  // Grenzen die het CAK al publiceerde voordat alle rekenregels voor dat jaar er zijn
  const vooruit = REGELS[`vooruit-wlz-${w.jaar + 1}`];
  // Na 1 januari gelden de regels van vorig jaar niet meer, maar de nieuwe grenzen zijn er wel
  const vorig = !bruikbaar(w) && vooruit && bruikbaar(vooruit);
  // Vergelijking met het jaar ervoor: de bezoeker ziet wat er is veranderd
  const jaarEerder = REGELS[`wlz-${w.jaar - 1}`];
  const paar = vooruit ? [w, vooruit] : jaarEerder ? [jaarEerder, w] : null;
  const isIngegaan = vorig || !vooruit;
  // Zorgkosten: de aangifte over vorig jaar én de kosten van dit jaar
  const zDit = REGELS[`zorgkosten-${z.jaar + 1}`];
  const zJaren = [z, ...(zDit && bruikbaar(zDit) ? [zDit] : [])];
  const zNaam = zJaren.map((r) => r.jaar).join(' en ');
  const verkoop = new Date().getFullYear();
  const vast = (t) => t.replace(/€ /g, '€\u00a0'); // euroteken en bedrag op één regel
  const van = (r, laag, hoog) => vast(laag ? `${b(r, laag)} tot ${b(r, hoog)}` : `hoogstens ${b(r, hoog)}`);
  return [
    rekenhulp({
      slug: '/familie/rekenhulp/verpleeghuis/',
      soort: 'wlz',
      title: vorig ? `Eigen bijdrage verpleeghuis ${vooruit.jaar}: wat betaal je?` : `Eigen bijdrage verpleeghuis berekenen (${w.jaar})`,
      description: vorig ? `De eigen bijdrage voor het verpleeghuis is in ${vooruit.jaar} eerst ${b(vooruit, 'laagMin')} tot ${b(vooruit, 'laagMax')} per maand, daarna hoogstens ${b(vooruit, 'hoogMax')}. Zo rekent het CAK.` : `Bereken de lage en hoge eigen bijdrage voor het verpleeghuis (Wlz) in ${w.jaar}, volgens het CAK. Met uitleg over vermogen en de verkoop van het huis.`,
      h1: `Eigen bijdrage verpleeghuis berekenen`,
      intro: vorig ? vast(`In ${vooruit.jaar} betaalt je ouder de eerste 4 maanden ${b(vooruit, 'laagMin')} tot ${b(vooruit, 'laagMax')} per maand, en daarna hoogstens ${b(vooruit, 'hoogMax')}. Reken het na met de regels van ${w.jaar}: die van ${vooruit.jaar} zijn nog niet compleet.`) : `Wat gaat je vader of moeder betalen voor het verpleeghuis of voor langdurige zorg thuis? We rekenen het na met de methode die het CAK zelf gebruikt voor ${w.jaar}.`,
      regelIds: [w.id, vooruit?.id].filter(Boolean),
      formulier: `
${veldKeuze('zorg', 'Welke zorg krijgt je ouder?', [['instelling', 'Wonen in een verpleeghuis of zorginstelling'], ['vpt', 'Volledig pakket thuis'], ['mpt', 'Zorg thuis: modulair pakket of pgb']], { gekozen: 'instelling', kaarten: true })}
${veldKeuze('partner', 'Heeft je ouder een partner?', [['nee', 'Nee'], ['ja', 'Ja']], { gekozen: 'nee', hint: 'Getrouwd of geregistreerd partner. Het inkomen en vermogen van de partner tellen dan mee.' })}
${veldKeuze('aow', 'Heeft je ouder de AOW-leeftijd?', [['ja', 'Ja'], ['nee', 'Nee']], { gekozen: 'ja' })}
${veldEuro('verzamelinkomen', `Verzamelinkomen in ${w.peiljaar}`, `Staat op de belastingaanslag over ${w.peiljaar}. Geen aangifte gedaan? Neem het belastbaar loon van de jaaropgaven. Met partner: samen.`)}
${veldEuro('vermogen', `Spaargeld en beleggingen op 1 januari ${w.peiljaar}`, 'Vermogen in box 3 van de belastingaangifte, zoals spaargeld, beleggingen of een tweede woning. Met partner: samen.')}
<div data-toon="instelling">
${veldEuro('belasting', `Belasting over het inkomen in ${w.peiljaar}`, `Nodig voor de hoge eigen bijdrage. Het bedrag staat op de aanslag, of als ingehouden loonheffing op de jaaropgaven. Weet je het niet? Laat het leeg: dan zie je het hoogst mogelijke bedrag.`)}
${veldEuro('arbeid', 'Inkomsten uit werk (als die er zijn)', 'Loon uit werk in dat jaar. AOW en pensioen tellen hier niet mee. Meestal is dit € 0.')}
</div>`,
      uitleg: `
<h2>Zo werkt de eigen bijdrage</h2>
<p>Voor langdurige zorg betaal je een eigen bijdrage aan het CAK. Er zijn twee soorten:</p>
<ul>
<li><strong>Lage eigen bijdrage:</strong> de eerste 4 maanden in een instelling, en altijd bij langdurige zorg thuis. In ${w.jaar} is dat minimaal ${b(w, 'laagMin')} en maximaal ${b(w, 'laagMax')} per maand.</li>
<li><strong>Hoge eigen bijdrage:</strong> meestal vanaf de vijfde maand in een instelling. In ${w.jaar} is dat maximaal ${b(w, 'hoogMax')} per maand.</li>
</ul>
<p>In sommige persoonlijke situaties blijft ook na 4 maanden de lage eigen bijdrage gelden. Wat voor jullie geldt, staat op de beschikking van het CAK.</p>
${paar ? `<h2>${isIngegaan ? `Wat is er in ${paar[1].jaar} anders?` : `Wat verandert er in ${paar[1].jaar}?`}</h2>
<p>De bedragen ${isIngegaan ? 'gingen' : 'gaan'} op 1 januari ${paar[1].jaar} iets omhoog. Het CAK rekent ${isIngegaan ? 'nu' : 'dan'} met het inkomen en vermogen van ${paar[1].peiljaar}.</p>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Eigen bijdrage Wlz ${paar[0].jaar} en ${paar[1].jaar}"><table class="f-tabel"><thead><tr><th>Per maand</th><th>${paar[0].jaar}</th><th>${paar[1].jaar}</th></tr></thead><tbody>
<tr><td>Eerste 4 maanden in een instelling, of volledig pakket thuis</td><td>${van(paar[0], 'laagMin', 'laagMax')}</td><td>${van(paar[1], 'laagMin', 'laagMax')}</td></tr>
<tr><td>Zorg thuis: modulair pakket of pgb</td><td>${van(paar[0], 'mptMin', 'mptMax')}</td><td>${van(paar[1], 'mptMin', 'mptMax')}</td></tr>
<tr><td>Langer dan 4 maanden in een instelling</td><td>${van(paar[0], '', 'hoogMax')}</td><td>${van(paar[1], '', 'hoogMax')}</td></tr>
<tr><td>Vermogen dat niet meetelt (alleenstaand)</td><td>${b(paar[0], 'toetsbedragAlleen', 0)}</td><td>${b(paar[1], 'toetsbedragAlleen', 0)}</td></tr>
<tr><td>Vermogen dat niet meetelt (met partner)</td><td>${b(paar[0], 'toetsbedragPartner', 0)}</td><td>${b(paar[1], 'toetsbedragPartner', 0)}</td></tr></tbody></table></div>
<p>Krijgt je ouder met AOW een korting omdat de oude ouderentoeslag is vervallen? Die wordt kleiner: in 2027 gaat er twee derde af, en vanaf 2028 vervalt hij. ${bronLink('cak-wlz-2027', 'CAK: veranderingen in 2027')}</p>` : ''}
<div class="f-kern"><h2>Drie dingen die vaak verrassen</h2><ul>
<li><strong>Het CAK kijkt 2 jaar terug.</strong> Voor ${w.jaar} telt het inkomen en vermogen van ${w.peiljaar}${vorig ? `, voor ${vooruit.jaar} dat van ${vooruit.peiljaar}` : ''}.</li>
<li><strong>Spaargeld telt mee, maar niet alles.</strong> Tot ${b(w, 'toetsbedragAlleen', 0)} (alleenstaand) of ${b(w, 'toetsbedragPartner', 0)} (met partner) telt vermogen niet mee. Van wat daarboven zit, telt 4% mee als inkomen.</li>
<li><strong>Het huis verkopen werkt pas later door.</strong> De opbrengst staat pas op 1 januari van het volgende jaar als vermogen op de bank, en telt dan 2 jaar later mee. Bij verkoop in ${verkoop} merk je het dus voor het eerst in ${verkoop + 3}.</li>
</ul></div>
<h2>Is het inkomen nu veel lager dan 2 jaar geleden?</h2>
<p>Dan kun je bij het CAK een aanpassing van de eigen bijdrage aanvragen. Het CAK rekent dan met het inkomen van nu. Voor de eigen bijdrage van ${w.jaar} kan dat tot 1 mei ${w.jaar + 1}. ${bronLink('cak-wlz-aanpassen', 'CAK: aanpassing aanvragen')}</p>
<h2>Waar deze rekenhulp niet voor is</h2>
<p>De uitkomst is een indicatie. Het CAK stelt de bijdrage vast en kent uitzonderingen die wij niet doorrekenen, zoals een partner die ook zorg krijgt, alimentatie of inkomen uit het buitenland. Controleer de uitkomst met de <a href="${esc(w.controleerBij)}" rel="noopener">rekenhulp van het CAK</a>.</p>`,
      faq: [
        ['Telt het eigen huis mee voor de eigen bijdrage?', 'Het CAK telt vermogen in box 3 mee, zoals spaargeld, beleggingen en een tweede woning. Of het huis van je ouder in box 3 valt, hangt af van de belastingaangifte: staat het huis lang leeg of wordt het verhuurd, dan kan dat veranderen. Kijk in de aangifte of vraag het na bij de Belastingdienst. Wordt het huis verkocht, dan wordt de opbrengst spaargeld. Dat telt mee vanaf het moment dat het op 1 januari op de bank staat, en het CAK kijkt daarbij 2 jaar terug.'],
        ['Kan ik de eigen bijdrage verlagen door geld te schenken?', 'Een schenking verlaagt het vermogen, maar je merkt dat pas na 2 jaar in de eigen bijdrage. Schenken heeft ook gevolgen voor de schenkbelasting en voor de erfenis. Bespreek dit met een notaris; wij geven hier geen advies over.'],
        ['Wat is zak- en kleedgeld?', `Een bedrag dat je ouder altijd overhoudt voor persoonlijke uitgaven. In ${w.jaar} is dat ${b(w, 'zakKleedgeldAlleen', 0)} per jaar voor een alleenstaande. Het CAK trekt dit af bij de berekening van de hoge eigen bijdrage.`],
      ],
    }),
    rekenhulp({
      slug: '/familie/rekenhulp/zorgkosten/',
      soort: 'zorgkosten',
      title: `Aftrek zorgkosten ${zNaam}: haal je de drempel?`,
      description: `Bereken de aftrek specifieke zorgkosten voor ${zNaam}: de drempel bij jouw inkomen en de verhoging van 40% of 113%. Met de officiële bedragen.`,
      h1: 'Aftrek zorgkosten berekenen',
      intro: `Veel ouderen laten de aftrek van zorgkosten liggen. Kijk of je ouder de drempel haalt over ${z.jaar}, en wat de verhoging doet. De aangifte over ${z.jaar} doe je in ${z.jaar + 1}.`,
      regelIds: zJaren.map((r) => r.id),
      formulier: `
${zJaren.length > 1 ? veldKeuze('jaar', 'Over welk jaar?', zJaren.map((r) => [String(r.jaar), r === z ? `${r.jaar}, voor de aangifte van nu` : `${r.jaar}, de kosten van dit jaar`]), { gekozen: String(z.jaar) }) : ''}
${veldKeuze('partner', 'Is er het hele jaar een fiscale partner?', [['nee', 'Nee'], ['ja', 'Ja']], { gekozen: 'nee' })}
${veldKeuze('aow', 'AOW-leeftijd op 1 januari?', [['ja', 'Ja'], ['nee', 'Nee']], { gekozen: 'ja', hint: 'Met partner: het is genoeg als één van beiden de AOW-leeftijd heeft.' })}
${veldEuro('drempelinkomen', 'Drempelinkomen', 'Het totaal van de inkomsten en aftrekposten in box 1, 2 en 3, zonder de persoonsgebonden aftrek. Met partner: samen. Bij alleen AOW en pensioen is dit ongeveer het bruto jaarinkomen.')}
${veldEuro('kostenMetVerhoging', 'Zorgkosten die meetellen voor de verhoging', 'Bijvoorbeeld hulpmiddelen, vervoer naar arts of ziekenhuis, een dieet op voorschrift, extra gezinshulp.')}
${veldEuro('kostenZonderVerhoging', 'Kosten voor genees- en heelkundige hulp', 'Bijvoorbeeld tandarts of fysiotherapie die niet is vergoed, en reiskosten voor ziekenbezoek. Hiervoor geldt geen verhoging.')}`,
      uitleg: `
<h2>Zo werkt de aftrek</h2>
<p>Zorgkosten die niet zijn vergoed, mag je aftrekken voor zover ze boven een drempel komen. De drempel hangt af van het drempelinkomen. Dit zijn de bedragen voor ${z.jaar}. Niet alle zorgkosten tellen mee; de Belastingdienst heeft een overzicht van wat wel en niet aftrekbaar is.</p>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Drempel zorgkosten"><table class="f-tabel"><thead><tr><th>Drempelinkomen (zonder partner)</th><th>Drempel</th></tr></thead><tbody>
<tr><td>tot en met ${b(z, 'grensLaagAlleen', 0)}</td><td>${b(z, 'drempelMinAlleen', 0)}</td></tr>
<tr><td>tot en met ${b(z, 'grensHoog', 0)}</td><td>1,65% van het drempelinkomen</td></tr>
<tr><td>daarboven</td><td>${b(z, 'drempelVastHoog', 0)} + 5,75% van het bedrag boven ${b(z, 'grensHoog', 0)}</td></tr></tbody></table></div>
<p>Met een fiscale partner tel je kosten en inkomens bij elkaar op; de vaste drempel is dan ${b(z, 'drempelMinPartner', 0)} tot een drempelinkomen van ${b(z, 'grensLaagPartner', 0)}.</p>
${zJaren[1] ? `<h3>En in ${zJaren[1].jaar}?</h3>
<p>De bedragen gingen iets omhoog. Tot en met ${b(zJaren[1], 'grensLaagAlleen', 0)} is de drempel ${b(zJaren[1], 'drempelMinAlleen', 0)}, met een fiscale partner ${b(zJaren[1], 'drempelMinPartner', 0)} tot en met ${b(zJaren[1], 'grensLaagPartner', 0)}. Daarboven is het 1,65%, en boven ${b(zJaren[1], 'grensHoog', 0)} is het ${b(zJaren[1], 'drempelVastHoog', 0)} plus 5,75% van het meerdere. De verhoging geldt tot een drempelinkomen van ${b(zJaren[1], 'verhogingGrens', 0)}. ${bronLink('stcrt-belasting-2027', 'Staatscourant: belastingbedragen 2027')}</p>` : ''}
<div class="f-kern"><h2>De verhoging: meer aftrekken dan je betaalde</h2><ul>
<li>Is het drempelinkomen niet hoger dan ${b(z, 'verhogingGrens', 0)}? Dan mag je een deel van de kosten verhogen.</li>
<li>Met de AOW-leeftijd op 1 januari: <strong>113%</strong> erbij. Jonger: 40%.</li>
<li>De verhoging geldt niet voor genees- en heelkundige hulp en reiskosten ziekenbezoek.</li></ul></div>
<p>Welke kosten precies meetellen en welke bewijzen je moet bewaren, staat bij de <a href="${esc(BRONNEN['bd-zorgkosten-overzicht']?.url || z.controleerBij)}" rel="noopener">Belastingdienst</a>.</p>`,
      faq: [['Geldt dit ook voor eerdere jaren?', 'De drempels en grenzen verschillen per jaar. Deze rekenhulp rekent met de bedragen van het jaar dat je kiest. De bedragen van eerdere jaren staan bij de Belastingdienst.']],
    }),
    rekenhulp({
      slug: '/familie/rekenhulp/wmo/',
      soort: 'wmo',
      title: `Eigen bijdrage Wmo ${wmo.jaar}: wat betaal je en wat verandert er?`,
      description: `De eigen bijdrage voor hulp via de gemeente (Wmo) is in ${wmo.jaar} maximaal ${b(wmo, 'abonnementstarief')} per maand${wmoNa ? `, in ${wmoNa.jaar} ${b(wmoNa, 'abonnementstarief')}` : ''}. Zie of je ouder betaalt en wat er verandert.`,
      h1: 'Eigen bijdrage Wmo',
      intro: `Krijgt je ouder hulp via de gemeente, zoals huishoudelijke hulp of een traplift? In ${wmo.jaar} betaal je daarvoor een vast bedrag. Vanaf 2028 hangt de bijdrage naar verwachting af van inkomen en vermogen.`,
      regelIds: [wmo.id, wmoNa?.id].filter(Boolean),
      formulier: `
${veldKeuze('partner', 'Woont je ouder samen met een partner?', [['nee', 'Nee, alleen'], ['ja', 'Ja']], { gekozen: 'nee' })}
<div data-toon="ja" hidden>${veldKeuze('beideAow', 'Hebben beiden de AOW-leeftijd?', [['ja', 'Ja, allebei'], ['nee', 'Nee, minstens één nog niet']], { gekozen: 'ja' })}</div>
${veldKeuze('wlz', 'Betaalt je ouder al een eigen bijdrage voor langdurige zorg (Wlz)?', [['nee', 'Nee'], ['ja', 'Ja']], { gekozen: 'nee' })}
${veldEuro('inkomen', 'Jaarinkomen van het huishouden (voor het plan)', 'Alleen nodig om te zien wat het plan van het kabinet zou betekenen.')}`,
      uitleg: `
<h2>Wat betaal je in ${wmo.jaar}?</h2>
<p>Bijna iedereen betaalt voor hulp of ondersteuning uit de Wmo een vast bedrag van maximaal <strong>${b(wmo, 'abonnementstarief')} per maand</strong>. Het maakt niet uit hoeveel hulp je krijgt of wat je inkomen is.</p>
${wmoNa ? `<p><strong>Vanaf 1 januari ${wmoNa.jaar} is dat ${b(wmoNa, 'abonnementstarief')} per maand.</strong> Betaal je met automatische incasso? Dan hoef je niets te doen: in januari betaal je nog de bijdrage van december. ${bronLink('cak-wmo-2027', 'CAK: eigen bijdrage 2027')}</p>` : ''}
<ul><li>Heb je een partner en heeft minstens één van jullie de AOW-leeftijd nog niet? Dan betaal je niets.</li>
<li>Betaal je al een eigen bijdrage voor de Wlz of voor beschermd wonen? Dan betaal je niet ook nog voor de Wmo.</li>
<li>Sommige gemeenten vragen geen bijdrage van mensen met een laag inkomen. Vraag dit na bij de gemeente.</li></ul>
<div class="f-kern"><h2>Het plan: een bijdrage naar inkomen en vermogen</h2><ul>
<li>Het kabinet wil de vaste bijdrage vervangen door een bijdrage die afhangt van inkomen en vermogen.</li>
<li><strong>De Tweede Kamer stemde op 17 december 2026 in.</strong> De nieuwe bijdrage gaat naar verwachting in op <strong>1 januari 2028</strong>; de Eerste Kamer moet nog stemmen. In 2027 blijft er een vast bedrag per maand gelden.</li>
<li>De bijdrage wordt berekend met het inkomen en vermogen van <strong>2 jaar eerder</strong>. Voor 2028 telt dus je inkomen en vermogen van 2026.</li>
<li>In het voorstel: ${euro(wmo.plan.bedragen.minimum.waarde)} per maand bij een inkomen tot ongeveer ${euro(wmo.plan.bedragen.grensAlleen.waarde, 0)} (alleenstaand) of ${euro(wmo.plan.bedragen.grensMeer.waarde, 0)} (met meer personen), oplopend tot maximaal ${euro(wmo.plan.bedragen.maximum.waarde, 0)} per maand vanaf ongeveer ${euro(wmo.plan.bedragen.maxVanafAlleen.waarde, 0)} of ${euro(wmo.plan.bedragen.maxVanafMeer.waarde, 0)}.</li></ul>${bronLink('ro-wmo-2027', 'Rijksoverheid: plan en uitstel')} ${bronLink('ro-wmo', 'Rijksoverheid: eigen bijdrage Wmo')}</div>
<p>Gemeenten kunnen besluiten mensen met een laag inkomen geen bijdrage te laten betalen, en bij financiële problemen kan er een uitzondering komen. De bijdrage stapelt niet met de eigen bijdrage voor beschermd wonen of de Wlz, en je betaalt nooit meer dan de kostprijs van bijvoorbeeld een scootmobiel of traplift.</p>
<p>Zodra de wet definitief is en de bedragen vaststaan, passen we deze pagina aan.</p>`,
      faq: [],
    }),
  ];
}

// ── Checklist na een overlijden ──
function checklist() {
  const slug = '/familie/checklist/na-overlijden/';
  const html = `
<div class="hero"><p class="f-etiket">Gratis checklist</p><h1>Wat moet je regelen na een overlijden?</h1><p class="intro">Stap voor stap, in de volgorde waarin het speelt. Je hoeft niet alles meteen te doen. Vink af wat klaar is; dat onthoudt alleen je eigen apparaat.</p></div>
<div class="f-artikel" style="max-width:820px" data-checklist>
<div class="f-check-kop"><strong data-check-tekst>0 van ${FASES.reduce((n, f) => n + f.stappen.length, 0)} gedaan</strong><div class="f-balk" role="img" aria-label="Voortgang"><i data-check-balk></i></div><button type="button" class="knop-licht" data-check-print>${icoon('download', 'klein')} Print</button></div>
${FASES.map((f) => `<section class="f-fase"><h2>${esc(f.titel)}</h2>${f.stappen.map((s) => `<div class="f-check${s.belangrijk ? ' belangrijk' : ''}"><input type="checkbox" id="c-${s.id}" data-stap="${s.id}"><div><label for="c-${s.id}">${esc(s.titel)}</label><p>${esc(s.tekst)}</p>${s.bron ? bronLink(s.bron) : ''}</div></div>`).join('')}</section>`).join('')}
<div class="f-kern" style="margin-top:40px"><h2>En de toeslagen?</h2><p>Na een overlijden kan het recht op zorgtoeslag, huurtoeslag of kindgebonden budget veranderen. Wie alleen overblijft, krijgt soms juist méér. Geef de wijziging binnen 4 weken door, dan hoef je later niets terug te betalen.</p><p class="f-knoppen" style="margin-top:14px"><a class="knop" href="/familie/gids/toeslagen-na-overlijden-partner/">Lees wat er verandert</a><a class="knop-licht" href="/#check">Reken de nieuwe toeslag uit</a></p></div>
${briefBuddyBlok({ kop: 'Brief gekregen op naam van de overledene?', tekst: 'BriefBuddy legt uit van wie de brief is, wat er moet gebeuren en vóór welke datum. Kun je niet op tijd betalen? Dan maakt hij ook je antwoord.' })}
<p class="f-klein">Deze checklist is algemene informatie en geen juridisch advies. Bij schulden, een testament met bijzondere bepalingen of onenigheid: vraag een notaris of het Juridisch Loket. Bronnen gecontroleerd op ${datumLang(REGELS.overlijden.gecontroleerdOp)}.</p>
</div>`;
  return pagina({ slug, title: 'Checklist na een overlijden: wat moet je regelen?', description: 'Wat moet je regelen na een overlijden, in welke volgorde en vóór wanneer? Checklist met termijnen voor erfbelasting, belastingaangifte en toeslagen.', h1: 'Checklist na een overlijden', kort: 'Checklist na een overlijden', kruimel: KRUIMEL(slug, 'Checklist na een overlijden'), html, script: ['familie-checklist.js'], schemas: [{ '@context': 'https://schema.org', '@type': 'HowTo', name: 'Wat moet je regelen na een overlijden?', inLanguage: 'nl-NL', step: FASES.flatMap((f) => f.stappen).map((s) => ({ '@type': 'HowToStep', name: s.titel, text: s.tekst })) }] });
}

// ── Gidsen ──
function gidsen() {
  const hub = '/familie/gids/';
  const lijst = pagina({
    slug: hub,
    title: 'Gidsen: regelzaken voor je ouders, in gewone taal',
    description: 'Korte gidsen over de administratie van je ouders, de kosten van een verpleeghuis, erven, toeslagen na een overlijden en meer. Elke gids met officiële bronnen.',
    h1: 'Gidsen',
    kort: 'Gidsen',
    kruimel: KRUIMEL(hub, 'Gidsen'),
    html: `<div class="hero"><p class="f-etiket">Gidsen</p><h1>Regelzaken voor je ouders, in gewone taal</h1><p class="intro">Korte uitleg met de kern bovenaan. Elke gids verwijst naar de officiële bron en naar een rekenhulp of checklist.</p></div>
<div class="f-gidsen">${GIDSEN.map((g) => `<a class="f-kaart" href="${hub}${g.slug}/"><span class="f-ico">${icoon(g.icoon, 'groot')}</span><h2 class="f-kaart-kop">${esc(g.kort)}</h2><p>${esc(g.kern[0])}</p><span class="f-meer">Lees de gids ${icoon('pijl', 'klein')}</span></a>`).join('\n')}</div>`,
  });
  const artikelen = GIDSEN.map((g) => {
    const slug = `${hub}${g.slug}/`;
    const bijgewerkt = REGELS.overlijden.gecontroleerdOp;
    return pagina({
      slug,
      title: g.titel,
      description: g.description,
      h1: g.titel,
      kort: g.kort,
      kruimel: KRUIMEL(slug, g.kort, [[hub, 'Gidsen']]),
      html: `<article class="f-artikel">${kop('Gids', `<h1>${esc(g.titel)}</h1>`, slug, ' style="padding-bottom:0"')}
<p class="f-meta"><span>Bijgewerkt op ${datumLang(bijgewerkt)}</span><span>Leestijd ± 3 minuten</span></p>
<div class="f-kern"><h2>In het kort</h2><ul>${g.kern.map((k) => `<li>${esc(k)}</li>`).join('')}</ul></div>
${g.html}
<p class="f-knoppen" style="margin-top:32px"><a class="knop" href="${g.hulp[0]}">${esc(g.hulp[1])}</a></p>
<nav class="lees-ook" aria-labelledby="lees-ook"><h2 id="lees-ook">Lees ook</h2><ul>${GIDSEN.filter((x) => x !== g).map((x) => `<li><a href="${hub}${x.slug}/">${esc(x.titel)}</a></li>`).join('')}<li><a href="/familie/bronnen/">Waar onze regels en bedragen vandaan komen</a></li></ul></nav>
${g.bronnen.length ? `<p class="f-bronnen"><span>Bronnen:</span> ${g.bronnen.map((b) => bronLink(b, `${BRONNEN[b]?.naam}: ${BRONNEN[b]?.titel || b}`)).join(' ')}</p>` : ''}
<p class="f-klein">Algemene informatie, geen advies voor jouw situatie. Bij twijfel: vraag de instantie zelf, een notaris of het Juridisch Loket.</p></article>`,
      schemas: [{ '@context': 'https://schema.org', '@type': 'Article', headline: g.titel, description: g.description, inLanguage: 'nl-NL', dateModified: bijgewerkt, author: { '@type': 'Organization', name: config.naam }, publisher: { '@type': 'Organization', name: config.naam }, mainEntityOfPage: config.url + slug }],
    });
  });
  return [lijst, ...artikelen];
}

// ── Bronnen ──
function overige() {
  const perSite = {};
  for (const [id, b] of Object.entries(BRONNEN)) (perSite[b.naam] = perSite[b.naam] || []).push({ id, ...b });
  const index = existsSync(join(ROOT, 'data/familie/bronnen/index.json')) ? lees('data/familie/bronnen/index.json') : { bijgewerkt: null };
  const nietOpgehaald = lees('data/familie/bronnen.json').nietOpgehaald || [];
  const bronnen = pagina({
    slug: '/familie/bronnen/',
    title: 'Bronnen en controles: ouders en zorg',
    description: 'Alle officiële bronnen achter de regels en bedragen voor ouders en zorg, en wanneer ze voor het laatst zijn gecontroleerd.',
    h1: 'Bronnen en controles',
    kort: 'Bronnen',
    kruimel: KRUIMEL('/familie/bronnen/', 'Bronnen'),
    html: `<article class="f-artikel" style="max-width:860px"><div class="hero" style="padding-bottom:0"><p class="f-etiket">Bronnen</p><h1>Waar onze regels en bedragen vandaan komen</h1></div>
<p class="intro">Elk bedrag in de rekenhulpen en elke termijn in de checklist komt van een officiële pagina. We halen die pagina's automatisch op en vergelijken ze met onze regels.</p>
<div class="f-kern"><h2>Zo controleren we</h2><ul><li>Elke week haalt onze bronnen-robot de pagina's hieronder op en bewaart de tekst.</li><li>Een controle vergelijkt elk bedrag en elke aangehaalde zin met die tekst. Staat iets er niet meer letterlijk, dan krijgen wij een melding.</li><li>Een regel die we langer dan 400 dagen niet konden bevestigen, schakelen we uit. De rekenhulp verwijst dan naar de instantie.</li></ul></div>
<p>Laatste ophaalronde: <strong>${index.bijgewerkt ? datumLang(index.bijgewerkt) : 'nog niet uitgevoerd'}</strong>. Regels: ${Object.values(REGELS).map((r) => `${esc(r.titel)} (gecontroleerd op ${datumLang(r.gecontroleerdOp)})`).join('; ')}.</p>
${Object.entries(perSite).sort().map(([site, lijst]) => `<h2>${esc(site)}</h2><ul>${lijst.sort((a, b) => (a.titel || a.id).localeCompare(b.titel || b.id)).map((b) => `<li><a href="${esc(b.url)}" rel="noopener">${esc(b.titel || b.url)}</a>${b.status !== 'ok' && b.status !== 'onbekend' ? ' <span class="f-pil let">niet opgehaald</span>' : ''}</li>`).join('')}</ul>`).join('')}
<h2 id="robot">Onze bronnen-robot</h2>
<p>De robot meldt zich als <code>ToeslagBuddyBronnen/1.0</code>. Hij leest eerst robots.txt, haalt per site één pagina tegelijk op met minstens 5 seconden ertussen, en stopt als een site hem weigert. Hij omzeilt geen blokkades.</p>
${nietOpgehaald.length ? `<p>Niet opgehaald: ${nietOpgehaald.map((n) => `<strong>${esc(n.site)}</strong>: ${esc(n.reden)}`).join(' ')}</p>` : ''}
<p>Beheer je een van deze sites en wil je dat we iets anders doen? Mail naar <a href="mailto:info@toeslagbuddy.nl">info@toeslagbuddy.nl</a>.</p></article>`,
  });
  return [bronnen];
}

// ── Stijlpagina: het ontwerpsysteem in beeld ──
function stijl() {
  const kleuren = ['bg', 'vlak', 'vlak-2', 'lucht', 'lijn', 'lijn-sterk', 'tekst', 'zacht', 'merk', 'merk-vast', 'merk-licht', 'accent', 'accent-licht', 'goud', 'goud-licht', 'blauw', 'blauw-licht', 'pruim', 'pruim-licht', 'goed', 'goed-licht', 'rood', 'rood-licht'];
  const iconen = [...readFileSync(join(ROOT, 'public/img/iconen.svg'), 'utf8').matchAll(/<symbol id="([^"]+)"/g)].map((m) => m[1]);
  const html = `<div class="hero"><p class="f-etiket">Ontwerpsysteem</p><h1>Stijl</h1><p class="intro">Alle bouwstenen van de site op één pagina: kleuren, letters, iconen, illustraties en onderdelen. Licht is de standaard; donker kiest de bezoeker zelf, onderaan de pagina.</p></div>
<section class="f-sectie" style="margin-top:32px"><h2>Kleuren</h2><div class="f-raster" style="grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:12px">${kleuren.map((k) => `<div style="border:1px solid var(--lijn);border-radius:14px;overflow:hidden;background:var(--vlak)"><div style="height:64px;background:var(--${k})"></div><div style="padding:8px 10px;font-size:.82rem;font-weight:700">--${k}</div></div>`).join('')}</div></section>
<section class="f-sectie"><h2>Letters</h2><div class="f-kaart"><h1 style="margin-bottom:8px">Kop 1 in Fraunces: € 1.282,09</h1><h2 style="margin:0 0 8px">Kop 2: samen regelen</h2><h3 style="margin:0 0 8px">Kop 3: je mist geen termijn</h3><p class="intro" style="margin:0 0 8px">Inleiding in Figtree, iets groter en zachter van kleur.</p><p style="color:var(--tekst)">Lopende tekst op 18 px. Cijfers staan in tabelstand: € 0,00 · € 21,80 · € 3.061,80. <a href="#">Een link</a> en <strong>vette tekst</strong>.</p><p class="f-klein">Kleine tekst voor bijschriften, nooit kleiner dan 14 px.</p></div></section>
<section class="f-sectie"><h2>Knoppen en invoer</h2><div class="f-kaart"><div class="f-knoppen"><a class="knop groot" href="#">Grote knop</a><a class="knop" href="#">Knop</a><a class="knop-licht" href="#">Tweede keus</a><button class="knop-stil" type="button">Stille knop</button><button class="knop" type="button" disabled>Uitgeschakeld</button><button class="fa-mini" type="button">Mini</button><button class="fa-mini vol" type="button">Mini vol</button></div>
<div style="display:grid;gap:8px 24px;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));margin-top:24px">${veldEuro('s1', 'Bedrag', 'Met een toelichting eronder.')}${veldKeuze('s2', 'Keuze', [['a', 'Ja'], ['b', 'Nee']], { gekozen: 'a' })}<div class="f-veld"><label for="s3">Keuzelijst</label><select id="s3"><option>Partner</option><option>Kind</option></select></div></div>
<p><span class="f-pil">neutraal</span> <span class="f-pil let">over 46 dagen</span> <span class="f-pil nu">over 6 dagen</span> <span class="f-pil goed">gedaan</span> <span class="f-pil blauw">nieuw</span> ${bronLink('cak-wlz-laag', 'CAK: bronlabel')}</p></div></section>
<section class="f-sectie"><h2>Kaarten</h2><div class="f-raster"><div class="f-kaart"><span class="f-ico">${icoon('kalender', 'groot')}</span><h3>Kaart met icoon</h3><p>Rustig vlak, zachte schaduw, één onderwerp.</p></div><a class="f-kaart" href="#"><span class="f-ico groen">${icoon('familie', 'groot')}</span><h3>Kaart als link</h3><p>Komt iets omhoog als je eroverheen beweegt.</p><span class="f-meer">Open ${icoon('pijl', 'klein')}</span></a><div class="f-stap"><h3>Stap</h3><p>Genummerd blok voor uitleg in stappen.</p></div></div></section>
<section class="f-sectie"><h2>Iconen</h2><div class="f-kaart" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:16px">${iconen.map((i) => `<div style="display:grid;justify-items:center;gap:6px;font-size:.75rem;color:var(--zacht)">${icoon(i, 'groot')}<span>${i}</span></div>`).join('')}</div></section>
<section class="f-sectie"><h2>Illustraties</h2><div class="f-raster">${Object.entries(ILLU).map(([n, svg]) => `<div class="f-kaart"><div style="max-width:260px;margin:0 auto">${svg}</div><p class="f-klein" style="text-align:center;margin-top:8px">${n}</p></div>`).join('')}</div></section>
<section class="f-band"><div><h2>Lichtblauwe band</h2><p>Voor een belofte of een oproep. Groene knop erop.</p><p class="f-knoppen" style="margin-top:16px"><a class="knop" href="#">Knop op lichtblauw</a></p></div><ul><li>${icoon('schild')}<span><strong>Punt met icoon</strong><small>Toelichting in zachtere kleur.</small></span></li><li>${icoon('slot')}<span><strong>Nog een punt</strong><small>Zelfde opbouw.</small></span></li></ul></section>`;
  return { taal: 'nl', css: ['familie'], bodyKlasse: 'familie-pagina', zonderHulp: true, sectie: 'toeslagen', zonderSub: true, slug: '/stijl/', title: 'Stijl: het ontwerpsysteem', description: 'Het ontwerpsysteem van ToeslagBuddy: kleuren, letters, iconen en onderdelen.', h1: 'Stijl', kort: 'Stijl', kruimel: [], html, noindex: true };
}

// Gestructureerde gegevens per soort pagina, zodat zoekmachines en
// AI-assistenten begrijpen wat de pagina is. Geen verzonnen beoordelingen.
function schemasVoor(p) {
  const url = config.url + p.slug;
  const uitgever = { '@type': 'Organization', name: config.naam, url: config.url + '/' };
  const gecontroleerd = Object.values(REGELS).map((r) => r.gecontroleerdOp).filter(Boolean).sort().pop();
  if (p.slug === '/familie/') {
    return [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: p.h1, url, inLanguage: 'nl-NL', description: p.description, publisher: uitgever }];
  }
  if (/^\/familie\/checklist\/.+/.test(p.slug)) {
    return [{ '@context': 'https://schema.org', '@type': 'Article', headline: p.h1, description: p.description, url, mainEntityOfPage: url, inLanguage: 'nl-NL', dateModified: gecontroleerd, author: uitgever, publisher: uitgever, image: config.url + '/og-familie.png' }];
  }
  return [];
}

export function bouwFamilie({ dist, versie, layout }) {
  const paginas = [landing(), ...rekenhulpen(), checklist(), ...gidsen(), ...overige(), stijl()];
  for (const p of paginas) {
    p.versie = versie;
    p.schemas = [...(p.schemas || []), ...schemasVoor(p)];
    const faq = p.faq && p.faq.length ? `<section class="faq f-sectie" style="max-width:820px"><h2>Veelgestelde vragen</h2>${p.faq.map(([q, a]) => `<details><summary>${esc(q)}</summary><div><p>${a}</p></div></details>`).join('')}</section>` : '';
    const dir = join(dist, p.slug);
    mkdirSync(dir, { recursive: true });
    const video = { '/familie/rekenhulp/verpleeghuis/': 'verpleeghuis', '/familie/checklist/na-overlijden/': 'na-overlijden' }[p.slug];
    writeFileSync(join(dir, 'index.html'), layout(p, p.html + (video ? `<section class="f-sectie" style="max-width:860px">${uitlegVideo(video)}</section>` : '') + faq));
  }
  return { paginas, regels: Object.keys(REGELS).length, gidsen: GIDSEN.length };
}
