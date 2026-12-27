// Plaatjes met cijfers (docs/beeldstrategie.md): het antwoord op een zoekvraag in één beeld, en
// een feit dat mensen en pers kunnen delen. De foto's van mensen staan in src/site/fotos.js.
//
// Alles komt uit de rekenmotor en data/*.json: verandert een bedrag, dan verandert de
// afdruk en tekent scripts/beelden.js het plaatje opnieuw. Elk beeld bestaat in twee
// formaten: breed (1200 × 675, pagina en deelplaatje) en staand (1080 × 1350, telefoon,
// Instagram).
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { allesCheck, euro } from '../calc/toeslagen.js';
import { NIEUWSTE_JAAR } from '../calc/params-officieel.js';

const J = NIEUWSTE_JAAR;
const lees = (naam) => JSON.parse(readFileSync(new URL(`../../data/${naam}.json`, import.meta.url), 'utf8'));
const BETAAL = lees('betaaldata');
const MIS = lees('niet-gebruik');
export const MATEN = { breed: [1200, 675], staand: [1080, 1350] };

const HUUR = 700;
const krijgt = (gezin, inkomen) => {
  const r = allesCheck({ jaar: J, vermogen: 0, leeftijd: 35, huurt: true, kaleHuur: HUUR, kinderen: [], opvang: [], partner: false, ...gezin, inkomen });
  const d = [r.zorgtoeslag, r.huurtoeslag, r.kindgebondenBudget].map((t) => (t?.recht && t.perMaand >= 1 ? t.perMaand : 0));
  return { delen: d, samen: d.reduce((a, b) => a + b, 0) };
};
const duizend = (n) => `€ ${n.toLocaleString('nl-NL')}`;
const pct = (x) => `${String(x).replace('.', ',')}%`;
const INKT = '#12283c', ZACHT = '#3f5367', LIJN = '#c9dcec';
// Vaste kleur per toeslag, dezelfde als in de uitslag op de site (gecontroleerd op kleurenblindheid)
const SOORT = [['Zorgtoeslag', '#0b7a5e'], ['Huurtoeslag', '#2f7fd1'], ['Kindgebonden budget', '#e8a317']];

// ── Tekenwerk ──
const t = (x, y, tekst, { m = 30, k = INKT, w = 500, a = 'start', f = 'Figtree' } = {}) => `<text x="${x}" y="${y}" font-family="${f}" font-size="${m}" font-weight="${w}" fill="${k}" text-anchor="${a}">${tekst}</text>`;
const vak = (x, y, b, h, kleur, r = 0) => `<rect x="${x}" y="${y}" width="${b}" height="${h}" rx="${r}" fill="${kleur}"/>`;
const legenda = (x, y, m = 28) => { let p = x; return SOORT.map(([naam, k]) => { const s = `${vak(p, y - m * 0.8, m * 0.85, m * 0.85, k, 6)}${t(p + m * 1.2, y, naam, { m, k: ZACHT, w: 600 })}`; p += m * 1.2 + naam.length * m * 0.53 + m * 1.2; return s; }).join(''); };

/** Gestapelde staven per maand, met het totaal erboven; geen as nodig omdat elk totaal er staat. */
function kolommen(x, y, b, h, titel, rijen, max, m) {
  const stap = b / rijen.length, dik = Math.min(52, stap * 0.56), voet = y + h;
  return `${t(x, y - 6, titel, { m: m * 1.12, w: 700 })}<path d="M${x} ${voet}H${x + b}" stroke="${LIJN}" stroke-width="3"/>
${rijen.map(([label, r], i) => {
    const mx = x + stap * i + stap / 2; let onder = voet;
    const st = r.delen.map((d, s) => { if (!d) return ''; const hh = (d / max) * (h - m * 2.4), laatste = !r.delen.slice(s + 1).some(Boolean); onder -= hh; return laatste ? `<path d="M${mx - dik / 2} ${onder + hh - 3}V${onder + 7}a7 7 0 0 1 7-7h${dik - 14}a7 7 0 0 1 7 7V${onder + hh - 3}Z" fill="${SOORT[s][1]}"/>` : vak(mx - dik / 2, onder, dik, hh - 3, SOORT[s][1]); }).join('');
    return `${st}${t(mx, onder - 12, Math.round(r.samen).toLocaleString('nl-NL'), { m, w: 700, a: 'middle' })}${t(mx, voet + m * 1.35, label, { m: m * 0.92, k: ZACHT, a: 'middle' })}`;
  }).join('')}`;
}

