import {
  zorgtoeslag,
  huurtoeslag,
  kindgebondenBudget,
  kinderopvangtoeslag,
  kinderbijslag,
  allesCheck,
  euro as euroTaal,
} from './toeslagen.js';
import { JAAR, KINDEROPVANGTOESLAG } from './params.js';
import { kinderopvangParams } from './params-officieel.js';
import { partnerKaart } from './partnerkaart.js';
import { beoordeelBlok } from './beoordelen.js';

// Het jaar van de laatste berekening (keuze bovenaan de rekenhulp)
let REKENJAAR = JAAR;
const kotVan = (jaar) => kinderopvangParams(jaar) || KINDEROPVANGTOESLAG;
import { zzpCheck, herinneringIcs } from './zzp.js';
import { uitlegBijResultaat } from './persona.js';
import { CONFIG } from './config.js';
import { valideer, leesGetal } from './validatie.js';
import { jaarstrook } from './jaarstrook.js';
import { AANVRAAG } from './aanvraag.js';
import { teksten, paginaTaal } from './i18n.js';

// Taal uit <html lang>; alle teksten van de uitkomst komen uit src/i18n (app)
const TAAL = paginaTaal();
const T = teksten(TAAL).app;
const euro = (n, d = 0) => euroTaal(n, d, TAAL);
// Partnerlinks zijn Nederlandse aanbieders: alleen op Nederlandse pagina's
const PARTNERS = TAAL === 'nl' ? CONFIG.partners || {} : {};

const getal = (v) => leesGetal(v) || 0; // de invoercontrole heeft onleesbare bedragen er dan al uit gehaald

function lees(form) {
  const fd = new FormData(form);
  const d = {};
  for (const [k, v] of fd.entries()) {
    if (k in d) d[k] = [].concat(d[k], v);
    else d[k] = v;
  }
  const ja = (k) => d[k] === 'ja';
  const kinderen = [...form.querySelectorAll('[data-kids-lijst] select')].map((s) => Number(s.value));
  const opvang = [...form.querySelectorAll('[data-opvang-rij]')].map((r) => ({
    soort: r.querySelector('select').value,
    uren: getal(r.querySelector('[name=uren]').value),
    uurprijs: getal(r.querySelector('[name=uurprijs]').value),
  }));
  return {
    taal: TAAL,
    jaar: d.jaar ? getal(d.jaar) : undefined,
    partner: ja('partner'),
    inkomen: getal(d.inkomen),
    voorschot: getal(d.voorschot),
    vermogen: getal(d.vermogen),
    kaleHuur: getal(d.kaleHuur),
    personen: getal(d.personen) || 1,
    volwassenen: getal(d.volwassenen) || 1,
    leeftijd: d.leeftijd ? getal(d.leeftijd) : undefined,
    aow: ja('aow') || getal(d.leeftijd) >= 67, // vinkje vergeten? De leeftijd zegt het ook
    aangepasteWoning: ja('aangepasteWoning'),
    huurt: ja('huurt'),
    medebewoners: getal(d.medebewoners),
    inkomenMedebewoners: getal(d.inkomenMedebewoners),
    uitkering: ja('uitkering'),
    langdurigLaag: ja('langdurigLaag'),
    gebruiktOpvang: ja('gebruiktOpvang'),
    brutoMaand: getal(d.brutoMaand),
    dertiendeMaand: ja('dertiendeMaand'),
    overig: getal(d.overig),
    aftrek: getal(d.aftrek),
    winstTotNu: getal(d.winstTotNu),
    maand: getal(d.maand),
    verwachteJaarwinst: getal(d.verwachteJaarwinst),
    urencriterium: ja('urencriterium'),
    ander: getal(d.ander),
    partnerInkomen: getal(d.partnerInkomen),
    opgegevenInkomen: getal(d.opgegevenInkomen),
    kinderen,
    opvang,
  };
}

const TIPS = T.tips;
const NAMEN = T.namen;
const ICOON = { zorgtoeslag: 'zorg', huurtoeslag: 'huis', kindgebondenBudget: 'familie', kinderopvangtoeslag: 'klok', kinderbijslag: 'geld' };

