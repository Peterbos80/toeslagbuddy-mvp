// Twee pagina's met eigen onderzoek in de officiële regels van gemeenten:
//   /kwijtschelding-gemeentebelasting/   hoe het werkt, met de regels van je eigen gemeente
//   /gemeenten-vergelijken/              hoeveel maakt je woonplaats uit? Drie regelingen naast elkaar
// Alle aantallen worden bij het bouwen geteld uit de gegevens; er staat geen los getal in de tekst.
import { readFileSync } from 'node:fs';
import { euro } from '../calc/toeslagen.js';
import { bedragVoor, grensVoor, persFeiten } from '../calc/gemeentefeiten.js';
import { ANTWOORD, EXTRA_SPAARGELD } from '../calc/gemeentehulp.js';
import { lokaalUrl } from '../calc/lokaal.js';
import { HULP, NORM, metBelasting, metGrens, netto, telBelasting } from './hulp-blok.js';
import { gemeenteLinks, toonNaam } from './gemeente-pages.js';
import { inklap, spreiding } from './inkomensschuif.js';

const lees = (p) => JSON.parse(readFileSync(new URL(`../../data/${p}.json`, import.meta.url), 'utf8'));
const FEITEN = lees('gemeente-feiten'), { provincies } = lees('agents/media');
const JAAR = Number(NORM.vanaf.slice(0, 4));
const RO = 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/gemeenten/wanneer-kom-ik-in-aanmerking-voor-kwijtschelding-van-gemeentelijke-belastingen';
const LEIDRAAD = lokaalUrl('768814');
const gelezen = new Date(`${HULP.bijgewerkt}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const tabel = (kop, rijen, bijschrift, klasse = '') => `<div class="tabel-scroll"><table${klasse ? ` class="${klasse}"` : ''}><caption>${bijschrift}</caption><thead><tr>${kop.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${rijen.map((r) => `<tr>${r.map((c, i) => (i ? `<td>${c}</td>` : `<th scope="row">${c}</th>`)).join('')}</tr>`).join('\n')}</tbody></table></div>`;
const naamLink = (g) => (gemeenteLinks[g] ? `<a href="${gemeenteLinks[g]}">${toonNaam(g)}</a>` : toonNaam(g));
const opNaam = (a, b) => toonNaam(a[0]).localeCompare(toonNaam(b[0]), 'nl');
const deel = (n, t) => `${Math.round((n / t) * 100)}%`;
/** Balken met aantallen: [label, aantal] */
const balken = (rijen, totaal) => `<ul class="gem-balken">${rijen.map(([l, n]) => `<li><span>${l}</span><i style="--b:${Math.max(2, Math.round((n / totaal) * 100))}%" aria-hidden="true"></i><strong>${n}</strong></li>`).join('')}</ul>`;

const ozb = telBelasting('ozb'), riool = telBelasting('riool'), afval = telBelasting('afval');
const soepel = Object.values(HULP.gemeenten).filter((x) => x.k?.spaar).length;
const soepelGetal = Object.values(HULP.gemeenten).filter((x) => x.k?.extra).length;
const cel = (v) => (v ? ANTWOORD[v] : '–');

// ── Kwijtschelding ──
const kwijtschelding = {
  slug: '/kwijtschelding-gemeentebelasting/',
  kort: 'Kwijtschelding gemeentebelasting',
  title: 'Kwijtschelding gemeentebelasting: zoek jouw gemeente',
  description: `Laag inkomen? Dan hoef je de afvalstoffenheffing en soms de OZB niet te betalen. Zie waarvoor het kan in ${metBelasting.length} gemeenten en hoe je het aanvraagt.`,
  h1: 'Gemeentebelasting kwijtschelden',
  intro: 'Kun je de aanslag van de gemeente niet betalen? Met een laag inkomen en weinig spaargeld hoef je vaak niets of maar een deel te betalen. Elke gemeente kiest zelf voor welke belastingen dat geldt.',
  script: ['kwijt-app.js'],
  zonderAds: true, // wie zijn aanslag niet kan betalen, krijgt geen reclame
  body: () => `
<section class="helder-blok" data-kwijt aria-labelledby="kw-kop">
<h2 id="kw-kop">Waarvoor kan het in jouw gemeente?</h2>
<form class="gem-zoek" novalidate>
<div class="mb-veld"><label for="kw-plaats">Je postcode of gemeente</label><input id="kw-plaats" name="plaats" autocomplete="off" required placeholder="bijv. 3511 AB of Utrecht" aria-describedby="kw-hint"><small id="kw-hint">De vier cijfers zijn genoeg. Dit blijft op je apparaat.</small></div>
<button class="knop" type="submit">Zoek</button>
</form>
<div data-kwijt-uit aria-live="polite"></div>
<noscript><p>Zonder JavaScript kun je hieronder in de tabel zoeken.</p></noscript>
</section>
<h2>Wanneer krijg je kwijtschelding?</h2>
<p>De gemeente kijkt in deze volgorde:</p>
<ol>
<li><strong>Wat heb je?</strong> Eerst telt je spaargeld en ander bezit. Kun je daar de aanslag van betalen, dan krijg je niets. De grens is strenger dan bij de bijstand.</li>
<li><strong>Wat komt er binnen?</strong> Daarna telt je netto inkomen, met vakantiegeld. De gemeente gaat uit van 7% vakantiegeld. Krijg je minder? Zeg dat dan, want het kan verschil maken.</li>
<li><strong>Wat kun je missen?</strong> De gemeente trekt een vast bedrag af om van te leven. Van wat er overblijft, moet je 80% gebruiken voor de belasting.</li>
</ol>
<p class="let-op"><strong>Een voorbeeld.</strong> Je aanslag is € 450. De gemeente rekent uit dat je € 200 per jaar kunt missen. Daarvan betaal je 80%, dus € 160. De andere € 290 hoef je niet te betalen. Kun je niets missen? Dan vervalt alles waarvoor jouw gemeente kwijtschelding geeft.</p>
<p>Een uitkering is niet nodig. Ook met een baan, AOW of een klein eigen bedrijf kun je het krijgen, als je inkomen laag genoeg is. Heb je nog een schuld bij de Belastingdienst of bij Toeslagen? Geef die door, want ook daar kijkt de gemeente naar.</p>
<h3>Hoeveel spaargeld mag je hebben?</h3>
<p>Dat hangt van je gemeente af. Gemeenten mogen soepeler zijn dan de landelijke regel. Wij vonden er ${soepel} die dat doen. Bij ${soepelGetal} staat het bedrag erbij: ${euro(EXTRA_SPAARGELD.alleen)} extra als je alleen woont, ${euro(EXTRA_SPAARGELD.ouder)} als je alleen bent met kinderen, en ${euro(EXTRA_SPAARGELD.samen)} als je samenwoont. Werd je jaren geleden afgewezen door je spaargeld? Dan is het de moeite waard om het opnieuw te proberen.</p>
<h3>Telt je auto mee?</h3>
<p>Een auto die minder dan € 3.350 waard is, telt niet mee. Is hij meer waard, dan telt de hele waarde als bezit. Kun je echt niet zonder, door je werk of omdat je ziek bent? Dan telt hij ook niet mee. Stuur een verklaring van je werkgever of arts mee, of een kopie van je gehandicaptenparkeerkaart.</p>
<h2>Dit verschilt per gemeente</h2>
<p>We lazen de officiële regels van alle gemeenten. Bij ${metBelasting.length} staat duidelijk voor welke belastingen het geldt:</p>
<ul>
<li><strong>Afvalstoffenheffing:</strong> bijna overal. Maar bij ${afval.deels} van de ${afval.totaal} gemeenten geldt een beperking. Je krijgt dan alleen het vaste deel kwijt, of een maximum aantal keer dat je afval wegbrengt. Gooi je meer weg, dan betaal je dat zelf.</li>
<li><strong>Rioolheffing:</strong> in ${riool.ja + riool.deels} van de ${riool.totaal} gemeenten, soms alleen voor een deel.</li>
<li><strong>OZB voor je eigen huis:</strong> hier is het verschil het grootst. In ${ozb.ja} gemeenten kan het, in ${ozb.nee} niet.</li>
</ul>
${inklap(tabel(['Gemeente', 'Afval', 'Riool', 'OZB eigen huis', 'Meer spaargeld', 'Regel'], [...metBelasting].sort(opNaam).map(([g, k]) => [naamLink(g), cel(k.b.afval), cel(k.b.riool), cel(k.b.ozb), k.spaar ? 'Ja' : '–', `<a href="${lokaalUrl(k.n)}" rel="noopener">Bekijk<span class="skip"> de regel van ${toonNaam(g)}</span></a>`]), `Gelezen op ${gelezen}. Een streepje betekent: staat niet duidelijk in de regel`, 'gem-tabel'), 'nl', `Bekijk de tabel met ${metBelasting.length} gemeenten`)}
<h2>Zo vraag je het aan</h2>
<ol>
<li><strong>Kijk wie de aanslag stuurt.</strong> Soms is dat niet je gemeente, maar een belastingkantoor voor de hele regio. Daar vraag je het aan.</li>
<li><strong>Vraag het meteen aan</strong>, op de website van de afzender of met een formulier. Vraag of je mag wachten met betalen tot er een besluit is.</li>
<li><strong>Leg klaar:</strong> je laatste loonstroken of uitkering, bankafschriften van al je rekeningen, je huurcontract of hypotheek, en je zorgpremie.</li>
<li><strong>Denk aan het waterschap.</strong> Die stuurt een eigen aanslag. Ook daarvoor kun je kwijtschelding vragen, met een aparte aanvraag.</li>
</ol>
<p><strong>Heb je al betaald?</strong> Vraag het dan alsnog. Bij sommige belastingkantoren kan dat tot drie maanden na je laatste betaling.</p>
<p><strong>Lukt het niet?</strong> Vraag dan om een betalingsregeling. <a href="/brief-maken/">Met BriefBuddy maak je die brief</a>. Kreeg je een afwijzing die niet klopt, kijk dan in de brief hoe je beroep instelt en hoe lang dat kan.</p>
<h2>Is je inkomen laag? Dan is er vaak meer</h2>
<p>Wie kwijtschelding krijgt, heeft vaak ook recht op <a href="/individuele-inkomenstoeslag/">inkomenstoeslag van de gemeente</a> en op <a href="/zorgtoeslag-berekenen/">zorgtoeslag</a>. De <a href="/toeslagenradar/">ToeslagenRadar</a> kijkt naar alles tegelijk. Benieuwd hoe je gemeente het doet? <a href="/gemeenten-vergelijken/">Vergelijk de hulp van gemeenten</a>.</p>
<p class="bron">Bronnen: <a href="${RO}" rel="noopener">Kwijtschelding van gemeentelijke belastingen, Rijksoverheid</a> · <a href="https://lokaleregelgeving.overheid.nl/" rel="noopener">regels van gemeenten, overheid.nl</a> · <a href="${LEIDRAAD}" rel="noopener">Leidraad invordering 2027 van een regionaal belastingkantoor</a> (auto, eigen huis en al betaald). Gelezen op ${gelezen}.</p>`,
  faq: [
    ['Krijg ik kwijtschelding elk jaar vanzelf?', 'Soms. Sommige gemeenten controleren na het eerste jaar automatisch of je er nog recht op hebt. Je moet daar dan wel toestemming voor geven. Krijg je toch een gewone aanslag, vraag het dan opnieuw aan.'],
    ['Kan ik kwijtschelding krijgen met een eigen huis?', `Ja. Wel telt de overwaarde van je huis mee als bezit. Of ook de OZB meedoet, verschilt: in ${ozb.ja} van de ${ozb.totaal} gemeenten die wij konden lezen kan dat.`],
    ['Kan ik als zzp’er kwijtschelding krijgen?', 'Vaak wel, maar alleen voor belastingen die niets met je bedrijf te maken hebben. De gemeente kiest zelf of zij dit doet.'],
    ['Geldt kwijtschelding ook voor parkeerboetes of leges?', 'Meestal niet. Het gaat bijna altijd om afval, riool en soms de OZB. Enkele gemeenten noemen ook een identiteitskaart of een gehandicaptenparkeerkaart.'],
  ],
};

// ── Gemeenten vergelijken ──
const iit = persFeiten(FEITEN); // bedragen van nu, oplopend, voor wie alleen woont
const midden = (l) => l[Math.floor(l.length / 2)];
const grens = new Map(metGrens), bel = new Map(metBelasting.map(([g, k]) => [g, k]));
const perGrens = [...new Set(metGrens.map(([, x]) => x))].sort((a, b) => a - b).map((x) => [x, metGrens.filter(([, y]) => y === x).length]);
// Alle drie de regels leesbaar én een eigen inkomensgrens: dan is een eerlijk voorbeeld mogelijk
const compleet = iit.filter((x) => grens.has(x.g) && bel.has(x.g) && FEITEN.gemeenten[x.g].g);
const INKOMEN = Math.round((NORM.alleen * 1.15) / 10) * 10;
function uitkomst(x) {
  const mag = grensVoor(FEITEN.gemeenten[x.g], false, NORM) >= INKOMEN;
  return { g: x.g, toeslag: mag ? x.bedrag : 0, vol: (NORM.alleen * grens.get(x.g)) / 100 >= INKOMEN, b: bel.get(x.g).b };
}
const punten = (u) => u.toeslag + (u.vol ? 300 : 0) + (u.b.ozb === 'ja' ? 100 : 0) + (u.b.riool === 'ja' ? 50 : 0) + (u.b.afval === 'ja' ? 50 : 0);
const uitkomsten = compleet.map(uitkomst).sort((a, b) => punten(b) - punten(a));
const [veel, weinig] = [uitkomsten[0], uitkomsten[uitkomsten.length - 1]];
const naastElkaar = (a, b) => tabel(['Wat krijg je?', toonNaam(a.g), toonNaam(b.g)], [
  ['Inkomenstoeslag', ...[a, b].map((u) => (u.toeslag ? `${euro(u.toeslag)} per jaar` : 'niets'))],
  ['Koelkast kapot', ...[a, b].map((u) => (u.vol ? 'niets bijleggen' : 'deels zelf betalen'))],
  ['Kwijtschelding', ...[a, b].map((u) => ['afval', 'riool', 'ozb'].filter((id) => u.b[id] && u.b[id] !== 'nee').map((id) => ({ afval: 'afval', riool: 'riool', ozb: 'OZB' })[id]).join(', '))],
], `Alleenstaand, ${euro(INKOMEN)} netto per maand`);
const perProvincie = Object.entries(provincies).map(([p, gs]) => {
  const t = iit.filter((x) => gs.includes(x.g)), gr = metGrens.filter(([g]) => gs.includes(g)).map(([, x]) => x).sort((a, b) => a - b), oz = metBelasting.filter(([g, k]) => gs.includes(g) && k.b.ozb);
  return { p, n: t.length, toeslag: t.length >= 4 ? midden(t).bedrag : null, grens: gr.length >= 4 ? midden(gr) : null, ozb: oz.length >= 4 ? oz.filter(([, k]) => k.b.ozb === 'ja').length / oz.length : null, oz: oz.length };
}).sort((a, b) => a.p.localeCompare(b.p, 'nl'));
const top = (k) => [...perProvincie].filter((x) => x[k] !== null).sort((a, b) => b[k] - a[k]);
const [tHoog, tLaag] = [top('toeslag')[0], top('toeslag').slice(-1)[0]], [oHoog, oLaag] = [top('ozb')[0], top('ozb').slice(-1)[0]];
const alles = [...new Set([...iit.map((x) => x.g), ...grens.keys(), ...bel.keys()])].map((g) => [g]).sort(opNaam);
const keer = Math.floor(iit[iit.length - 1].bedrag / iit[0].bedrag);

const vergelijken = {
  slug: '/gemeenten-vergelijken/',
  kort: 'Gemeenten vergelijken',
  title: 'Hulp bij een laag inkomen: gemeenten vergeleken',
  description: `Hoeveel hulp je krijgt, hangt af van waar je woont. Wij lazen de regels van gemeenten over inkomenstoeslag, bijzondere bijstand en kwijtschelding.`,
  h1: 'Hoeveel maakt je woonplaats uit?',
  intro: `Twee mensen met hetzelfde lage inkomen krijgen niet dezelfde hulp. De ene gemeente geeft ${keer} keer zoveel inkomenstoeslag als de andere. Wij lazen de officiële regels en zetten ze naast elkaar.`,
  schemas: [{ '@context': 'https://schema.org', '@type': 'Dataset', name: `Hulp van gemeenten bij een laag inkomen ${JAAR}`, description: `Individuele inkomenstoeslag, inkomensgrens voor bijzondere bijstand en kwijtschelding van belastingen voor ${alles.length} Nederlandse gemeenten, gelezen uit de officiële regels.`, inLanguage: 'nl', isAccessibleForFree: true, dateModified: HULP.bijgewerkt, spatialCoverage: 'Nederland', creator: { '@type': 'Organization', name: 'ToeslagBuddy', url: 'https://www.toeslagbuddy.nl/' }, distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: 'https://www.toeslagbuddy.nl/data/hulp-per-gemeente.csv' }] }],
  body: () => `
<h2>Zelfde inkomen, andere gemeente</h2>
<p>Stel: je woont alleen en verdient al jaren ${euro(INKOMEN)} netto per maand, met vakantiegeld erbij. Je hebt bijna geen spaargeld. Dit is het verschil tussen twee echte gemeenten:</p>
${naastElkaar(veel, weinig)}
<p class="subtiel">De persoon is bedacht, de regels zijn echt. Waar ‘niets’ staat, is dit inkomen te hoog voor de regeling. Dit zijn twee uitersten uit de ${compleet.length} gemeenten waarvan wij alle drie de regels konden lezen. De gemeente kijkt altijd ook naar je eigen situatie.</p>
<h2>1. De inkomenstoeslag: ${keer} keer zoveel</h2>
<p>De <a href="/individuele-inkomenstoeslag/">individuele inkomenstoeslag</a> krijg je één keer per jaar als je al langer weinig verdient. Voor wie alleen woont, loopt het bedrag flink uiteen:</p>
${spreiding([[`Het minst, in ${toonNaam(iit[0].g)}`, iit[0].bedrag], ['Het midden', midden(iit).bedrag], [`Het meest, in gemeente ${toonNaam(iit[iit.length - 1].g)}`, iit[iit.length - 1].bedrag]])}
<h2>2. Onverwachte kosten: wanneer betaal je zelf mee?</h2>
<p>Gaat er iets kapot dat je echt nodig hebt, dan kan bijzondere bijstand helpen. Tot een bepaald inkomen hoef je niets zelf bij te leggen. Die grens is een percentage van de bijstandsnorm. Zoveel gemeenten gebruiken elke grens:</p>
${balken(perGrens.map(([x, n]) => [`${x}% <small>(${netto(x)} netto)</small>`, n]), Math.max(...perGrens.map(([, n]) => n)))}
<p>Tussen de strengste en de ruimste grens zit voor iemand die alleen woont ${euro(Math.round((NORM.alleen * (perGrens[perGrens.length - 1][0] - perGrens[0][0])) / 100))} netto per maand. Wie daartussen zit, betaalt in de ene gemeente mee en in de andere niet.</p>
<h2>3. Kwijtschelding: vooral anders met een eigen huis</h2>
<p>De afvalstoffenheffing kun je bijna overal laten <a href="/kwijtschelding-gemeentebelasting/">kwijtschelden</a>, al is het bij ${deel(afval.deels, afval.totaal)} van de gemeenten beperkt. Voor de OZB van een eigen huis is het land in tweeën gedeeld:</p>
${balken([['OZB kan kwijt', ozb.ja], ['OZB kan niet kwijt', ozb.nee]], Math.max(ozb.ja, ozb.nee))}
<h2>Verschillen tussen provincies</h2>
<p>In ${tHoog.p} ligt het midden van de inkomenstoeslag het hoogst, in ${tLaag.p} het laagst. Met een eigen huis ben je in ${oHoog.p} het vaakst goed af: daar doet ${deel(oHoog.ozb, 1)} van de gemeenten ook de OZB. ${oLaag.ozb ? `In ${oLaag.p} is dat ${deel(oLaag.ozb, 1)}.` : `In ${oLaag.p} vonden we geen enkele gemeente die dat doet.`}</p>
${tabel(['Provincie', 'Inkomenstoeslag, midden', 'Grens bijzondere bijstand', 'OZB kan kwijt'], perProvincie.map((x) => [x.p, x.toeslag ? `${euro(x.toeslag)} <small>(${x.n})</small>` : '–', x.grens ? `${x.grens}%` : '–', x.ozb !== null ? `${deel(x.ozb, 1)} <small>(${x.oz})</small>` : '–']), 'Tussen haakjes: aantal gemeenten')}
<h2>Wat kun je hiermee?</h2>
<ul>
<li><strong>Zoek je eigen gemeente op</strong> in de tabel hieronder en vraag aan waar je recht op hebt. Het meeste krijg je niet vanzelf.</li>
<li><strong>Werd je ergens anders afgewezen?</strong> Na een verhuizing gelden andere regels. Vraag het dus opnieuw aan.</li>
<li><strong>Vind je de regel in jouw gemeente te streng?</strong> De gemeenteraad beslist hierover. Je mag inspreken of een raadslid mailen, en deze cijfers gebruiken.</li>
</ul>
<h2 id="tabel">Alle gemeenten naast elkaar</h2>
${inklap(tabel(['Gemeente', 'Inkomenstoeslag', 'Zelf niets bijleggen tot', 'Afval', 'Riool', 'OZB'], alles.map(([g]) => { const f = FEITEN.gemeenten[g], x = iit.find((y) => y.g === g), k = bel.get(g)?.b || {}; return [naamLink(g), x ? `${x.geschat ? '±\u00a0' : ''}${euro(bedragVoor(f, 'alleen', NORM).bedrag)}` : '–', grens.has(g) ? `${grens.get(g)}%` : '–', cel(k.afval), cel(k.riool), cel(k.ozb)]; }), `Voor iemand die alleen woont. Gelezen op ${gelezen}`, 'gem-tabel'), 'nl', `Bekijk de tabel met ${alles.length} gemeenten`)}
<p><a href="/data/hulp-per-gemeente.csv" download>Download alle gegevens voor Excel (CSV)</a>, met bij elk gegeven het nummer van de officiële regel.</p>
<h2>Zo hebben we dit onderzocht</h2>
<ol>
<li><strong>Gelezen:</strong> alle verordeningen en beleidsregels over deze drie onderwerpen die gemeenten publiceren op <a href="https://lokaleregelgeving.overheid.nl/" rel="noopener">lokaleregelgeving.overheid.nl</a>.</li>
<li><strong>Streng geteld:</strong> staat iets niet eenduidig in de regel, dan telt de gemeente bij dat onderdeel niet mee. Daarom verschillen de aantallen: ${iit.length} gemeenten bij de inkomenstoeslag, ${metGrens.length} bij de bijzondere bijstand en ${metBelasting.length} bij de kwijtschelding.</li>
<li><strong>Nagekeken:</strong> een steekproef hebben we naast de officiële tekst gelegd. Elke week controleert ons systeem of er regels zijn veranderd.</li>
</ol>
<p><strong>Wat je er niet uit kunt halen:</strong> of een gemeente ‘goed’ of ‘slecht’ is. Gemeenten geven ook hulp die hier niet in staat, zoals een stadspas, een kindpakket of een voordelige zorgverzekering. <a href="/regelingen-gemeente/">Bekijk alle regels van jouw gemeente</a>.</p>
<p>Gebruiken mag, met een link naar deze pagina. Werk je bij een krant of omroep? <a href="/pers/">Bekijk de cijfers voor de pers</a>. Klopt er iets niet? <a href="mailto:info@toeslagbuddy.nl?subject=Correctie%20gemeenten%20vergelijken">Mail ons de juiste regel</a>.</p>
<p class="bron">Bronnen: <a href="https://lokaleregelgeving.overheid.nl/" rel="noopener">Lokale wet- en regelgeving, overheid.nl</a> · <a href="${NORM.bron}" rel="noopener">bijstandsnorm vanaf 1 januari ${JAAR}, Rijksoverheid</a>. Gelezen op ${gelezen}.</p>`,
  faq: [
    ['Mag ik hulp vragen in een andere gemeente?', 'Nee. Je vraagt hulp aan in de gemeente waar je staat ingeschreven. Verhuis je, dan gelden vanaf dat moment de regels van je nieuwe gemeente.'],
    ['Waarom verschilt de hulp per gemeente?', 'De landelijke wet zegt dát gemeenten moeten helpen, maar niet precies hoeveel. De gemeenteraad vult dat zelf in.'],
    ['Waarom staat mijn gemeente niet overal in de tabel?', 'Dan stond het niet duidelijk in de regel, of staat het alleen op de website van de gemeente. De hulp bestaat dan meestal wel. Vraag ernaar.'],
  ],
};

export const gemeenteHulpPaginas = [kwijtschelding, vergelijken];

/** Alles in één bestand voor onderzoekers en journalisten (puntkomma: opent meteen goed in Excel). */
export function hulpCsv() {
  const c = (x) => (x === null || x === undefined ? '' : /[;"\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x);
  const rijen = alles.map(([g]) => { const f = FEITEN.gemeenten[g], x = iit.find((y) => y.g === g), h = HULP.gemeenten[g] || {}; return [g, x?.bedrag, x ? lokaalUrl(f.n) : '', h.b?.g, h.b ? lokaalUrl(h.b.n) : '', h.k?.b?.afval, h.k?.b?.riool, h.k?.b?.ozb, h.k?.b?.hond, h.k?.spaar ? 'ja' : '', h.k ? lokaalUrl(h.k.n) : '']; });
  return `\ufeff${[['gemeente', 'inkomenstoeslag alleenstaand (euro per jaar)', 'bron inkomenstoeslag', 'bijzondere bijstand: geen eigen bijdrage tot (% bijstandsnorm)', 'bron bijzondere bijstand', 'kwijtschelding afvalstoffenheffing', 'kwijtschelding rioolheffing', 'kwijtschelding ozb eigen woning', 'kwijtschelding hondenbelasting', 'meer spaargeld toegestaan', 'bron kwijtschelding'], ...rijen].map((r) => r.map(c).join(';')).join('\r\n')}\r\n`;
}
/** Klein bestand voor de zoeker op de pagina: alleen wat je te zien krijgt. */
export const hulpJson = () => ({ gemeenten: Object.fromEntries(Object.entries(HULP.gemeenten).filter(([, x]) => x.k).map(([g, { k }]) => [g, { n: k.n, b: k.b, ...(k.max ? { max: k.max } : {}), ...(k.spaar ? { s: k.extra || 1 } : {}) }])) });