// ── De beelden ──
const INKOMENS = [25000, 30000, 35000, 40000, 45000, 50000];
const ALLEEN = INKOMENS.map((i) => [i.toLocaleString('nl-NL'), krijgt({}, i)]), OUDER = INKOMENS.map((i) => [i.toLocaleString('nl-NL'), krijgt({ kinderen: [6] }, i)]);
const DAGEN = BETAAL.data.filter((d) => d.datum.startsWith(String(J)));
const dag = (iso, o) => new Date(`${iso.length === 7 ? `${iso}-15` : iso}T12:00:00Z`).toLocaleDateString('nl-NL', { ...o, timeZone: 'UTC' });
const [ZORG] = MIS.toeslagen;
const EEN_OP = Math.round(100 / ZORG.procent), PER_JAAR = Math.round((ZORG.miljoen * 1e6) / ZORG.mist / 10) * 10;
const GEZINNEN = [['Alleen, kind van 4', { kinderen: [4] }, 22000], ['Alleen, kinderen van 8 en 13', { kinderen: [8, 13] }, 32000], ['Samen, kind van 2', { partner: true, kinderen: [2] }, 38000], ['Samen, kinderen van 6 en 9', { partner: true, kinderen: [6, 9] }, 45000], ['Samen, kinderen van 5, 9 en 14', { partner: true, kinderen: [5, 9, 14] }, 60000]]
  .map(([naam, g, i]) => ({ naam, inkomen: i, ...krijgt(g, i) }));
const OFFICIEEL = `Uitgerekend met de officiële bedragen voor ${J}`;
const VOORBEELD = `Voorbeelden met een kale huur van € ${HUUR} en weinig spaargeld`;

const deur = (x, y, b, mis, r) => `${vak(x + b * 0.1, y, b * 0.8, b * r, '#fff', 8)}${vak(x + b * 0.17, y + b * 0.08, b * 0.66, b * (r - 0.08), mis ? '#ff9b7d' : '#0b7a5e', 5)}${vak(x + b * 0.28, y + b * 0.2, b * 0.44, b * (r - 1.16), mis ? '#fff1ec' : '#ffe7a3', 5)}${vak(x + b * 0.32, y + b * (r - 0.72), b * 0.36, b * 0.07, '#12283c', 3)}<circle cx="${x + b * 0.74}" cy="${y + b * (r - 0.55)}" r="${b * 0.035}" fill="#fff"/>${vak(x + b * 0.02, y + b * r, b * 0.96, b * 0.08, '#9fb7c9', 3)}
${mis ? `<g transform="translate(${x + b * 0.12} ${y + b * (r - 0.38)}) rotate(-7) scale(${b / 125})"><rect width="96" height="62" rx="6" fill="#fff" stroke="#12283c" stroke-width="4"/><path d="M3 5 48 38 93 5" fill="none" stroke="#12283c" stroke-width="4" stroke-linejoin="round"/><circle cx="82" cy="54" r="21" fill="#ffc83d" stroke="#12283c" stroke-width="4"/><text x="82" y="64" font-family="Figtree" font-size="29" font-weight="800" fill="#12283c" text-anchor="middle">€</text></g>` : ''}`;

