// Individuele inkomenstoeslag: landelijk overzicht en een pagina per gemeente.
//   /individuele-inkomenstoeslag/   zoeken op postcode + tabel van alle gemeenten
//   /gemeente/<naam>/               bedrag, inkomensgrens en andere lokale regels
// Alle bedragen en grenzen komen letterlijk uit de officiële regel van de gemeente
// (data/gemeente-feiten.json). Een gemeente krijgt pas een eigen pagina als bedrag én
// inkomensgrens eenduidig in de regel staan en er meer lokale hulp te melden is.
import { inklap, spreiding } from './inkomensschuif.js';
import { readFileSync } from 'node:fs';
import { icoon } from './layout.js';
import { euro } from '../calc/toeslagen.js';
import { HUISHOUDENS, bedragVoor, grensVoor, bedragJaar, isOud } from '../calc/gemeentefeiten.js';
import { hulpBlok } from './hulp-blok.js';
import { LOKALE_THEMAS, ALTIJD, lokaalUrl } from '../calc/lokaal.js';

// Zelfde opmaak als de tabellen met bedragen: schuift op een smal scherm binnen zijn eigen vak
const tabel = (kop, rijen, bijschrift, klasse = '') => `<div class="tabel-scroll"><table${klasse ? ` class="${klasse}"` : ''}><caption>${bijschrift}</caption><thead><tr>${kop.map((k) => `<th scope="col">${k}</th>`).join('')}</tr></thead><tbody>${rijen.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}</tbody></table></div>`;

const lees = (naam) => JSON.parse(readFileSync(new URL(`../../data/${naam}.json`, import.meta.url), 'utf8'));
const FEITEN = lees('gemeente-feiten');
const LOKAAL = lees('lokaal').gemeenten;
const DETAILS = lees('gemeente-details');
const PROVINCIES = lees('agents/media').provincies;
const NORM = FEITEN.norm;
const JAAR = Number(NORM.vanaf.slice(0, 4));
// Hoogste vermogen voor bijstand (Rijksoverheid, tabel 'Vermogensgrens bijstand 2026 en 2027')
export const VERMOGEN = { 2026: [8000, 16000], 2027: [8265, 16530] };
const [V_ALLEEN, V_SAMEN] = VERMOGEN[JAAR] || VERMOGEN[2027];
const IIT = 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/participatiewet/individuele-inkomenstoeslag';
const RECHT = 'https://www.rijksoverheid.nl/documenten/vraag-en-antwoord/bijstand/wanneer-heb-ik-recht-op-bijstand';

// De grootste gemeenten eerst (CBS). Alleen wie door de kwaliteitspoort komt, krijgt een pagina.
const EERSTE_GROEP = `Amsterdam|Rotterdam|'s-Gravenhage|Utrecht|Eindhoven|Groningen|Tilburg|Almere|Breda|Nijmegen|Apeldoorn|Arnhem|Haarlem|Haarlemmermeer|Amersfoort|Zaanstad|Enschede|'s-Hertogenbosch|Zwolle|Leiden|Zoetermeer|Leeuwarden|Ede|Maastricht|Dordrecht|Westland|Alphen aan den Rijn|Alkmaar|Emmen|Delft|Venlo|Deventer|Helmond|Hilversum|Oss|Sittard-Geleen|Heerlen|Amstelveen|Súdwest-Fryslân|Hengelo|Purmerend|Schiedam|Roosendaal|Vlaardingen|Lelystad|Leidschendam-Voorburg|Almelo|Gouda|Hoorn|Nissewaard|Spijkenisse|Assen|Bergen op Zoom|Velsen|Capelle aan den IJssel|Veenendaal|Katwijk|Zeist|Nieuwegein|Hardenberg|Roermond|Doetinchem|Den Helder|Smallingerland|Terneuzen|Hoogeveen|Oosterhout|Barneveld|Meierijstad|Heerhugowaard|Dijk en Waard|Krimpenerwaard|Heerenveen|Kampen|Woerden|Houten|Rijswijk|Weert|Middelburg|Goeree-Overflakkee|Overbetuwe|Vijfheerenlanden|Barendrecht|Zutphen|Waalwijk|Ridderkerk|Harderwijk|Soest|Noordoostpolder|Kerkrade|Veldhoven|Medemblik|De Bilt|Zwijndrecht|Etten-Leur|Beverwijk|Tiel|Vlissingen|Heemskerk|Rheden|Wijchen|Uden|Maashorst|Landgraaf|Coevorden|Steenwijkerland|Raalte|Hellendoorn|Rijssen-Holten|Meppel|Midden-Groningen|Oldambt|Eemsdelta|Stadskanaal|Waadhoeke|Noardeast-Fryslân`.split('|');

