// Inkomensschuif: sleep je inkomen en zie één bedrag en de lijn meebewegen. Komt in de plaats van
// een muur van getallen; de tabellen staan ingeklapt eronder (inklap) en blijven dus volledig.
//
// Alle bedragen komen bij het bouwen uit de rekenmotor. De browser rekent zelf niets na.
import { zorgtoeslag, huurtoeslag, kindgebondenBudget, allesCheck, kotPercentage, euro } from '../calc/toeslagen.js';
import { tekenLijn, samen, hoogte, BREED, HOOG } from '../calc/inkomenslijn.js';

const STAP = 1000;
const NAAM = {
  nl: { zorg: 'Zorgtoeslag', huur: 'Huurtoeslag', kind: 'Kindgebonden budget' },
  en: { zorg: 'Healthcare allowance', huur: 'Rent allowance', kind: 'Child budget' },
};
const TEKST = {
  nl: {
    met: (i) => `Met <strong>${i}</strong> per jaar krijg je ongeveer`, metSamen: (i) => `Met <strong>${i}</strong> per jaar samen krijg je ongeveer`,
    maand: 'per maand', opvang: 'van je opvangkosten terug', schuif: 'Je bruto inkomen per jaar', sleep: 'Sleep om je inkomen te kiezen.', situatie: 'Jouw situatie', huur: 'Je kale huur per maand', kind: 'Welk kind?',
    niets: 'Bij dit inkomen krijg je niets meer', tabel: 'Bekijk alle bedragen in een tabel',
  },
  en: {
    met: (i) => `With <strong>${i}</strong> a year you get about`, metSamen: (i) => `With <strong>${i}</strong> a year together you get about`,
    maand: 'per month', opvang: 'of your childcare costs back', schuif: 'Your gross income per year', sleep: 'Drag to choose your income.', situatie: 'Your situation', huur: 'Your basic rent per month', kind: 'Which child?',
    niets: 'At this income you get nothing', tabel: 'See all amounts in a table',
  },
};
/** Eén reeks krijgt de merkkleur; pas bij meer reeksen heeft elke toeslag zijn eigen vaste kleur. */
const bedrag = (r) => (r?.recht && r.perMaand >= 1 ? Math.round(r.perMaand) : 0);
const geld = (n, taal) => (taal === 'en' ? `€${n.toLocaleString('en-GB')}` : euro(n));

/** Tabel achter één regel: wie het precieze bedrag zoekt, vindt het nog steeds. */
export const inklap = (html, taal = 'nl', tekst = TEKST[taal].tabel) => `<details class="alle-bedragen"><summary>${tekst}</summary>
${html}</details>`;