export const BEELDEN = [
  {
    id: 'per-inkomen', concept: 'antwoord', bestand: 'hoeveel-toeslag-per-inkomen', og: ['/toeslagen-per-inkomen/'],
    titel: 'Hoeveel toeslag bij <em>jouw inkomen</em>?', sub: `Euro per maand in ${J}, bij dit bruto inkomen per jaar`, bron: VOORBEELD,
    naam: `Toeslag per maand bij elk inkomen in ${J}`,
    alt: `Staafdiagram met de toeslag per maand in ${J}. Je woont alleen: ${ALLEEN.map(([i, r]) => `bij € ${i} ${euro(r.samen)}`).join(', ')}. Alleen met een kind van 6: ${OUDER.map(([i, r]) => `bij € ${i} ${euro(r.samen)}`).join(', ')}.`,
    bijschrift: `Zorgtoeslag, huurtoeslag en kindgebonden budget per maand in ${J}, bij een kale huur van € ${HUUR} en weinig spaargeld. Alle bedragen staan in de tabellen hieronder.`,
    knop: ['Bereken het voor jouw situatie', '/toeslagenradar/'],
    teken(f) {
      const max = Math.max(...OUDER.map(([, r]) => r.samen));
      return f === 'staand'
        ? [936, 960, `${legenda(0, 30, 32)}${kolommen(0, 120, 936, 330, 'Je woont alleen', ALLEEN, max, 34)}${kolommen(0, 590, 936, 300, 'Alleen met een kind van 6', OUDER, max, 34)}`]
        : [1056, 440, `${legenda(0, 26, 26)}${kolommen(0, 100, 500, 280, 'Je woont alleen', ALLEEN, max, 23)}${kolommen(556, 100, 500, 280, 'Alleen met een kind van 6', OUDER, max, 23)}`];
    },
  },
  {
    id: 'betaaldagen', concept: 'antwoord', rustig: true, bestand: 'betaaldagen-toeslagen', og: ['/uitbetaaldatum-toeslagen/'],
    titel: `Betaaldagen toeslagen <em>${J}</em>`, sub: 'Op deze dagen staat je toeslag op je rekening', bron: 'Data van Dienst Toeslagen',
    naam: `Alle betaaldagen van de toeslagen in ${J}`,
    alt: `Kalender met de betaaldagen van de toeslagen in ${J}: ${DAGEN.map((d) => dag(d.datum, { weekday: 'long', day: 'numeric', month: 'long' })).join(', ')}.`,
    bijschrift: `De betaaldagen van zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag in ${J}. Het geld is altijd voor de maand erna.`,
    knop: ['Klopt je bedrag nog? Check het', '/toeslagenradar/'],
    teken(f) {
      const [k, b, h, W] = f === 'staand' ? [3, 296, 222, 936] : [4, 249, 134, 1056], gat = (W - k * b) / (k - 1);
      const s = f === 'staand';
      return [W, s ? 960 : 440, DAGEN.map((d, i) => {
        const x = (i % k) * (b + gat), y = Math.floor(i / k) * (h + (s ? 24 : 16));
        const maand = dag(d.datum, { month: 'long' }), week = dag(d.datum, { weekday: 'long' }), n = dag(d.datum, { day: 'numeric' });
        return s
          ? `${vak(x, y, b, h, '#fff', 20)}<path d="M${x} ${y + 62}V${y + 20}a20 20 0 0 1 20-20H${x + b - 20}a20 20 0 0 1 20 20V${y + 62}Z" fill="#0b7a5e"/>${t(x + b / 2, y + 44, maand, { m: 36, w: 700, k: '#fff', a: 'middle' })}${t(x + b / 2, y + 148, n, { m: 86, w: 600, a: 'middle', f: 'Fraunces' })}${t(x + b / 2, y + 197, week, { m: 34, k: ZACHT, a: 'middle' })}`
          : `${vak(x, y, b, h, '#fff', 16)}<path d="M${x + 16} ${y}H${x + 92}V${y + h}H${x + 16}a16 16 0 0 1-16-16V${y + 16}a16 16 0 0 1 16-16Z" fill="#0b7a5e"/>${t(x + 46, y + 84, n, { m: 50, w: 600, k: '#fff', a: 'middle', f: 'Fraunces' })}${t(x + 106, y + 62, maand, { m: 26, w: 700 })}${t(x + 106, y + 96, week, { m: 25, k: ZACHT })}`;
      }).join('')];
    },
  },
  {
    id: 'een-op-acht', concept: 'feit', bestand: 'een-op-de-acht-mist-zorgtoeslag', og: ['/toeslagen-mislopen/'],
    titel: `<em>1 op de ${EEN_OP}</em> loopt zorgtoeslag mis`, sub: `Gemiddeld ${euro(PER_JAAR)} per jaar. Je hebt er recht op, maar moet het zelf aanvragen.`, bron: `Van de mensen met recht op zorgtoeslag in ${MIS.jaar}. Onderzoek voor Dienst Toeslagen`,
    naam: `1 op de ${EEN_OP} mensen met recht op zorgtoeslag vraagt het niet aan`,
    alt: `Tekening van ${EEN_OP} voordeuren naast elkaar. Bij één deur ligt nog een envelop met geld op de mat: 1 op de ${EEN_OP} mensen met recht op zorgtoeslag vroeg het in ${MIS.jaar} niet aan.`,
    bijschrift: `Van de mensen met recht op zorgtoeslag vroeg ${pct(ZORG.procent)} het in ${MIS.jaar} niet aan. Dat is ongeveer 1 op de ${EEN_OP}. Het gemiddelde bedrag rekenden we zelf uit met de cijfers uit het onderzoek.`,
    knop: ['Kijk of jij iets mist', '/toeslagenradar/'],
    teken(f) {
      const mis = 5, rij = (van, n, y, b, r) => Array.from({ length: n }, (_, i) => deur(i * b, y, b, van + i === mis, r)).join('');
      return f === 'staand'
        ? [936, 880, `${vak(0, 0, 936, 408, '#cfe2f2', 18)}${rij(0, 4, 20, 234, 1.66)}${vak(0, 450, 936, 408, '#cfe2f2', 18)}${rij(4, 4, 470, 234, 1.66)}`]
        : [1056, 350, `${vak(0, 0, 1056, 306, '#cfe2f2', 14)}${rij(0, EEN_OP, 26, 1056 / EEN_OP, 2.12)}`];
    },
  },
  {
    id: 'wie-mist', concept: 'feit', bestand: 'wie-mist-het-vaakst-zorgtoeslag', og: [],
    titel: 'Wie mist het <em>vaakst</em> zorgtoeslag?', sub: 'Deel van de mensen met recht dat niets aanvroeg', bron: `Cijfers over ${MIS.jaar}. Onderzoek voor Dienst Toeslagen`,
    naam: 'Welke groepen het vaakst zorgtoeslag missen',
    alt: `Staafdiagram: deel dat zorgtoeslag mist. ${MIS.groepen.map((g) => `${g.wie} ${pct(g.procent)}`).join(', ')}. Gemiddeld ${pct(ZORG.procent)}.`,
    bijschrift: `Vooral wie net iets nieuws meemaakt, mist zorgtoeslag. Gemiddeld is het ${pct(ZORG.procent)}. De cijfers gaan over ${MIS.jaar}.`,
    knop: ['Check wat voor jou geldt', '/toeslagenradar/'],
    teken(f) {
      const s = f === 'staand', W = s ? 936 : 1056, H = s ? 900 : 440, x0 = s ? 0 : 490, b = W - x0 - 130, max = 24, h = s ? 160 : 74, m = s ? 38 : 28, gx = x0 + (ZORG.procent / max) * b;
      return [W, H, `${MIS.groepen.map((g, i) => { const y = i * h, by = s ? y + 56 : y + 14, bh = s ? 46 : 38, w = (g.procent / max) * b; return `${s ? t(0, y + 40, g.wie, { m, w: 600 }) : t(x0 - 22, y + 43, g.wie, { m, w: 600, a: 'end' })}<path d="M${x0} ${by}h${w - 8}a8 8 0 0 1 8 8v${bh - 16}a8 8 0 0 1-8 8h${8 - w}Z" fill="#0b7a5e"/>${t(x0 + w + 14, by + bh * 0.74, pct(g.procent), { m, w: 700 })}`; }).join('')}${s ? MIS.groepen.map((_, i) => `<path d="M${gx} ${i * h + 56}v46" stroke="#fff" stroke-width="3" stroke-dasharray="10 8"/>`).join('') : `<path d="M${gx} 0V${h * 5 + 6}" stroke="${INKT}" stroke-width="3" stroke-dasharray="10 8"/>`}<path d="M${x0} 0V${h * 5 + 6}" stroke="${LIJN}" stroke-width="3"/>${t(gx, h * 5 + (s ? 48 : 38), `Stippellijn: gemiddeld ${pct(ZORG.procent)}`, { m: s ? 36 : 26, k: ZACHT, w: 600, a: 'middle' })}`];
    },
  },
  {
    id: 'per-gezin', concept: 'herkenning', bestand: 'toeslagen-gezin-voorbeelden', og: [],
    titel: `Wat krijgt een <em>gezin</em> in ${J}?`, sub: 'Vijf voorbeelden, per maand', bron: VOORBEELD,
    naam: `Vijf gezinnen en hun toeslag per maand in ${J}`,
    alt: `Staafdiagram met de toeslag per maand in ${J} voor vijf gezinnen. ${GEZINNEN.map((g) => `${g.naam}, inkomen ${duizend(g.inkomen)}: ${euro(g.samen)}`).join('. ')}.`,
    bijschrift: `Kindgebonden budget, huurtoeslag en zorgtoeslag per maand in ${J}, bij een kale huur van € ${HUUR} en weinig spaargeld. De kinderbijslag komt er nog bij.`,
    knop: ['Wat krijgt jouw gezin?', '/toeslagenradar/#kinderen=1'],
    teken(f) {
      const s = f === 'staand', W = s ? 936 : 1056, H = s ? 940 : 440, x0 = s ? 0 : 430, h = s ? 172 : 78, m = s ? 36 : 27, max = Math.max(...GEZINNEN.map((g) => g.samen)), b = W - x0 - (s ? 190 : 130);
      return [W, H, `${legenda(0, s ? 34 : 26, s ? 32 : 26)}${GEZINNEN.map((g, i) => {
        const y = (s ? 70 : 48) + i * h, by = s ? y + 60 : y + 14, bh = s ? 48 : 40; let x = x0;
        const st = g.delen.map((d, k) => { if (!d) return ''; const w = (d / max) * b, r = vak(x, by, w - 3, bh, SOORT[k][1], 0); x += w; return r; }).join('');
        return `${s ? `${t(0, y + 44, g.naam, { m, w: 700 })}${t(W, y + 44, duizend(g.inkomen), { m: 33, k: ZACHT, a: 'end' })}` : `${t(0, y + 32, g.naam, { m, w: 700 })}${t(0, y + 62, `inkomen ${duizend(g.inkomen)}`, { m: 24, k: ZACHT })}`}${st}${t(x + 14, by + bh * 0.74, euro(g.samen), { m: m * 1.1, w: 700 })}`;
      }).join('')}`];
    },
  },
];