// Na de uitkomst: de volgende stap is je vaste lasten omlaag (stap 3).
// Per rekenhulp in volgorde van belang; we tonen er hooguit twee.
const PARTNER_BIJ = {
  zorgtoeslag: ['zorgverzekering', 'energie', 'mobiel', 'internet'],
  huurtoeslag: ['energie', 'internet'],
  kindgebondenBudget: ['energie', 'internet', 'belastinghulp'],
  kinderopvangtoeslag: ['kinderopvang', 'energie', 'internet'],
  kinderbijslag: ['energie', 'internet', 'belastinghulp'],
  alles: ['energie', 'zorgverzekering', 'internet'],
  toetsingsinkomen: ['belastinghulp', 'energie'],
  zzp: ['boekhouden', 'belastinghulp'],
};
// Kop die aansluit op wat je net hebt uitgerekend
const PARTNER_KOP = {
  energie: 'Toeslag geregeld? Haal nu ook je energierekening omlaag',
  internet: 'Betaal je niet te veel voor internet en tv?',
  mobiel: 'Toestel afbetaald? Dan kan je telefoonrekening omlaag',
  zorgverzekering: 'Zorgtoeslag geregeld? Check ook je zorgpremie',
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

function partnerBlokken(calc) {
  return (PARTNER_BIJ[calc] || [])
    .filter((k) => PARTNERS[k] && PARTNERS[k].url)
    .slice(0, 2)
    .map((k) => partnerKaart(PARTNERS[k], { sleutel: k, plek: `uitkomst-${calc}`, kop: PARTNER_KOP[k] }))
    .join('');
}

function deelBlok() {
  const url = location.origin + location.pathname;
  const tekst = T.deelTekst(url);
  return `<div class="delen"><p>${T.deelKop}</p>
<a class="knop-licht" href="https://wa.me/?text=${encodeURIComponent(tekst)}" target="_blank" rel="noopener">${T.deelWhatsapp}</a>
<button type="button" class="knop-licht" data-kopieer="${esc(url)}">${T.kopieer}</button>
<button type="button" class="knop-licht" data-spiek>${T.spiekbriefje}</button></div>`;
}

// Je overzicht uit de Radar, als je dat al hebt. Los geladen: de Engelse pagina's hebben dit niet nodig.
let mijn = null;
const mijnKlaar = paginaTaal() === 'nl' ? import('./overzicht.js').then((m) => { mijn = m.overzicht(); }).catch(() => {}) : Promise.resolve();

// Na één toeslag of de hele check: verder zoeken in de ToeslagenRadar, met de
// antwoorden van zojuist. Die gaan via sessionStorage mee (alleen dit apparaat,
// alleen na een klik) en worden gewist zodra de Radar ze heeft gelezen.
const NAAR_RADAR = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag', 'kinderbijslag', 'alles'];
function radarBlok(calc) {
  if (TAAL !== 'nl' || !NAAR_RADAR.includes(calc)) return '';
  if (mijn) return `<section class="naar-radar" aria-labelledby="nr-kop"><h3 id="nr-kop">Zet dit in je overzicht</h3>
<p>We vullen aan wat je hier invulde. Je andere antwoorden blijven staan.</p>
<p><a class="knop" href="/toeslagenradar/" data-naar-radar>Zet in mijn overzicht</a></p></section>`;
  return `<section class="naar-radar" aria-labelledby="nr-kop"><h3 id="nr-kop">Er kan nog meer bij je passen</h3>
<p>De ToeslagenRadar gaat verder met wat je net invulde. Hij zoekt ook je andere toeslagen, hulp bij je energierekening en geld van je gemeente.</p>
<p><a class="knop" href="/toeslagenradar/" data-naar-radar>Zoek verder in de Radar</a></p></section>`;
}
// Bij een uitkomst komt vaak de volgende vraag; Helder begint daar meteen mee
function helderBlok() {
  return `<div class="helder-verder"><img src="/img/helder.svg" alt="" width="44" height="44"><div><p><strong>Nog een vraag bij deze uitkomst?</strong> Helder rekent met je mee.</p>
<p class="knoppen"><a class="knop-licht" href="/vraag/" data-helder="verandert">Er verandert iets</a><a class="knop-licht" href="/vraag/" data-helder="betalen">Ik kan iets niet betalen</a><a class="knop-licht" href="/vraag/" data-helder>Iets anders</a></p></div></div>`;
}

// Spiekbriefje: de uitkomst op één A4 (printen of als pdf bewaren), zonder
// account en zonder dat er iets naar een server gaat.
function spiekbriefje(knop) {
  const uit = knop.closest('[data-result]');
  if (!uit) return;
  const kopie = uit.cloneNode(true);
  kopie.querySelectorAll('.delen, .partner, .speler, button, [data-ics], video, audio').forEach((e) => e.remove());
  const datum = new Date().toLocaleDateString(teksten(TAAL).locale || 'nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const titel = document.querySelector('h1')?.textContent || 'ToeslagBuddy';
  const css = document.querySelector('link[rel=stylesheet][href*="/css/site.css"]')?.href || '/css/site.css';
  const w = window.open('', '_blank');
  if (!w) return window.print();
  w.document.write(`<!doctype html><html lang="${document.documentElement.lang}"><head><meta charset="utf-8"><title>${esc(titel)} – ${esc(datum)}</title><link rel="stylesheet" href="${esc(css)}"></head>
<body class="spiekbriefje"><main class="wrap" style="max-width:720px;padding:32px 24px">
<p style="font-weight:800;font-size:1.2rem">€ ToeslagBuddy</p>
<h1 style="font-size:1.8rem;margin:8px 0 4px">${esc(titel)}</h1>
<p class="subtiel">${esc(T.spiekDatum(datum, REKENJAAR))}</p>
${kopie.innerHTML}
<p class="subtiel" style="margin-top:24px">${esc(T.spiekVoet)}</p>
</main></body></html>`);
  w.document.close();
  w.addEventListener('load', () => w.print());
}

// Het huurtoeslagformulier vraagt niet naar een toeslagpartner. ‘Onbekend’ is iets anders dan ‘nee’:
// de rekenmotor zegt er dan bij wanneer het antwoord anders is.
const huurInvoer = (d) => ({ ...d, partner: undefined });
// Bedragen van het gekozen jaar nog niet gepubliceerd? Dan zeggen we dat.
const bedragenNoot = (r, naam = '') => (r && r.bedragenVan && r.jaar && r.jaar !== r.bedragenVan ? `<p class="subtiel">${T.bedragenVan(r.jaar, r.bedragenVan, naam)}</p>` : '');
function kaart(naam, r, extra = '') {
  if (!r) return '';
  if (!r.recht) {
    return `<div class="resultaat geen"><h3>${naam}</h3><p class="bedrag">${T.nul}</p><p>${esc(r.reden || '')}</p>${extra}</div>`;
  }
  return `<div class="resultaat"><h3>${naam}</h3>
<p class="bedrag"><span data-telop="${r.perMaand}" data-dec="${Number.isInteger(r.perMaand) ? 0 : 2}">${euro(r.perMaand, Number.isInteger(r.perMaand) ? 0 : 2)}</span> <small>${T.perMaand}</small></p>
<p class="subtiel">${T.perJaarIndicatie(euro(r.perMaand * 12), r.jaar || REKENJAAR)}</p>${bedragenNoot(r)}${(r.letOp || []).map((z) => `<p class="let-op">${esc(z)}</p>`).join('')}${extra}</div>`;
}

// Bedragen laten oplopen (niet bij 'minder beweging')
function telOp(root) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  root.querySelectorAll('[data-telop]').forEach((el) => {
    const doel = Number(el.dataset.telop);
    const dec = Number(el.dataset.dec) || 0;
    const start = performance.now();
    const stap = (t) => {
      const f = Math.min(1, (t - start) / 900);
      const e = 1 - Math.pow(1 - f, 3);
      el.textContent = euro(doel * e, dec);
      if (f < 1) requestAnimationFrame(stap);
      else el.textContent = euro(doel, dec);
    };
    requestAnimationFrame(stap);
  });
}

// Ruwe uitkomst per rekenhulp, voor de persoonlijke uitleg
const RUW = {
  zorgtoeslag: (d) => zorgtoeslag(d),
  huurtoeslag: (d) => huurtoeslag(huurInvoer(d)),
  kindgebondenBudget: (d) => kindgebondenBudget(d),
  kinderopvangtoeslag: (d) => kinderopvangtoeslag({ inkomen: d.inkomen, kinderen: d.opvang, taal: TAAL, jaar: d.jaar }),
  kinderbijslag: (d) => kinderbijslag(d),
  alles: (d) => allesCheck({ ...d, opvang: d.gebruiktOpvang ? d.opvang : [] }),
  zzp: (d) => zzpCheck(d),
  toetsingsinkomen: () => ({}),
};

// De knop gaat naar de officiële pagina van precies deze toeslag
const aanvragen = T.aanvragen;
const aanvragenBij = (calc) => (TAAL === 'nl' && AANVRAAG[calc] ? aanvragen.replace('https://www.toeslagen.nl', AANVRAAG[calc][1]).replace('Vraag aan in Mijn toeslagen', AANVRAAG[calc][0]) : aanvragen);

// Voorschotcheck: wat je nu krijgt tegenover wat je volgens de berekening krijgt.
// Te hoog voorschot = later terugbetalen; te laag = geld laten liggen.
const MET_VOORSCHOT = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag'];
export function vergelijkVoorschot(nu, verwacht) {
  const verschil = Math.round((verwacht - nu) * 100) / 100;
  const marge = Math.max(5, verwacht * 0.05);
  return { verschil, status: Math.abs(verschil) <= marge ? 'klopt' : verschil < 0 ? 'te-hoog' : 'te-laag' };
}
// De jaarstrook: 12 maanden, met wat al voorbij is en wat nog komt
const LOCALE = TAAL === 'en' ? 'en-GB' : 'nl-NL';
const maandNaam = (m, vorm) => new Intl.DateTimeFormat(LOCALE, { month: vorm }).format(new Date(REKENJAAR, m, 15));
function strookHtml(js, klasse = '') {
  return `<ol class="jaarstrook ${klasse}" aria-hidden="true">${js.maanden
    .map((x, i) => `<li class="js-${x.status}" style="--i:${i}" title="${maandNaam(x.m, 'long')}"><span class="js-balk"></span><span class="js-maand">${maandNaam(x.m, 'narrow')}</span>${x.status === 'nu' ? `<span class="js-nu-label">${T.strookNu}</span>` : ''}</li>`)
    .join('')}</ol>`;
}
function datumTekst(iso) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString(LOCALE, { day: 'numeric', month: 'long', year: 'numeric' });
}
// Eén strook voor één of meer toeslagen: een maand telt als "nog te krijgen"
// zodra één van de toeslagen die maand nog met terugwerkende kracht kan.
function strookVoor(delen) {
  const per = delen.map(([soort, perMaand]) => jaarstrook({ soort, perMaand, jaar: REKENJAAR }));
  const rang = { terug: 3, nu: 4, komend: 2, verloren: 1 };
  const maanden = per[0].maanden.map((_, m) => ({ m, status: per.map((x) => x.maanden[m].status).sort((a, b) => rang[b] - rang[a])[0] }));
  return {
    maanden,
    terugMaanden: maanden.filter((x) => x.status === 'terug').length,
    terugBedrag: per.reduce((t, x) => t + x.terugBedrag, 0),
    verlorenMaanden: maanden.filter((x) => x.status === 'verloren').length,
    deadline: per.map((x) => x.deadline).find(Boolean) || null,
    alleenKot: per.every((x) => !x.deadline),
    metKot: delen.some(([s]) => s === 'kinderopvangtoeslag'),
  };
}
function strookBlokHtml(delen, meer = false) {
  if (!delen.length) return '';
  const js = strookVoor(delen);
  const kop = js.terugMaanden ? (meer ? T.strookTerugMeer : T.strookTerug)(js.terugMaanden, euro(js.terugBedrag, 0)) : T.strookOpTijd;
  const legenda = [['terug', T.strookLegTerug], ['verloren', T.strookLegVerloren], ['nu', T.strookLegNu], ['komend', T.strookLegKomend]]
    .filter(([s]) => js.maanden.some((x) => x.status === s))
    .map(([s, t]) => `<li><i class="js-${s}"></i>${t}</li>`)
    .join('');
  const voet = [js.deadline ? T.strookDeadline(REKENJAAR, datumTekst(js.deadline)) : '', js.metKot ? T.strookKot : ''].filter(Boolean).join(' ');
  return `<section class="strook-blok" aria-labelledby="strook-kop"><h3 id="strook-kop">${T.strookKop(REKENJAAR)}</h3>
<p class="strook-tekst">${kop}</p>
${strookHtml(js)}
<ul class="strook-legenda">${legenda}</ul>
${voet ? `<p class="strook-voet">${voet}</p>` : ''}</section>`;
}
function jaarstrookBlok(calc, d) {
  if (calc === 'alles') {
    const r = RUW.alles(d);
    return strookBlokHtml(MET_VOORSCHOT.filter((k) => r[k] && r[k].recht).map((k) => [k, r[k].perMaand]), true);
  }
  if (!MET_VOORSCHOT.includes(calc) || d.voorschot > 0) return '';
  const r = RUW[calc](d);
  return r && r.recht ? strookBlokHtml([[calc, r.perMaand]]) : '';
}