const NAMEN = { "'s-Gravenhage": 'Den Haag', "'s-Hertogenbosch": 'Den Bosch' };
export const toonNaam = (g) => NAMEN[g] || g;
export const slugVan = (g) => toonNaam(g).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const themasVan = (g) => Object.entries(LOKALE_THEMAS).filter(([id]) => id !== 'inkomenstoeslag' && LOKAAL[g]?.[id]?.length);
export const heeftPagina = (g) => {
  const f = FEITEN.gemeenten[g];
  return !!(f?.b && f.g && f.b[0] && bedragVoor(f, 'alleen', NORM).bedrag >= 100 && themasVan(g).length >= 2);
};
const GROEP = EERSTE_GROEP.filter(heeftPagina);

const geld = (x) => (x ? `${x.geschat ? 'ongeveer ' : ''}${euro(x.bedrag)}` : null);
const kort = (x) => (x ? `${x.geschat ? '±\u00a0' : ''}${euro(x.bedrag)}` : '–');
const datum = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const JAREN = { 2: 'twee jaar', 3: 'drie jaar', 4: 'vier jaar', 5: 'vijf jaar' };
const BIJGEWERKT = datum(FEITEN.bijgewerkt);
const bronregel = (lijst) => `<p class="bron">Bronnen: ${lijst.map(([t, u]) => `<a href="${u}" rel="noopener">${t}</a>`).join(' · ')} (gelezen op ${BIJGEWERKT}).</p>`;

// Vergelijken mag alleen met bedragen die nu gelden, niet met een bedrag uit 2015 dat elk jaar stijgt
const actueel = Object.entries(FEITEN.gemeenten).filter(([, f]) => f.b && !isOud(f, JAAR));
const reeks = actueel.map(([g, f]) => ({ g, bedrag: bedragVoor(f, 'alleen', NORM)?.bedrag })).filter((x) => x.bedrag >= 100).sort((a, b) => a.bedrag - b.bedrag);
const midden = reeks[Math.floor(reeks.length / 2)]?.bedrag;
const [laagste, hoogste] = [reeks[0], reeks[reeks.length - 1]];

function voorwaarden(f, naam) {
  const alleen = grensVoor(f, false, NORM);
  const samen = grensVoor(f, true, NORM);
  return `<ul>
<li><strong>Je leeftijd:</strong> 21 jaar of ouder, en nog geen AOW.</li>
<li><strong>Je inkomen${f.j ? `, al ${JAREN[f.j]} lang` : ''}:</strong> hoogstens ${f.g}% van de bijstandsnorm. In ${JAAR} is dat ongeveer ${euro(alleen)} netto per maand als je alleen bent, en ${euro(samen)} als je samenwoont. Vakantiegeld telt daarin mee.</li>
<li><strong>Je spaargeld en ander vermogen:</strong> hoogstens ${euro(V_ALLEEN)} als je alleen bent, en ${euro(V_SAMEN)} als je kinderen hebt of samenwoont.</li>
<li><strong>Je vooruitzicht:</strong> er is weinig kans dat je binnenkort meer gaat verdienen. De gemeente ${naam} kijkt hiernaar.</li>
<li><strong>Eén keer per jaar:</strong> kreeg je hem korter dan 12 maanden geleden, dan moet je nog even wachten.</li>
</ul>`;
}

// Vier gemeenten die ongeveer even groot zijn (de groep staat op volgorde van grootte)
const buren = (g) => {
  const i = GROEP.indexOf(g);
  const van = Math.max(0, Math.min(i - 2, GROEP.length - 5));
  return GROEP.slice(van, van + 5).filter((x) => x !== g);
};