const BIJ_ID = Object.fromEntries(BEELDEN.map((b) => [b.id, b]));
export const beeldVan = (id) => BIJ_ID[id];
/** Het beeld dat een pagina deelt op social media en als voorbeeld aan zoekmachines geeft. */
export const beeldVoorPagina = (slug) => BEELDEN.find((b) => b.og.includes(slug)) || null;
export const bestandVan = (b, f = 'breed', ext = 'webp') => `/beeld/${b.bestand}${f === 'staand' ? '-staand' : ''}.${ext}`;

const STIJL = `* { box-sizing: border-box; margin: 0; }
body { position: relative; overflow: hidden; color: ${INKT}; font-family: Figtree, sans-serif; background: linear-gradient(180deg, #cfe7fb, #f4faff 78%); display: flex; flex-direction: column; }
.breed { width: 1200px; height: 675px; padding: 40px 72px 34px; } .staand { width: 1080px; height: 1350px; padding: 60px 72px 52px; }
h1 { font-family: Fraunces, serif; font-variation-settings: 'SOFT' 100; font-weight: 560; letter-spacing: -.025em; line-height: 1.05; text-wrap: balance; }
h1 em { font-style: normal; background: linear-gradient(transparent 64%, #ffd968 64% 92%, transparent 92%); }
.breed h1 { font-size: 56px; } .staand h1 { font-size: 82px; }
.breed .sub { font-size: 28px; margin-top: 6px; } .staand .sub { font-size: 38px; margin-top: 14px; line-height: 1.25; } .sub { color: ${ZACHT}; }
svg { display: block; width: 100%; flex: 1; min-height: 0; } .breed svg { margin: 14px 0 10px; } .staand svg { margin: 30px 0 22px; }
footer { display: flex; align-items: center; justify-content: space-between; gap: 24px; color: ${ZACHT}; } .breed footer { font-size: 22px; } .staand footer { font-size: 29px; line-height: 1.25; }
.merk { display: flex; align-items: center; gap: 12px; font-family: Fraunces, serif; font-weight: 600; color: ${INKT}; white-space: nowrap; } .breed .merk { font-size: 28px; } .staand .merk { font-size: 38px; }
.merk i { position: relative; display: grid; place-items: center; width: 1.5em; height: 1.5em; border-radius: .44em; background: #0b7a5e; color: #fff; font: 800 .88em Figtree; } .merk i::after { content: ''; position: absolute; right: -.2em; top: -.2em; width: .52em; height: .52em; border-radius: 50%; background: #ffc83d; border: .09em solid #fff; }`;