function bouw({ id, taal = 'nl', van, tot, start, situaties, kleuren, huren, eenheid = 'maand', groep = 'situatie', noot = '', knop }) {
  const T = TEKST[taal], n = Math.round((tot - van) / STAP), stappen = Array.from({ length: n + 1 }, (_, i) => van + i * STAP);
  // [situatie][huur][reeks][inkomensstap]
  const data = situaties.map(([, f]) => (huren || [0]).map((h) => { const per = stappen.map((i) => f(i, h)); return kleuren.map((_, s) => per.map((p) => p[s])); }));
  const max = Math.max(...data.flat().map((r) => Math.max(...samen(r))));
  const h0 = huren ? Math.floor(huren.length / 2) : 0, nu = Math.round((start - van) / STAP), eerste = data[0][h0], waarde = samen(eerste)[nu];
  const keuze = (naam, kop, opties, aan) => `<fieldset class="is-keuze is-${naam === 'huur' ? 'huren' : naam}" hidden><legend>${kop}</legend><div class="keuze">${opties.map((o, i) => `<input type="radio" id="is-${id}-${naam}-${i}" name="is-${id}-${naam}" value="${i}"${i === aan ? ' checked' : ''}><label for="is-${id}-${naam}-${i}">${o}</label>`).join('')}</div></fieldset>`;
  const as = [0, 1, 2, 3, 4].map((k) => van + ((tot - van) / 4) * k);
  const instelling = { id, van, stap: STAP, max, eenheid, taal, kleuren: kleuren.length > 1 ? kleuren : ['een'], samen: situaties.map((s) => (s[2] ? 1 : 0)), t: { met: T.met('{i}'), metSamen: T.metSamen('{i}'), niets: T.niets, na: eenheid === 'maand' ? T.maand : T.opvang }, data };
  return `<figure class="inkomensschuif" data-schuif="${id}">
${situaties.length > 1 ? keuze('situatie', T[groep], situaties.map((s) => s[0]), 0) : ''}${huren ? keuze('huur', T.huur, huren.map((h) => geld(h, taal)), h0) : ''}
<p class="is-uit"><span data-is-zin>${(situaties[0][2] ? T.metSamen : T.met)(geld(start, taal))}</span><span class="is-bedrag"><b data-is-bedrag>${eenheid === 'maand' ? geld(waarde, taal) : `${waarde}%`}</b> <small data-is-na>${eenheid === 'maand' ? T.maand : T.opvang}</small></span></p>
<div class="is-beeld" aria-hidden="true"><svg viewBox="0 0 ${BREED} ${HOOG}" preserveAspectRatio="none" focusable="false">${tekenLijn(eerste, max, kleuren.length > 1 ? kleuren : ['een'])}</svg><i class="is-nu" style="left:${(nu / n) * 100}%"><i style="top:${hoogte(waarde, max)}%"></i></i></div>
<input type="range" min="0" max="${n}" step="1" value="${nu}" aria-label="${T.schuif}" style="--deel:${(nu / n) * 100}%" hidden>
<div class="is-as" aria-hidden="true">${as.map((i) => `<span>${geld(Math.round(i), taal)}</span>`).join('')}</div>
${kleuren.length > 1 ? `<ul class="is-legenda">${kleuren.map((k) => `<li class="is-${k}">${NAAM[taal][k]}</li>`).join('')}</ul>` : ''}
<figcaption>${noot}${knop ? ` <a href="${knop[1]}">${knop[0]}</a>` : ''}</figcaption>
<script type="application/json" data-is-data>${JSON.stringify(instelling)}</script>
</figure>`;
}

export const zorgSchuif = (jaar, taal = 'nl') => bouw({
  id: 'zorgtoeslag', taal, van: 20000, tot: 60000, start: 32000, kleuren: ['zorg'],
  situaties: [[taal === 'en' ? 'Alone' : 'Alleen', (i) => [bedrag(zorgtoeslag({ inkomen: i, jaar }))]], [taal === 'en' ? 'With a partner' : 'Met toeslagpartner', (i) => [bedrag(zorgtoeslag({ inkomen: i, partner: true, jaar }))], 1]],
  noot: taal === 'en' ? `Official amounts for ${jaar}, with little savings.` : `Officiële bedragen van ${jaar}, bij weinig spaargeld.`,
});

export const huurSchuif = (jaar, taal = 'nl') => bouw({
  id: 'huurtoeslag', taal, van: 15000, tot: 55000, start: 28000, kleuren: ['huur'], huren: [500, 600, 700, 800, 900],
  situaties: [[taal === 'en' ? '1 person' : '1 persoon', (i, h) => [bedrag(huurtoeslag({ inkomen: i, kaleHuur: h, personen: 1, leeftijd: 35, jaar }))]], [taal === 'en' ? '2 people' : '2 personen', (i, h) => [bedrag(huurtoeslag({ inkomen: i, kaleHuur: h, personen: 2, partner: true, leeftijd: 35, jaar }))], 1]],
  noot: taal === 'en' ? `Official amounts for ${jaar}, with little savings.` : `Officiële bedragen van ${jaar}, bij weinig spaargeld en zonder AOW.`,
});