// Regionale dienst die de toeslag uitvoert, alleen als de officiële regel hem zelf noemt
const UITVOERDER = {
  Houten: 'Werk en Inkomen Lekstroom (WIL)', Nieuwegein: 'Werk en Inkomen Lekstroom (WIL)',
  'Etten-Leur': 'Werkplein Hart van West-Brabant', Roosendaal: 'Werkplein Hart van West-Brabant',
  Schiedam: 'Stroomopwaarts', Vlaardingen: 'Stroomopwaarts', Middelburg: 'Orionis Walcheren',
};
const veilig = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Alleen wat letterlijk in de regel van deze gemeente staat (scripts/verordening-details.js)
const ANDERS = {
  vanzelf: (n) => ['Soms krijg je het vanzelf', `In ${n} kan de gemeente de toeslag ook geven zonder nieuwe aanvraag. Dat geldt vooral als je al langer bijstand krijgt, of de toeslag al eens kreeg. Krijg je niets? Vraag hem dan gewoon aan.`],
  student: (n, z) => ['Studeer je?', `Dan krijg je de toeslag in ${n} meestal niet. De gemeente verwacht dat je na je studie meer gaat verdienen.${/referte|gedurende|heeft gevolgd|hebben genoten/i.test(z) ? ' Dit geldt ook als je in de jaren vóór je aanvraag studeerde.' : ''}${/tenzij/i.test(z) ? ' Er is een uitzondering als je in die tijd een uitkering had.' : ''}`],
  maatregel: (n) => ['Kreeg je minder uitkering als straf?', `Werd je uitkering verlaagd omdat je je niet aan de afspraken over werk hield? Dat telt in ${n} mee. De gemeente kan de toeslag dan weigeren.`],
  uitschieter: (n) => ['Had je één keer wat meer inkomen?', `Dat hoeft in ${n} geen probleem te zijn. De regel laat een kleine of eenmalige overschrijding toe. Leg bij je aanvraag uit waar het geld vandaan kwam.`],
  aflopend: (n) => ['Verdien je net iets te veel?', `Dan krijg je in ${n} niet meteen niets. Van de toeslag gaat de helft af van wat je boven de grens verdient.`],
  uitzondering: (n) => ['Pakt de regel heel oneerlijk uit?', `${n} mag dan van de regel afwijken. Dat heet de hardheidsclausule. Schrijf bij je aanvraag op waarom jouw situatie anders is.`],
};
function anders(f, naam) {
  const d = DETAILS[f.n] || {};
  const punten = Object.entries(ANDERS).filter(([k]) => d[k]).map(([k, maak]) => [...maak(naam, d[k][1]), d[k]]);
  const bewijs = [...(d.hoogte ? [['Het bedrag', d.hoogte]] : []), ...punten.map(([kop, , b]) => [kop, b])];
  return { d, punten, html: `${punten.length ? `<h2>Waar ${naam} op let</h2>
<ul class="gem-anders">${punten.map(([kop, t]) => `<li><strong>${kop}</strong> ${t}</li>`).join('\n')}</ul>` : ''}
${bewijs.length ? `<details class="gem-bewijs"><summary>Zo staat het in de regel van ${naam}</summary>${bewijs.map(([kop, [art, z]]) => `<p><strong>${kop.replace(/\?$/, '')}${art ? ` (artikel ${art})` : ''}:</strong> <q>${veilig(z)}</q></p>`).join('')}<p class="subtiel">De regel gebruikt ‘gehuwden’ ook voor mensen die samenwonen.</p></details>` : ''}` };
}