// Meer overhouden: geld erbij (deze uitkomst) én kosten omlaag (Besparen)
function perMaandVan(calc, d) {
  try {
    const r = RUW[calc] ? RUW[calc](d) : null;
    if (!r) return 0;
    if (calc === 'alles') return r.totaalPerMaand || 0;
    return r.recht ? r.perMaand || 0 : 0;
  } catch {
    return 0;
  }
}
function meerOverhouden(calc, d, perMaand) {
  if (![...MET_VOORSCHOT, 'alles', 'kinderbijslag'].includes(calc)) return '';
  const kinderen = (d.kinderen || []).length > 0 || ['kindgebondenBudget', 'kinderopvangtoeslag', 'kinderbijslag'].includes(calc);
  const erbij = perMaand > 0 ? T.moErbij(euro(perMaand, 0)) : T.moErbijGeen;
  return `<section class="meer-overhouden" aria-labelledby="mo-kop"><h3 id="mo-kop">${T.moKop}</h3>
<div class="mo-raster">
<div class="mo-tegel mo-erbij"><span class="mo-label">${T.moLabelErbij}</span><p>${erbij}</p>${perMaand > 0 ? (TAAL === 'nl' ? `<a class="mo-actie" href="/toeslagen-aanvragen/">${T.moAanvragen} →</a>` : '') : `<a href="/#check">${T.moCheck} →</a>`}</div>
${TAAL === 'nl' ? `<a class="mo-tegel mo-brief" href="/brief-uitleggen/"><span class="mo-label">${T.moLabelBrief}</span><p>${T.moBrief}</p><span class="mo-actie">${T.moBriefKnop} →</span></a>` : ''}
<a class="mo-tegel mo-omlaag" href="/zorgverzekering-overstappen/"><span class="mo-label">${T.moLabelOmlaag}</span><p>${T.moZorg}</p><span class="mo-actie">${T.moZorgKnop} →</span></a>
<a class="mo-tegel mo-buddy" href="/mijn-buddy/"><span class="mo-label">${T.moLabelSlim}</span><p>${kinderen ? T.moDealsKind : T.moDeals}</p><span class="mo-actie">${T.moDealsKnop} →</span></a>
</div></section>`;
}