/** De inhoud van het plaatje; klasse = formaat. Het lettertype komt van scripts/beelden.js. */
export function beeldInhoud(b, f) {
  const [w, h, svg] = b.teken(f);
  return `<h1>${b.titel}</h1><p class="sub">${b.sub}</p><svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">${svg}</svg><footer><span>${b.bron}</span><span class="merk"><i>€</i>toeslagbuddy.nl</span></footer>`;
}
export const beeldHtml = (b, f, letters = '') => `<!doctype html><html lang="nl"><head><meta charset="utf-8"><style>${letters}${STIJL}</style></head><body class="${f}">${beeldInhoud(b, f)}</body></html>`;
/** Verandert er een bedrag, tekst of stijl, dan verandert de afdruk en moet het plaatje opnieuw. */
export const afdrukVan = (b) => createHash('sha256').update(Object.keys(MATEN).map((f) => beeldHtml(b, f)).join('|')).digest('hex').slice(0, 16);

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** Het beeld op een pagina, met één duidelijke volgende stap en de mogelijkheid om het te delen of over te nemen. */
export function beeldBlok(id, { url = 'https://www.toeslagbuddy.nl', pagina, lui = true } = {}) {
  const b = BIJ_ID[id], [w, h] = MATEN.breed, [sw, sh] = MATEN.staand, bron = pagina || b.og[0] || '/toeslagen-mislopen/';
  const code = `<a href="${url}${bron}"><img src="${url}${bestandVan(b)}" alt="${b.naam}" width="${w}" height="${h}" style="max-width:100%;height:auto"></a><br>Bron: ToeslagBuddy`;
  return `<figure class="beeld" data-beeld="${b.id}">
<picture><source media="(max-width: 600px)" srcset="${bestandVan(b, 'staand')}" width="${sw}" height="${sh}"><img src="${bestandVan(b)}" width="${w}" height="${h}" alt="${esc(b.alt)}"${lui ? ' loading="lazy"' : ''} decoding="async"></picture>
<figcaption>${b.bijschrift}</figcaption>
<div class="beeld-acties"><a class="${b.rustig ? 'knop-licht' : 'knop'}" href="${b.knop[1]}" data-beeld-knop>${b.knop[0]}</a><button type="button" class="knop-licht" data-beeld-deel="${bron}" data-naam="${esc(b.naam)}" hidden>Deel dit plaatje</button></div>
<details class="beeld-code"><summary>Zet dit plaatje op je eigen site</summary><p>Dat mag gratis, als de link naar ToeslagBuddy blijft staan. Veranderen de bedragen, dan verandert het plaatje mee.</p><textarea readonly rows="4" aria-label="Code voor je site">${esc(code)}</textarea><button type="button" class="knop-licht" data-beeld-kopieer>Kopieer de code</button></details>
</figure>`;
}

/** Gegevens over het beeld voor zoekmachines: wat staat erop, van wie is het en mag je het gebruiken. */
export function beeldSchema(b, url, pagina) {
  const [width, height] = MATEN.breed;
  return {
    '@context': 'https://schema.org', '@type': 'WebPage', url: `${url}${pagina}`,
    primaryImageOfPage: {
      '@type': 'ImageObject', contentUrl: `${url}${bestandVan(b, 'breed', 'jpg')}`, width, height, name: b.naam, caption: b.bijschrift, inLanguage: 'nl',
      creator: { '@type': 'Organization', name: 'ToeslagBuddy', url }, creditText: 'ToeslagBuddy', copyrightNotice: 'ToeslagBuddy', license: `${url}/colofon/#plaatjes`, acquireLicensePage: `${url}/colofon/#plaatjes`,
    },
  };
}