/** Hoe doet deze gemeente het in de eigen provincie? Alleen met bedragen van nu. */
function inProvincie(g, naam) {
  const p = Object.keys(PROVINCIES).find((x) => PROVINCIES[x].includes(g));
  const rij = p ? reeks.filter((x) => PROVINCIES[p].includes(x.g)).reverse() : [];
  const plek = rij.findIndex((x) => x.g === g) + 1;
  if (!plek || rij.length < 4) return '';
  const [meest, minst] = [rij[0], rij[rij.length - 1]];
  const gelijk = rij.filter((x) => x.bedrag === rij[plek - 1].bedrag).length > 1;
  return `<p><strong>In ${p}</strong> vonden we ${rij.length} gemeenten met een bedrag van nu. ${plek === 1 ? `${naam} geeft ${gelijk ? 'samen met een andere gemeente ' : ''}het meest aan wie alleen woont.` : plek === rij.length ? `${naam} geeft het minst aan wie alleen woont. Het meest krijg je in ${toonNaam(meest.g)}: ${euro(meest.bedrag)}.` : `${naam} staat voor wie alleen woont op plaats ${plek}. Het meest krijg je in ${toonNaam(meest.g)} (${euro(meest.bedrag)}), het minst in ${toonNaam(minst.g)} (${euro(minst.bedrag)}).`}</p>`;
}