function voorschotBlok(calc, d) {
  if (!MET_VOORSCHOT.includes(calc) || !(d.voorschot > 0)) return '';
  const r = RUW[calc](d);
  const verwacht = r && r.recht ? r.perMaand : 0;
  const { verschil, status } = vergelijkVoorschot(d.voorschot, verwacht);
  const max = Math.max(d.voorschot, verwacht, 1);
  const balk = (label, bedrag, klasse) => `<div class="vc-rij"><span class="vc-label">${label}</span><span class="vc-balk"><i class="${klasse}" style="width:${Math.max(2, Math.round((bedrag / max) * 100))}%"></i></span><span class="vc-bedrag">${euro(bedrag, Number.isInteger(bedrag) ? 0 : 2)}</span></div>`;
  const mnd = euro(Math.abs(verschil), 0);
  const jaar = euro(Math.abs(verschil) * 12, 0);
  const tekst = status === 'klopt' ? T.voorschotKlopt : status === 'te-hoog' ? T.voorschotTeHoog(mnd, jaar) : T.voorschotTeLaag(mnd, jaar);
  const actie = status === 'te-hoog' ? T.voorschotTeHoogActie : status === 'te-laag' ? T.voorschotTeLaagActie : '';
  const js = jaarstrook({ soort: calc, perMaand: verwacht, jaar: REKENJAAR, voorschot: d.voorschot });
  const voorbij = js.maanden.filter((x) => x.status === 'voorbij').length;
  const strook = status === 'klopt' ? '' : `${strookHtml(js, status)}${voorbij === 0 ? '' : `<p class="strook-tekst">${(status === 'te-hoog' ? T.strookTeHoog : T.strookTeLaag)(voorbij, euro(Math.abs(verschil) * voorbij, 0), js.resterend, euro(Math.abs(verschil) * js.resterend, 0))}</p>`}`;
  return `<section class="voorschot-check ${status}" aria-labelledby="vc-kop"><h3 id="vc-kop">${T.voorschotKop}</h3>
${balk(T.voorschotNu, d.voorschot, 'nu')}${balk(T.voorschotVerwacht, verwacht, 'verwacht')}
<p class="vc-uitkomst">${tekst}</p>${strook}${actie ? `<p class="vc-actie">${actie} <a href="https://www.toeslagen.nl" rel="noopener" target="_blank">${T.voorschotLink}</a></p>` : ''}</section>`;
}