const kgb = (partner, kinderen, jaar) => (i) => [bedrag(kindgebondenBudget({ inkomen: i, partner, kinderen, jaar }))];
export const kgbSchuif = (jaar, taal = 'nl') => bouw({
  id: 'kindgebonden-budget', taal, van: 20000, tot: 120000, start: 40000, kleuren: ['kind'],
  situaties: (taal === 'en' ? ['Alone, 1 child', 'Alone, 2 children', 'Together, 1 child', 'Together, 2 children'] : ['Alleen, 1 kind', 'Alleen, 2 kinderen', 'Samen, 1 kind', 'Samen, 2 kinderen'])
    .map((naam, k) => [naam, kgb(k > 1, k % 2 ? [6, 9] : [6], jaar), k > 1 ? 1 : 0]),
  noot: taal === 'en' ? `Official amounts for ${jaar}, for children under 12 and little savings.` : `Officiële bedragen van ${jaar}, voor kinderen jonger dan 12 en bij weinig spaargeld.`,
});

export const opvangSchuif = (jaar) => bouw({
  id: 'kinderopvangtoeslag', van: 40000, tot: 240000, start: 80000, kleuren: ['opvang'], eenheid: 'procent', groep: 'kind',
  situaties: [['Eerste kind', (i) => [Math.round(kotPercentage(i, true, jaar) * 1000) / 10], 1], ['Tweede en volgende kind', (i) => [Math.round(kotPercentage(i, false, jaar) * 1000) / 10], 1]],
  noot: `Officiële tabel van ${jaar}, tot de maximale uurprijs. Het eerste kind is het kind met de hoogste opvangkosten.`,
});

/** Alle toeslagen samen, voor de pagina Toeslagen per inkomen. */
export const samenSchuif = (jaar, huur, gezinnen) => bouw({
  id: 'per-inkomen', van: 15000, tot: 95000, start: 30000, kleuren: ['zorg', 'huur', 'kind'],
  situaties: gezinnen.map(([naam, g]) => [naam, (i) => { const r = allesCheck({ jaar, vermogen: 0, leeftijd: 35, huurt: true, kaleHuur: huur, kinderen: [], opvang: [], ...g, inkomen: i }); return [r.zorgtoeslag, r.huurtoeslag, r.kindgebondenBudget].map(bedrag); }, g.partner ? 1 : 0]),
  noot: `Officiële bedragen van ${jaar}, bij een kale huur van ${euro(huur)} en weinig spaargeld. De kinderen zijn 6, of 6 en 9 jaar.`, knop: ['Reken het uit voor jouw situatie', '/toeslagenradar/'],
});

/** Tot welk inkomen krijg je iets: per toeslag één balk met één getal. */
export function grensBalken(groepen, kop) {
  const max = Math.max(...groepen.flatMap(([, rijen]) => rijen.map((r) => r[1] || 0)));
  return `<div class="grenzen">${groepen.map(([naam, rijen]) => `<section><h3>${naam}</h3><ul>${rijen.map(([wat, tot, url]) => `<li><a href="${url}">${wat}</a><span class="gr-balk${tot ? '' : ' geen-grens'}" style="--w:${tot ? Math.round((tot / max) * 100) : 100}%" aria-hidden="true"></span><strong>${tot ? `tot ${euro(tot)}` : 'geen grens'}</strong></li>`).join('')}</ul></section>`).join('')}<p class="hint">${kop}</p></div>`;
}

/** Laagste, midden en hoogste bedrag onder elkaar, in dezelfde balken. */
export const spreiding = (punten) => {
  const max = Math.max(...punten.map((p) => p[1]));
  return `<div class="grenzen een"><ul>${punten.map(([wat, n]) => `<li><span class="gr-naam">${wat}</span><span class="gr-balk" style="--w:${Math.round((n / max) * 100)}%" aria-hidden="true"></span><strong>${euro(n)}</strong></li>`).join('')}</ul></div>`;
};