function gemeentePagina(g) {
  const f = FEITEN.gemeenten[g];
  const naam = toonNaam(g);
  const slug = `/gemeente/${slugVan(g)}/`;
  const per = ['alleen', 'ouder', 'samen', ...(f.b[3] !== undefined ? ['samenkind'] : [])].map((w) => [w, bedragVoor(f, w, NORM)]);
  const alleen = per[0][1];
  const top = per.map(([, x]) => x).filter(Boolean).sort((a, b) => b.bedrag - a.bedrag)[0];
  const oud = isOud(f, JAAR);
  const jaar = bedragJaar(f, NORM);
  const regel = lokaalUrl(f.n);
  const themas = themasVan(g);
  const zonder = ALTIJD.filter((id) => id !== 'inkomenstoeslag' && !LOKAAL[g]?.[id]?.length);
  const bereik = alleen.bedrag === top.bedrag ? geld(alleen) : `${geld(alleen)} tot ${euro(top.bedrag)}`;
  const uitleg = f.s === 'euro'
    ? oud ? `Deze bedragen staan in de regel van ${jaar}. De gemeente mag ze elk jaar verhogen. Nu krijg je dus waarschijnlijk meer.` : `Deze bedragen staan in de regel van de gemeente${jaar >= JAAR - 1 ? ` (${jaar})` : ''}.${f.i ? ' De gemeente mag ze elk jaar verhogen.' : ''}`
    : `De gemeente werkt met een percentage van de bijstandsnorm. Wij hebben het uitgerekend met de norm vanaf ${datum(NORM.vanaf)}.`;
  const plek = !oud && midden ? alleen.bedrag > midden * 1.03 ? `Dat is meer dan in de meeste gemeenten. Het midden ligt op ${euro(midden)}.` : alleen.bedrag < midden * 0.97 ? `Dat is minder dan in de meeste gemeenten. Het midden ligt op ${euro(midden)}.` : `Dat is ongeveer evenveel als in de meeste gemeenten. Het midden ligt op ${euro(midden)}.` : '';
  const hash = `#gemeente=${encodeURIComponent(naam)}`;
  const extra = anders(f, naam);
  const hulp = hulpBlok(g, naam);
  const dienst = UITVOERDER[g];
  const samen = dienst ? GROEP.filter((x) => x !== g && UITVOERDER[x] === dienst && JSON.stringify(FEITEN.gemeenten[x].b) === JSON.stringify(f.b)) : [];
  return {
    slug,
    gemeente: g,
    kort: naam,
    kruimel: [['/', 'Home'], ['/individuele-inkomenstoeslag/', 'Individuele inkomenstoeslag'], [slug, naam]],
    // Hoogstens 60 tekens, dan kapt Google hem niet af
    title: naam.length > 9 ? `Inkomenstoeslag ${naam} ${JAAR}: bedrag en regels` : `Individuele inkomenstoeslag ${naam} ${JAAR}: bedrag en regels`,
    description: `In ${naam} krijg je ${bereik} per jaar als je al langer een laag inkomen hebt. Zie de inkomensgrens en hoe je het aanvraagt.`,
    h1: `Inkomenstoeslag in ${naam}`,
    intro: `Leef je al langer van weinig geld? Dan kun je van gemeente ${naam} elk jaar ${bereik} krijgen. Je mag zelf weten waar je het aan uitgeeft.`,
    body: () => `
<section class="helder-blok" aria-labelledby="gp-bedrag">
<h2 id="gp-bedrag">Hoeveel krijg je in ${naam}?</h2>
${tabel(['Je situatie', 'Bedrag per jaar'], per.filter(([, x]) => x).map(([w, x]) => [HUISHOUDENS[w], geld(x)]), `Individuele inkomenstoeslag gemeente ${naam}`)}
<p>${uitleg} ${plek}</p>
${f.k ? '<p><strong>Heb je kinderen?</strong> Dan geldt vaak een ander bedrag. Het hangt af van hoeveel kinderen je hebt of hoe oud ze zijn. Kijk in de officiële regel.</p>' : per[1][1] ? '' : '<p>Voor een ouder die alleen is, staat het bedrag niet duidelijk in de regel. Vraag het na bij de gemeente.</p>'}
<p class="bh-acties"><a class="knop" href="/toeslagenradar/${hash}" data-ev="naar-radar">Bekijk alles waar je recht op hebt</a> <a class="knop-licht" href="${regel}" rel="noopener">Lees de officiële regel</a></p>
</section>
<h2>Wanneer krijg je het?</h2>
${voorwaarden(f, naam)}
<p>Woon je met andere volwassenen in één huis? Dan kan de grens anders zijn.</p>
${extra.html}
<h2>Zo vraag je het aan</h2>
${dienst ? `<p>In ${naam} regel je dit bij <strong>${dienst}</strong>, niet bij de gemeente zelf.${samen.length ? ` Die dienst werkt ook voor ${samen.map((x) => `<a href="/gemeente/${slugVan(x)}/">${toonNaam(x)}</a>`).join(' en ')}. Verhuis je van ${naam} naar ${toonNaam(samen[0])}, dan blijft het bedrag gelijk.` : ''}</p>\n` : ''}<ol>
<li><strong>Zoek op de website van ${dienst || `gemeente ${naam}`}</strong> naar ‘individuele inkomenstoeslag’.${extra.d.formulier ? ' Gebruik het formulier van de gemeente zelf. Dat staat zo in de regel.' : ' Of bel de gemeente en vraag hoe je het aanvraagt.'}</li>
<li><strong>Leg klaar:</strong> je identiteitsbewijs, je loonstroken of uitkeringsspecificaties, en je bankafschriften.</li>
<li><strong>Vraag het elk jaar opnieuw aan.</strong> Het gaat meestal niet vanzelf.</li>
</ol>
<p>Krijg je een afwijzing die niet klopt? <a href="/brief-maken/">Maak met BriefBuddy een bezwaarbrief</a>. Dat kan binnen 6 weken.</p>
${hulp.bijzonder}
${hulp.kwijt}
<h2>Welke hulp geeft ${naam} nog meer?</h2>
<ul class="kansen-raster">${themas.map(([id, t]) => `<li class="kans k-erbij"><h3>${t.naam}</h3><p>${t.uitleg}</p><ul class="gem-regels">${LOKAAL[g][id].map(([titel, nr, sinds]) => `<li><a href="${lokaalUrl(nr)}" rel="noopener">${titel.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</a>${sinds ? ` <span class="subtiel">(sinds ${sinds.slice(0, 4)})</span>` : ''}</li>`).join('')}</ul></li>`).join('\n')}</ul>
${zonder.length ? `<p>Ook ${zonder.map((id) => LOKALE_THEMAS[id].naam.toLowerCase()).join(' en ')} ${zonder.length > 1 ? 'bestaan' : 'bestaat'} in ${naam}, want dat staat in de wet. Wij vonden er geen aparte regel van.</p>` : ''}
<h2>Vergelijk met andere gemeenten</h2>
${tabel(['Gemeente', 'Alleenstaand', 'Samen', 'Inkomensgrens'], [g, ...buren(g)].map((b) => { const h = FEITEN.gemeenten[b]; return [b === g ? naam : `<a href="/gemeente/${slugVan(b)}/">${toonNaam(b)}</a>`, `${kort(bedragVoor(h, 'alleen', NORM))}${isOud(h, JAAR) ? ' ↑' : ''}`, `${kort(bedragVoor(h, 'samen', NORM))}${isOud(h, JAAR) ? ' ↑' : ''}`, `${h.g}%`]; }), 'Bedrag per jaar. ↑ betekent: ouder bedrag, nu waarschijnlijk hoger')}
${inProvincie(g, naam)}
<p><a href="/individuele-inkomenstoeslag/#tabel">Bekijk de bedragen van alle gemeenten</a>, of <a href="/gemeenten-vergelijken/">vergelijk ook de andere hulp</a>.</p>
<p>${icoon('gebruiker', 'klein')} <strong>Vergeet de landelijke toeslagen niet.</strong> <a href="/zorgtoeslag-berekenen/">Zorgtoeslag</a>, <a href="/huurtoeslag-berekenen/">huurtoeslag</a> en <a href="/kindgebonden-budget-berekenen/">kindgebonden budget</a> krijg je hiernaast. Deze inkomenstoeslag telt daarvoor niet mee als inkomen.</p>
${bronregel([[`Regel van gemeente ${naam}, geldig sinds ${datum(f.d)}`, regel], ...(f.gn ? [['Regel met de inkomensgrens', lokaalUrl(f.gn)]] : []), ['Individuele inkomenstoeslag, Rijksoverheid', IIT], ['Bijstandsnorm', NORM.bron], ['Vermogensgrens', RECHT]])}
<p class="subtiel">ToeslagBuddy is niet van de gemeente. De gemeente beslist over je aanvraag.</p>
<details class="gem-werk"><summary>Werk je bij gemeente ${naam}?</summary><p>Klopt hier iets niet meer? <a href="mailto:info@toeslagbuddy.nl?subject=${encodeURIComponent(`Correctie op de pagina over ${toonNaam(g)}`)}">Mail ons de juiste regel</a>, dan passen we hem aan. Jullie mogen de <a href="/voor-organisaties/">toeslagen-snelcheck gratis op de eigen website</a> zetten: één regel code, zonder cookies of advertenties.</p></details>`,
    // Alleen vragen waarop het antwoord per gemeente anders is; de algemene staan op het overzicht
    faq: [
      [`Hoeveel is de individuele inkomenstoeslag in ${naam}?`, `${per.filter(([, x]) => x).map(([w, x]) => `${HUISHOUDENS[w]}: ${geld(x)}`).join('. ')}. Dat is per jaar.`],
      [`Ik verdien € 1.600 netto per maand en woon alleen. Krijg ik het in ${naam}?`, grensVoor(f, false, NORM) >= 1600 ? `Ja, dat kan. De grens in ${naam} ligt op ongeveer ${euro(grensVoor(f, false, NORM))} netto per maand, met vakantiegeld erbij. Je moet ook aan de andere voorwaarden voldoen.` : `Nee. De grens in ${naam} ligt op ongeveer ${euro(grensVoor(f, false, NORM))} netto per maand, met vakantiegeld erbij. Kijk wel of je zorgtoeslag of huurtoeslag krijgt: daarvoor mag je meer verdienen.`],
    ],
  };
}