const reken = {
  zorgtoeslag(d) {
    const r = zorgtoeslag(d);
    return kaart(NAMEN.zorgtoeslag[0], r, r.recht ? aanvragenBij('zorgtoeslag') : '');
  },
  huurtoeslag(d) {
    const r = huurtoeslag(huurInvoer(d));
    let extra = '';
    if (r.recht) {
      extra = `<ul class="uitleg"><li>${T.rekenhuur}: ${euro(r.rekenhuur, 2)}${r.huurBovenGrens ? T.bovenGrens : ''}</li>
<li>${T.basishuur}: ${euro(r.basishuur, 2)}</li>
<li>${T.maxHuur}: ${euro(r.maximaalPerMaand, 2)}</li>
<li>${T.minderInkomen}: ${euro(r.verminderingPerMaand, 2)}</li></ul>${aanvragenBij('huurtoeslag')}`;
    }
    return kaart(NAMEN.huurtoeslag[0], r, extra);
  },
  kindgebondenBudget(d) {
    const r = kindgebondenBudget(d);
    const extra = r.recht
      ? `<p class="subtiel">${T.kgbUitleg(euro(r.maximum), euro(r.vermindering))}</p>${TAAL === 'nl' ? aanvragenBij('kindgebondenBudget') : ''}`
      : '';
    return kaart(NAMEN.kindgebondenBudget[0], r, extra);
  },
  kinderopvangtoeslag(d) {
    const r = kinderopvangtoeslag({ inkomen: d.inkomen, kinderen: d.opvang, taal: TAAL, jaar: d.jaar });
    let extra = '';
    if (r.recht) {
      extra = `<ul class="uitleg">${r.perKind
        .map(
          (k, i) =>
            `<li>${T.kotRegel(i + 1, T.soortNaam[k.soort], Math.round(k.percentage * 1000) / 10, euro(k.vergoedbaar, 2), k.uren, euro(k.toeslagPerMaand, 2))}${k.uurprijs > k.vergoedbaar ? T.kotBoven(euro(kotVan(r.jaar).maxUurprijs[k.soort], 2)) : ''}</li>`,
        )
        .join('')}</ul><p>${T.kotEigen(euro(r.eigenBijdragePerMaand, 2))}</p>${aanvragenBij('kinderopvangtoeslag')}`;
    }
    return kaart(NAMEN.kinderopvangtoeslag[0], r, extra);
  },
  kinderbijslag(d) {
    const r = kinderbijslag(d);
    const extra = r.recht
      ? `<p>${T.kbUitleg(euro(r.perKwartaal, 2))}</p>`
      : '';
    return kaart(NAMEN.kinderbijslag[0], r, extra);
  },
  alles(d) {
    const r = allesCheck({ ...d, opvang: d.gebruiktOpvang ? d.opvang : [] });
    const hoogste = Math.max(...Object.keys(NAMEN).map((k) => (r[k]?.recht ? r[k].perJaar : 0)), 1);
    const rijen = Object.entries(NAMEN)
      .filter(([k]) => r[k])
      .map(([k, [naam, url]]) => {
        const x = r[k];
        const bedrag = x.recht ? `${euro(x.perMaand, Number.isInteger(x.perMaand) ? 0 : 2)} ${T.pm}` : '—';
        const reden = x.recht ? '' : `<small>${esc(x.reden || '')}</small>`;
        const balk = x.recht ? `<b class="rij-balk" style="--w:${Math.max(6, Math.round((x.perJaar / hoogste) * 100))}%" aria-hidden="true"></b>` : '';
        return `<tr class="${x.recht ? 'ja' : 'nee'} balk-${k}"><th scope="row"><svg class="ico" aria-hidden="true" focusable="false"><use href="/img/iconen.svg#${ICOON[k]}"/></svg><span><a href="${url}">${naam}</a>${reden}${balk}</span></th><td>${bedrag}</td></tr>`;
      })
      .join('');
    const tips = r.tips
      .map((t) => TIPS[t])
      .filter(Boolean)
      .map(([titel, tekst, url]) => `<li><a href="${url}"${T.tipsTaal ? ` hreflang="${T.tipsTaal}"` : ''}><strong>${titel}</strong></a>${T.tipsNoot} – ${tekst}</li>`)
      .join('');
    return `<div class="resultaat totaal">
<h3>${T.jouwToeslagen(r.jaar || REKENJAAR)}</h3>
<p class="bedrag"><span data-telop="${r.totaalPerMaand}" data-dec="0">${euro(r.totaalPerMaand)}</span> <small>${T.perMaand}</small></p>
<p class="subtiel">${T.ongeveerJaar(euro(r.totaalPerJaar))}</p>
<table class="overzicht"><tbody>${rijen}</tbody></table>
${['kindgebondenBudget', 'kinderbijslag'].filter((k) => r[k] && r[k].recht).map((k) => bedragenNoot(r[k], NAMEN[k][0].toLowerCase())).join('')}
${r.totaalPerJaar > 0 ? aanvragen : ''}
</div>
${tips ? `<div class="resultaat tips"><h3>${T.ookKrijgen}</h3><ul>${tips}</ul></div>` : ''}`;
  },
  // De toeslagbewaker is (nog) alleen Nederlands; deze teksten staan daarom niet in src/i18n
  zzp(d) {
    const r = zzpCheck(d);
    // Het dashboard (zzp-dashboard.js) luistert mee om deze maand te kunnen bewaren
    setTimeout(() => document.dispatchEvent(new CustomEvent('tb:zzp-resultaat', { detail: { invoer: d, uitkomst: r } })), 0);
    const NAAM = { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget' };
    const kop = {
      terugbetalen: ['Let op: je gaat waarschijnlijk terugbetalen', `Ongeveer ${euro(-r.verschilJaar)} over dit jaar, als je niets aanpast.`, 'geen'],
      bijkrijgen: ['Je krijgt waarschijnlijk te weinig', `Ongeveer ${euro(r.verschilJaar)} extra over dit jaar als je je inkomen verlaagt.`, ''],
      goed: ['Je voorschot klopt ongeveer', 'Het verschil is kleiner dan € 50 per jaar. Check het volgende maand opnieuw.', ''],
    }[r.status];
    const rijen = r.regelingen
      .map((x) => `<tr><th scope="row">${NAAM[x.regeling]}</th><td>${euro(x.voorschotJaar)}</td><td>${euro(x.verwachtJaar)}</td><td>${x.verschilJaar > 0 ? '+' : ''}${euro(x.verschilJaar)}</td></tr>`)
      .join('');
    return `<div class="resultaat ${kop[2]}"><h3>${kop[0]}</h3><p>${kop[1]}</p>
<ul class="uitleg"><li>Verwachte jaarwinst: ${euro(r.jaarwinst)}</li>
<li>Na ondernemersaftrek en mkb-winstvrijstelling: ${euro(r.belastbareWinst)}</li>
<li>Verwacht toetsingsinkomen${d.partner ? ' (met partner)' : ''}: <strong>${euro(r.verwachtInkomen)}</strong> – opgegeven: ${euro(d.opgegevenInkomen)}</li></ul>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Overzicht per toeslag"><table class="overzicht"><thead><tr><td></td><th>Voorschot/jaar</th><th>Verwacht recht</th><th>Verschil</th></tr></thead><tbody>${rijen}</tbody></table></div>
${r.status === 'goed' ? '' : `<p><strong>Advies:</strong> geef in <a href="https://www.toeslagen.nl" target="_blank" rel="noopener">Mijn toeslagen</a> een inkomen van <strong>${euro(r.adviesInkomen)}</strong> op (je schatting plus 5% marge).</p>`}
<p><button type="button" class="knop-licht" data-ics>Zet een maandelijkse herinnering in mijn agenda</button></p>
<p class="subtiel">Automatisch vanuit je boekhouding? <a href="/zzp-toeslagen/#wachtlijst">Zet je op de wachtlijst</a>.</p></div>`;
  },
  toetsingsinkomen(d) {
    const jaarloon = d.brutoMaand * 12 * 1.08 + (d.dertiendeMaand ? d.brutoMaand : 0);
    const totaal = Math.max(0, jaarloon + d.overig - d.aftrek);
    return `<div class="resultaat"><h3>${T.toetsKop}</h3>
<p class="bedrag">${euro(totaal)} <small>${T.perJaar}</small></p>
<p class="subtiel">${T.toetsUitleg(d)}</p>
<p><a class="knop" href="${teksten(TAAL).home}#check" data-inkomen="${Math.round(totaal)}">${T.toetsKnop}</a></p></div>`;
  },
};

// ── Invoercontrole (R7) ──────────────────────────────────────────────
// Velden die meedoen: getallen die zichtbaar zijn (een verborgen stap telt wel,
// een blok dat bij 'nee' verborgen is niet).
let foutTeller = 0;
function controleerVelden(root) {
  const velden = [...root.querySelectorAll('input[name]:not([type=radio]):not([type=checkbox])')].filter(
    (el) => !el.closest('[data-toon-bij][hidden], [data-toon-bij-kinderen][hidden]'),
  );
  return valideer(velden.map((el) => [el.name, el.value]), TAAL).map((f) => ({ ...f, el: velden[f.index] }));
}

function wisFouten(root) {
  root.querySelectorAll('.veld-fout').forEach((p) => p.remove());
  root.querySelectorAll('[aria-invalid="true"]').forEach((el) => {
    el.removeAttribute('aria-invalid');
    const rest = (el.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && !x.endsWith('-fout'));
    if (rest.length) el.setAttribute('aria-describedby', rest.join(' '));
    else el.removeAttribute('aria-describedby');
  });
}

function toonFouten(fouten) {
  for (const { el, melding } of fouten) {
    if (!el.id) el.id = `veld-${++foutTeller}`;
    const p = document.createElement('p');
    p.className = 'veld-fout';
    p.id = `${el.id}-fout`;
    p.textContent = melding;
    (el.closest('.opvang-rij') || el.closest('.veld') || el.parentElement).append(p);
    el.setAttribute('aria-invalid', 'true');
    el.setAttribute('aria-describedby', [el.getAttribute('aria-describedby'), p.id].filter(Boolean).join(' '));
  }
}

// Geeft false als de invoer niet klopt (dan staat er een melding in plaats van een uitkomst)
function render(form, { focus = false } = {}) {
  const calc = form.dataset.calc;
  const uit = form.nextElementSibling;
  wisFouten(form);
  const fouten = controleerVelden(form);
  if (fouten.length) {
    toonFouten(fouten);
    uit.innerHTML = `<div class="melding invoerfout"><p>${T.controleer}</p><ul>${fouten.map((f) => `<li>${esc(f.melding)}</li>`).join('')}</ul></div>`;
    if (focus) {
      const stap = fouten[0].el.closest('.stap');
      if (stap && stap.hidden && form.tbToonStap) form.tbToonStap(stap);
      fouten[0].el.focus();
    }
    return false;
  }
  const d = lees(form);
  REKENJAAR = d.jaar || JAAR;
  const inkomenVeld = form.querySelector('[name=inkomen]');
  if (inkomenVeld && !inkomenVeld.value.trim()) {
    uit.innerHTML = `<p class="melding">${T.vulInkomen}</p>`;
    return false;
  }
  uit.innerHTML = reken[calc](d) + voorschotBlok(calc, d) + meerOverhouden(calc, d, perMaandVan(calc, d)) + radarBlok(calc) + jaarstrookBlok(calc, d) + (TAAL === 'nl' ? helderBlok() : '') + partnerBlokken(calc) + (calc === 'toetsingsinkomen' ? '' : deelBlok());
  // Persoonlijke uitleg door een persona, direct onder de eerste uitkomst
  // Pas geladen als de knop er staat: de Engelse pagina's hebben dit niet nodig
  const naarRadar = uit.querySelector('[data-naar-radar]');
  if (naarRadar) {
    const route = import('./radar-route.js');
    route.catch(() => {});
    naarRadar.addEventListener('click', async (e) => {
      e.preventDefault();
      try { sessionStorage.setItem('tb-radar-mee', JSON.stringify((await route).uitRekenhulp(calc, d))); } catch { /* opslag uit: dan begint de Radar leeg */ }
      location.href = naarRadar.href;
    });
  }
  const eerste = uit.querySelector('.resultaat');
  if (eerste && RUW[calc]) {
    const blok = document.createElement('div');
    blok.className = 'uitleg-blok';
    blok.dataset.uitleg = '';
    eerste.after(blok);
    uitlegBijResultaat(blok, calc, d, RUW[calc](d), TAAL);
  }
  const beoordeel = TAAL === 'nl' && beoordeelBlok(calc);
  if (beoordeel) uit.append(beoordeel);
  telOp(uit);
  track('Berekening', { calc });
  return true;
}

function kidsWidget(root) {
  const aantal = root.querySelector('[name=aantalKinderen]');
  const lijst = root.querySelector('[data-kids-lijst]');
  const opties = Array.from({ length: 18 }, (_, i) => `<option value="${i}">${i === 0 ? T.jongerDan1 : T.jaarOud(i)}</option>`).join('');
  const bijwerken = () => {
    const n = Math.max(0, Math.min(12, Number(aantal.value) || 0));
    while (lijst.children.length < n) {
      const k = lijst.children.length + 1;
      const div = document.createElement('div');
      div.className = 'kind';
      div.innerHTML = `<label>${T.leeftijdKind(k)}<select name="kind${k}">${opties}</select></label>`;
      lijst.appendChild(div);
    }
    while (lijst.children.length > n) lijst.lastElementChild.remove();
    const form = root.closest('form');
    const blok = form.querySelector('[data-toon-bij-kinderen]');
    if (blok) blok.hidden = n === 0;
  };
  aantal.addEventListener('input', bijwerken);
  bijwerken();
}

function opvangWidget(root) {
  const lijst = root.querySelector('[data-opvang-lijst]');
  const max = kotVan(2027).maxUurprijs;
  const rij = () => {
    const div = document.createElement('div');
    div.className = 'opvang-rij';
    div.dataset.opvangRij = '';
    const o = T.opvangOpties;
    div.innerHTML = `<label>${T.soortOpvang}<select name="soort">
<option value="dagopvang">${o.dagopvang} (${T.maxPrijs(euro(max.dagopvang, 2))})</option>
<option value="bso">${o.bso} (${T.maxPrijs(euro(max.bso, 2))})</option>
<option value="gastouder">${o.gastouder} (${T.maxPrijs(euro(max.gastouder, 2))})</option></select></label>
<label>${T.urenPerMaand}<input name="uren" inputmode="numeric" placeholder="80"></label>
<label>${T.uurprijs}<input name="uurprijs" inputmode="decimal" placeholder="${T.phUurprijs}"></label>
<button type="button" class="weg" aria-label="${T.verwijderKind}">×</button>`;
    div.querySelector('.weg').addEventListener('click', () => div.remove());
    lijst.appendChild(div);
  };
  root.querySelector('[data-opvang-erbij]').addEventListener('click', rij);
  rij();
}

function toonBij(form) {
  form.querySelectorAll('[data-toon-bij]').forEach((blok) => {
    const naam = blok.dataset.toonBij;
    const update = () => {
      const gekozen = form.querySelector(`[name=${naam}]:checked`);
      blok.hidden = !gekozen || gekozen.value !== 'ja';
    };
    form.querySelectorAll(`[name=${naam}]`).forEach((el) => el.addEventListener('change', update));
    update();
  });
}

function track(naam, props) {
  try {
    if (window.plausible) window.plausible(naam, { props });
    if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: `event-${props.calc}`, title: naam, event: true });
  } catch (e) {
    /* statistieken mogen nooit de rekenhulp breken */
  }
}