const naamLink = (g) => (GROEP.includes(g) ? `<a href="/gemeente/${slugVan(g)}/">${toonNaam(g)}</a>` : toonNaam(g));

function overzicht() {
  const alle = Object.entries(FEITEN.gemeenten).filter(([, f]) => f.b).sort((a, b) => toonNaam(a[0]).localeCompare(toonNaam(b[0]), 'nl'));
  const rijen = alle.map(([g, f]) => [naamLink(g), kort(bedragVoor(f, 'alleen', NORM)), kort(bedragVoor(f, 'ouder', NORM)), kort(bedragVoor(f, 'samen', NORM)), f.g ? `${f.g}%` : '–', `<a href="${lokaalUrl(f.n)}" rel="noopener">${bedragJaar(f, NORM)}<span class="skip">, regel van ${toonNaam(g)}</span></a>${isOud(f, JAAR) ? ' <abbr title="Wordt elk jaar aangepast; nu waarschijnlijk hoger">↑</abbr>' : ''}`]);
  return {
    slug: '/individuele-inkomenstoeslag/',
    kort: 'Individuele inkomenstoeslag',
    title: `Individuele inkomenstoeslag ${JAAR}: bedrag per gemeente`,
    description: `Al jaren een laag inkomen? Dan krijg je van je gemeente elk jaar een bedrag. Vergelijk ${alle.length} gemeenten en zie of je onder de inkomensgrens zit.`,
    h1: `Inkomenstoeslag ${JAAR}: bedrag per gemeente`,
    intro: 'Leef je al een paar jaar van weinig geld? Dan kun je van je gemeente elk jaar honderden euro’s krijgen. Veel mensen weten dat niet. Zoek hier jouw gemeente op.',
    script: ['iit-app.js'],
    schemas: [{ '@context': 'https://schema.org', '@type': 'Dataset', name: `Individuele inkomenstoeslag per gemeente ${JAAR}`, description: `Bedragen, inkomensgrenzen en bronnen van de individuele inkomenstoeslag van ${alle.length} Nederlandse gemeenten, gelezen uit de officiële verordeningen.`, inLanguage: 'nl', isAccessibleForFree: true, dateModified: FEITEN.bijgewerkt, spatialCoverage: 'Nederland', creator: { '@type': 'Organization', name: 'ToeslagBuddy', url: 'https://www.toeslagbuddy.nl/' }, distribution: [{ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: 'https://www.toeslagbuddy.nl/data/individuele-inkomenstoeslag.csv' }] }],
    body: () => `
<section class="helder-blok" data-iit aria-labelledby="iit-kop">
<h2 id="iit-kop">Hoeveel krijg jij?</h2>
<form class="bm-app" novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="iit-plaats">Je postcode of gemeente</label><input id="iit-plaats" name="plaats" autocomplete="off" required placeholder="bijv. 3511 AB of Utrecht" aria-describedby="iit-h"><small id="iit-h">De vier cijfers zijn genoeg. Dit blijft op je apparaat.</small></div>
<div class="mb-veld"><label for="iit-wie">Hoe woon je?</label><select id="iit-wie" name="wie">${Object.entries(HUISHOUDENS).map(([w, n]) => `<option value="${w}">${n}</option>`).join('')}</select></div>
</div>
<p><button class="knop" type="submit">Zoek mijn bedrag</button></p>
</form>
<div data-iit-uit aria-live="polite"></div>
<noscript><p>Zonder JavaScript kun je hieronder in de tabel zoeken.</p></noscript>
</section>
<h2>Wat is het?</h2>
<p>De individuele inkomenstoeslag is een bedrag dat je één keer per jaar van je gemeente krijgt. Het is er voor mensen die al langer een laag inkomen hebben. Je mag het vrij besteden en je betaalt het niet terug. Het bestaat in elke gemeente, maar elke gemeente kiest zelf het bedrag en de grens.</p>
<h2>Wanneer krijg je het?</h2>
<ul>
<li>Je bent 21 jaar of ouder en hebt nog geen AOW.</li>
<li>Je inkomen is al langer laag. Meestal drie jaar, soms vijf.</li>
<li>Je inkomen ligt onder de grens van je gemeente. Vaak is dat 100% tot 120% van de bijstandsnorm. In ${JAAR} is 110% ongeveer ${euro(NORM.alleen * 1.1)} netto per maand als je alleen bent, en ${euro(NORM.samen * 1.1)} als je samenwoont.</li>
<li>Je hebt weinig vermogen: hoogstens ${euro(V_ALLEEN)} alleen, of ${euro(V_SAMEN)} met kinderen of samen.</li>
<li>Er is weinig kans dat je binnenkort meer gaat verdienen.</li>
</ul>
<p>Je hoeft geen uitkering te hebben. Ook met een baan of als zzp’er kun je het krijgen.</p>
<h2>Hoe groot zijn de verschillen?</h2>
<p>We lazen de officiële regels die gemeenten publiceren. Bij ${alle.length} gemeenten staat het bedrag er duidelijk in. Dit krijgt iemand die alleen woont per jaar, als we kijken naar bedragen van dit moment:</p>
${spreiding([[`Het minst, in ${toonNaam(laagste.g)}`, laagste.bedrag], ['Het midden', midden], [`Het meest, in ${toonNaam(hoogste.g)}`, hoogste.bedrag]])}
<h2 id="tabel">Alle bedragen per gemeente</h2>
<p>Het bedrag is per jaar. Het teken ± betekent: uitgerekend, want de gemeente noemt een percentage. Een pijltje ↑ betekent: de regel is ouder en het bedrag stijgt elk jaar, dus nu is het waarschijnlijk hoger. Staat jouw gemeente er niet bij? Dan bestaat de toeslag daar wel, maar staat het bedrag niet duidelijk in de regel. Vraag het dan na.</p>
${inklap(tabel(['Gemeente', 'Alleen', 'Alleen met kinderen', 'Samen', 'Inkomensgrens', 'Bedrag van'], rijen, `Gelezen op ${BIJGEWERKT}`, 'gem-tabel'), 'nl', `Bekijk de tabel met ${alle.length} gemeenten`)}
<p>Wil je deze cijfers gebruiken in een artikel of op je eigen website? Dat mag, met een link naar deze pagina. <a href="/data/individuele-inkomenstoeslag.csv" download>Download de tabel voor Excel (CSV)</a>. Journalist? <a href="/pers/">Bekijk de cijfers voor de pers</a>.</p>
${bronregel([['Lokale wet- en regelgeving, overheid.nl', 'https://lokaleregelgeving.overheid.nl/'], ['Individuele inkomenstoeslag, Rijksoverheid', IIT], ['Bijstandsnorm', NORM.bron], ['Vermogensgrens', RECHT]])}`,
    faq: [
      ['Hoe hoog is de individuele inkomenstoeslag?', `Dat verschilt per gemeente. Voor iemand die alleen woont ligt het midden op ${euro(midden)} per jaar. Met kinderen of een partner is het bijna altijd meer.`],
      ['Moet ik een uitkering hebben?', 'Nee. Je kunt het ook krijgen als je werkt of een eigen bedrijf hebt. Je inkomen moet al langer laag zijn.'],
      ['Telt het mee als inkomen voor mijn toeslagen?', 'Nee. De individuele inkomenstoeslag telt niet mee voor je zorgtoeslag, huurtoeslag of kindgebonden budget.'],
      ['Kan het ook na mijn pensioen?', 'Nee, het stopt als je AOW krijgt. Heb je daarna weinig inkomen? Kijk dan of je een aanvulling op je AOW kunt krijgen (AIO), en vraag je gemeente naar bijzondere bijstand.'],
      ['Moet ik het elk jaar opnieuw aanvragen?', 'Meestal wel. Je kunt het één keer per 12 maanden krijgen. Vraag je gemeente of ze het de volgende keer vanzelf uitbetalen.'],
    ],
  };
}

export const gemeentePaginas = [overzicht(), ...GROEP.map(gemeentePagina)];
export const gemeenteLinks = Object.fromEntries(GROEP.map((g) => [g, `/gemeente/${slugVan(g)}/`]));

/** Open gegevens voor journalisten en hulpverleners (puntkomma: opent meteen goed in Excel). */
export function inkomenstoeslagCsv() {
  const cel = (x) => (x === null || x === undefined ? '' : /[;"\n]/.test(String(x)) ? `"${String(x).replace(/"/g, '""')}"` : x);
  const rijen = Object.entries(FEITEN.gemeenten).filter(([, f]) => f.b).map(([g, f]) => [g, ...['alleen', 'ouder', 'samen', 'samenkind'].map((w) => (w === 'samenkind' && f.b[3] === undefined ? '' : bedragVoor(f, w, NORM)?.bedrag)), f.s === 'euro' ? 'bedrag in regel' : 'berekend uit percentage', bedragJaar(f, NORM), f.i ? 'ja' : '', f.g, f.j, lokaalUrl(f.n)]);
  return `\ufeff${[['gemeente', 'alleenstaand', 'alleenstaande ouder', 'samen', 'samen met kinderen', 'soort', 'jaar van bedrag', 'stijgt jaarlijks', 'inkomensgrens (% bijstandsnorm)', 'jaren laag inkomen', 'bron'], ...rijen].map((r) => r.map(cel).join(';')).join('\r\n')}\r\n`;
}