// Stappenplan: toon één stap tegelijk (eenvoudiger voor wie moeite heeft met lange formulieren)
function stappenplan(form) {
  const stappen = [...form.querySelectorAll('.stap')];
  if (stappen.length < 2) return;
  const verzend = form.querySelector('button[type=submit]');
  const voortgang = document.createElement('div');
  voortgang.className = 'voortgang';
  voortgang.innerHTML = '<p class="voortgang-tekst" aria-live="polite"></p><div class="balk" aria-hidden="true"><i></i></div>';
  form.prepend(voortgang);
  const knoppen = document.createElement('div');
  knoppen.className = 'stap-knoppen';
  knoppen.innerHTML = `<button type="button" class="knop-licht" data-vorige>${T.vorige}</button><button type="button" class="knop" data-volgende>${T.volgende}</button>`;
  verzend.before(knoppen);
  knoppen.appendChild(verzend);
  let huidig = 0;
  const toon = (i, focus) => {
    huidig = i;
    stappen.forEach((st, k) => (st.hidden = k !== i));
    const laatste = i === stappen.length - 1;
    knoppen.querySelector('[data-vorige]').hidden = i === 0;
    knoppen.querySelector('[data-volgende]').hidden = laatste;
    verzend.hidden = !laatste;
    voortgang.querySelector('.voortgang-tekst').textContent = T.stapVan(i + 1, stappen.length);
    voortgang.querySelector('i').style.width = `${((i + 1) / stappen.length) * 100}%`;
    if (focus) {
      const kop = stappen[i].querySelector('h2, h3');
      kop.tabIndex = -1;
      kop.focus();
    }
  };
  knoppen.querySelector('[data-vorige]').addEventListener('click', () => toon(Math.max(0, huidig - 1), true));
  knoppen.querySelector('[data-volgende]').addEventListener('click', () => {
    const leeg = [...stappen[huidig].querySelectorAll('input[required]')].find((el) => !el.value.trim());
    const oud = stappen[huidig].querySelector('.melding');
    if (oud) oud.remove();
    if (leeg) {
      const m = document.createElement('p');
      m.className = 'melding';
      m.textContent = T.vulVeld;
      leeg.closest('.veld').after(m);
      leeg.focus();
      return;
    }
    wisFouten(stappen[huidig]);
    const fouten = controleerVelden(stappen[huidig]);
    if (fouten.length) {
      toonFouten(fouten);
      fouten[0].el.focus();
      return;
    }
    toon(Math.min(stappen.length - 1, huidig + 1), true);
  });
  // Voor de invoercontrole: spring naar de stap met de eerste fout
  form.tbToonStap = (stap) => toon(stappen.indexOf(stap), false);
  toon(0, false);
}

document.querySelectorAll('form[data-calc]').forEach((form) => {
  form.querySelectorAll('[data-kids]').forEach(kidsWidget);
  stappenplan(form);
  // Zzp: standaard de laatste volledig verstreken maand selecteren
  const maandKeuze = form.querySelector('select[name=maand]');
  if (maandKeuze) maandKeuze.value = String(Math.max(1, new Date().getMonth()));
  form.querySelectorAll('[data-opvang]').forEach(opvangWidget);
  toonBij(form);
  // Inkomen meenemen vanuit de toetsingsinkomen-hulp
  // Dat gaat via dit tabblad, niet via het adres: je inkomen hoort niet in je browsergeschiedenis
  let vooraf = null;
  try { vooraf = sessionStorage.getItem('tb-inkomen'); } catch { /* opslag uit */ }
  const zoek = new URLSearchParams(location.search);
  if (zoek.has('inkomen')) { // een oude link
    vooraf = vooraf || zoek.get('inkomen').replace(/[^\d.,]/g, '');
    zoek.delete('inkomen');
    history.replaceState(history.state, '', `${location.pathname}${zoek.toString() ? `?${zoek}` : ''}${location.hash}`);
  }
  try { sessionStorage.removeItem('tb-inkomen'); } catch { /* opslag uit */ }
  const inkomenVeld = form.querySelector('[name=inkomen]');
  if (vooraf && inkomenVeld) inkomenVeld.value = vooraf;

  // Antwoorden onthouden tot het tabblad dicht gaat (sessionStorage, alleen
  // op dit apparaat): per ongeluk herladen kost dan geen werk.
  const sleutel = `tb-invoer-${form.dataset.calc}`;
  const bewaar = () => {
    try {
      sessionStorage.setItem(sleutel, JSON.stringify([...new FormData(form)].filter(([, v]) => typeof v === 'string')));
    } catch {
      /* opslag uit: dan onthouden we niets */
    }
  };
  if (!vooraf) {
    let opgeslagen = null;
    try {
      opgeslagen = JSON.parse(sessionStorage.getItem(sleutel) || 'null');
    } catch {
      opgeslagen = null;
    }
    // Twee rondes: velden die pas verschijnen na een keuze (bijv. leeftijd per kind)
    const vulIn = (opgeslagen) => {
      for (let ronde = 0; ronde < 2; ronde++) {
        for (const [naam, waarde] of opgeslagen) {
          for (const el of form.querySelectorAll(`[name="${CSS.escape(naam)}"]`)) {
            if (el.type === 'radio' || el.type === 'checkbox') el.checked = el.value === waarde;
            else el.value = waarde;
            el.dispatchEvent(new Event('input', { bubbles: true })); // aantal kinderen luistert naar 'input'
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      }
    };
    if (Array.isArray(opgeslagen)) vulIn(opgeslagen);
    else if (TAAL === 'nl') {
      // Los geopend, maar je vulde eerder al iets in: dan staat dat hier klaar
      mijnKlaar.then(async () => {
        const velden = mijn && (await import('./radar-route.js')).veldenVoor(form.dataset.calc, mijn.antwoorden);
        if (!velden?.length || sessionStorage.getItem(sleutel)) return;
        vulIn(velden);
        form.insertAdjacentHTML('afterbegin', '<p class="ov-klaar" role="status">Alvast ingevuld met je antwoorden uit je overzicht. Aanpassen mag.</p>');
      }).catch(() => {});
    }
  }
  form.addEventListener('input', bewaar);
  form.addEventListener('change', bewaar);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (render(form, { focus: true })) form.nextElementSibling.scrollIntoView({ block: 'start' });
  });
  let t;
  form.addEventListener('input', () => {
    if (!form.nextElementSibling.innerHTML) return; // pas live bijwerken na eerste klik
    clearTimeout(t);
    t = setTimeout(() => render(form), 250);
  });
});

document.addEventListener('click', (e) => {
  const spiek = e.target.closest('[data-spiek]');
  if (spiek) {
    spiekbriefje(spiek);
    track('Spiekbriefje', { calc: spiek.closest('form, section')?.querySelector('form[data-calc]')?.dataset.calc || '' });
  }
  const kopieer = e.target.closest('[data-kopieer]');
  if (kopieer) {
    navigator.clipboard?.writeText(kopieer.dataset.kopieer);
    kopieer.textContent = T.gekopieerd;
  }
  if (e.target.closest('[data-ics]')) {
    const url = location.origin + location.pathname;
    const blob = new Blob([herinneringIcs(url)], { type: 'text/calendar' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'toeslagcheck-zzp.ics' });
    document.body.appendChild(a);
    a.click();
    a.remove();
    track('Herinnering', { calc: 'zzp' });
  }
  const naarCheck = e.target.closest('[data-inkomen]');
  if (naarCheck) {
    e.preventDefault();
    try { sessionStorage.setItem('tb-inkomen', naarCheck.dataset.inkomen); } catch { /* opslag uit: dan vul je het zelf in */ }
    location.href = `${teksten(TAAL).home}#check`;
  }
});
