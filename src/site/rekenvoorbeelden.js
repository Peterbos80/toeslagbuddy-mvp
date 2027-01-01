// Rekenvoorbeelden: herkenbare situaties, doorgerekend door dezelfde rekenmotor als de
// rekenhulpen. Er staat dus nooit een bedrag in de tekst dat niet klopt met de check,
// en in januari gaan de bedragen vanzelf mee.
import { allesCheck, kinderbijslag, kinderopvangtoeslag, euro as euroNl } from '../calc/toeslagen.js';
import { zzpCheck } from '../calc/zzp.js';
import { NIEUWSTE_JAAR as RJ } from '../calc/params-officieel.js';

const W = {
  nl: { zorgtoeslag: 'Zorgtoeslag', huurtoeslag: 'Huurtoeslag', kindgebondenBudget: 'Kindgebonden budget', samen: 'Samen per maand', geen: 'Geen toeslag', kop: (j) => `Rekenvoorbeelden ${j}`, maand: 'per maand', meer: 'meer', minder: 'minder',
    voet: 'Berekend met onze eigen rekenhulpen en de officiële bedragen. De situaties zijn bedacht. Jouw bedrag kan anders zijn.' },
  en: { zorgtoeslag: 'Healthcare allowance', huurtoeslag: 'Rent allowance', kindgebondenBudget: 'Child budget', samen: 'Total per month', geen: 'No allowance', kop: (j) => `Worked examples ${j}`, maand: 'per month', meer: 'more', minder: 'less',
    voet: 'Calculated with our own calculators and the official amounts. The situations are made up. Your amount may differ.' },
};
const TOESLAGEN = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget'];

/**
 * lijst: [{ kop, tekst, invoer, daarna?: (reken) => html }]
 * reken(extra) geeft { r, totaal, verschil } met een gewijzigde invoer.
 */
export function rekenvoorbeelden(lijst, { taal = 'nl', kop, intro = '', alleen = TOESLAGEN, jaar = RJ } = {}) {
  const w = W[taal], euro = (n) => euroNl(Math.round(n), 0, taal);
  const som = (r) => alleen.reduce((s, k) => s + (r[k]?.recht ? r[k].perMaand : 0), 0);
  return `<section class="voorbeelden" aria-labelledby="rv-kop">
<h2 id="rv-kop">${kop || w.kop(jaar)}</h2>
${intro ? `<p>${intro}</p>\n` : ''}${lijst.map((v) => {
    const invoer = { taal, jaar, ...v.invoer }, r = allesCheck(invoer), totaal = som(r);
    const reken = (extra) => { const x = allesCheck({ ...invoer, ...extra }); return { r: x, totaal: som(x), verschil: som(x) - totaal, euro }; };
    const regels = alleen.filter((k) => r[k]?.recht).map((k) => `<li>${w[k]}: <strong>${euro(r[k].perMaand)}</strong></li>`);
    return `<article class="voorbeeld"><h3>${v.kop}</h3><p>${v.tekst}</p>
<ul>${regels.length ? regels.join('') : `<li>${w.geen}</li>`}${regels.length > 1 ? `<li class="voorbeeld-som">${w.samen}: <strong>${euro(totaal)}</strong></li>` : ''}</ul>
${v.daarna ? `<p>${v.daarna(reken, euro, r)}</p>` : ''}</article>`;
  }).join('\n')}
<p class="subtiel">${w.voet}</p>
</section>`;
}

const verschil = (n, euro, taal = 'nl') => (Math.round(n) ? `${euro(Math.abs(n))} ${W[taal].maand} ${n < 0 ? W[taal].minder : W[taal].meer}` : taal === 'en' ? 'the same amount' : 'evenveel als nu');

export const voorStudenten = () => rekenvoorbeelden([
  { kop: 'Op kamers, met een bijbaan', tekst: 'Je bent 20, woont op een kamer met gedeelde keuken en verdient € 9.000 per jaar.', invoer: { inkomen: 9000, leeftijd: 20 },
    daarna: (q) => { const x = q({ inkomen: 32000 }); return `Ga je in september voltijds werken en kom je dat jaar uit op € 32.000? Dan telt dat inkomen voor het hele jaar, ook voor de maanden dat je nog studeerde. Je zorgtoeslag wordt dan ${x.euro(x.r.zorgtoeslag.perMaand)} per maand. Geef het dus meteen door.`; } },
  { kop: 'Een eigen studio', tekst: 'Je bent 22, huurt een studio met eigen keuken en badkamer voor € 640 kaal en verdient € 12.000.', invoer: { inkomen: 12000, huurt: true, kaleHuur: 640, leeftijd: 22 },
    daarna: (q, euro) => `Meer uren werken? Verdien je € 17.000 per jaar, dan krijg je ${verschil(q({ inkomen: 17000 }).verschil, euro)}. Bij € 32.000 krijg je ${verschil(q({ inkomen: 32000 }).verschil, euro)}. De toeslag daalt dus pas bij een hoger inkomen, maar dan wel snel.` },
  { kop: 'Met een huisgenoot in een appartement', tekst: 'Jullie zijn allebei 23, huren samen een appartement voor € 850 kaal en verdienen ieder € 10.000. Jullie zijn geen partners.', invoer: { inkomen: 10000, huurt: true, kaleHuur: 850, leeftijd: 23, medebewoners: 1, inkomenMedebewoners: 10000 },
    daarna: (q, euro) => `Eén van jullie vraagt de huurtoeslag aan, en het inkomen van de ander telt mee. Verdient je huisgenoot € 25.000, dan is de toeslag samen ${verschil(q({ inkomenMedebewoners: 25000 }).verschil, euro)}. Je zorgtoeslag verandert niet: die vraagt ieder voor zichzelf aan.` },
]);

export const voorAlleenstaandeOuders = () => rekenvoorbeelden([
  { kop: 'Eén kind van 4, huurwoning', tekst: 'Je verdient € 24.000 per jaar en huurt voor € 650 kaal.', invoer: { inkomen: 24000, huurt: true, kaleHuur: 650, kinderen: [4], leeftijd: 30 },
    daarna: (q, euro) => `Ga je meer uren werken en verdien je € 29.000? Dan krijg je aan toeslag ${verschil(q({ inkomen: 29000 }).verschil, euro)}. Bij € 36.000 krijg je ${verschil(q({ inkomen: 36000 }).verschil, euro)}. Reken het uit voordat je ja zegt tegen meer uren: de eerste stap kost je weinig, de volgende wel.` },
  { kop: 'Twee kinderen van 8 en 13', tekst: 'Je verdient € 34.000 per jaar en huurt voor € 780 kaal.', invoer: { inkomen: 34000, huurt: true, kaleHuur: 780, kinderen: [8, 13], leeftijd: 40 },
    daarna: (q, euro) => `Voor een kind van 12 jaar of ouder is het kindgebonden budget hoger. Waren je kinderen 8 en 11, dan kreeg je ${verschil(q({ kinderen: [8, 11] }).verschil, euro)}.` },
  { kop: 'Drie kinderen en een koopwoning', tekst: 'Je kinderen zijn 3, 6 en 10. Je verdient € 45.000 en hebt een koopwoning.', invoer: { inkomen: 45000, kinderen: [3, 6, 10], leeftijd: 38 },
    daarna: (q, euro, r) => `Zorgtoeslag krijg je ${r.zorgtoeslag.recht ? 'nog een klein beetje' : 'bij dit inkomen niet meer'} en huurtoeslag alleen als je huurt. Het kindgebonden budget loopt veel langer door. Gaat er iemand bij je wonen met wie je toeslagpartner wordt, dan vervalt de extra toeslag voor alleenstaande ouders. Bij hetzelfde inkomen krijg je dan ${verschil(q({ partner: true }).verschil, euro)}.` },
]);

export const voorOuderen = () => rekenvoorbeelden([
  { kop: 'Alleen, AOW met een pensioen', tekst: 'Je AOW en pensioen zijn samen € 30.000 bruto per jaar. Je huurt voor € 680 kaal.', invoer: { inkomen: 30000, huurt: true, kaleHuur: 680, aow: true, leeftijd: 70 },
    daarna: (q, euro) => `Stijgt je pensioen met € 1.000 per jaar? Dan krijg je aan toeslag ${verschil(q({ inkomen: 31000 }).verschil, euro)}. Had je € 23.000, dan kreeg je ${verschil(q({ inkomen: 23000 }).verschil, euro)}. Geef een verhoging in januari door, dan hoef je niets terug te betalen.` },
  { kop: 'Samen met AOW, hogere huur', tekst: 'Jullie inkomen is samen € 34.000 bruto per jaar. Jullie huren voor € 790 kaal.', invoer: { inkomen: 34000, partner: true, huurt: true, kaleHuur: 790, aow: true, leeftijd: 72 },
    daarna: (q, euro) => `Overlijdt een van jullie of gaat iemand naar een verpleeghuis, dan verandert alles tegelijk: het inkomen, de toeslagen en de grenzen. Blijft er één over met € 22.000 en dezelfde huur, dan is de toeslag ${verschil(q({ partner: false, inkomen: 22000 }).verschil, euro)}.` },
  { kop: 'Alleen in een koopwoning', tekst: 'Je hebt € 30.000 bruto per jaar en een afbetaald huis.', invoer: { inkomen: 30000, aow: true, leeftijd: 75 },
    daarna: () => 'Huurtoeslag krijg je niet met een koophuis. Zorgtoeslag wel: de waarde van je eigen woning telt daarvoor niet mee als vermogen. Juist huiseigenaren vergeten dit vaak.' },
]);

/** Hoe snel loopt de toeslag terug als je meer verdient? */
export function afbouwTabel(tabel, taal = 'nl') {
  const euro = (n) => euroNl(Math.round(n), 0, taal);
  const rij = (i, inkomen) => { const r = allesCheck({ jaar: RJ, leeftijd: 40, huurt: true, kaleHuur: 700, ...i, inkomen }); return ['zorgtoeslag', 'huurtoeslag'].reduce((s, k) => s + (r[k]?.recht ? r[k].perJaar : 0), 0); };
  const inkomens = [20000, 25000, 30000, 35000, 40000];
  const per = (i, a, b) => (rij(i, a) - rij(i, b)) / ((b - a) / 1000);
  return `<section class="voorbeelden"><h2>Hoeveel toeslag verlies je als je meer verdient?</h2>
<p>De grens is niet het hele verhaal. Je toeslag wordt al veel eerder lager. Hier zie je zorgtoeslag en huurtoeslag samen, bij een kale huur van € 700.</p>
${tabel(['Inkomen per jaar', 'Alleen', 'Met partner'], inkomens.map((x) => [euro(x), `${euro(rij({}, x) / 12)} per maand`, `${euro(rij({ partner: true }, x) / 12)} per maand`]), `Toeslag per maand in ${RJ}`)}
<p>Woon je alleen en ga je van € 25.000 naar € 30.000? Dan verlies je van elke € 1.000 extra loon ongeveer ${euro(per({}, 25000, 30000))} aan toeslag. Over je loon betaal je ook nog belasting. Meer werken levert meestal wel iets op, maar vaak minder dan je denkt. <a href="/toetsingsinkomen/">Reken eerst je nieuwe jaarinkomen uit</a> en doe daarna de check.</p>
<h2>Drie dingen die vaak misgaan</h2>
<ul>
<li><strong>Je zit net boven een grens en stopt met zoeken.</strong> Elke toeslag heeft een eigen grens. Te veel inkomen voor zorgtoeslag betekent niet dat je kindgebonden budget ook vervalt. Dat loopt met kinderen veel langer door.</li>
<li><strong>Je vergelijkt je nettoloon met de grens.</strong> Alle bedragen hier zijn bruto per jaar, met vakantiegeld.</li>
<li><strong>Je kijkt maar één keer.</strong> Krijg je minder uren, een kind of een hogere huur, dan kun je ineens wel onder de grens vallen. Kijk dan opnieuw.</li>
</ul>
</section>`;
}

export const voorInkomen = () => {
  const z = (inkomen) => allesCheck({ inkomen, jaar: RJ, leeftijd: 35 }).zorgtoeslag, e = (n) => euroNl(Math.round(n), 0);
  const [a, b1, b2] = [1900 * 12 * 1.08, 2300 * 12 * 1.08, (2300 * 6 + 2700 * 6) * 1.08];
  const c = 2500 * 7 * 1.08 + 1750 * 5 * 1.08;
  const zt = (x) => (z(x).recht ? `${e(z(x).perMaand)} zorgtoeslag per maand` : 'geen zorgtoeslag');
  return `<section class="voorbeelden"><h2>Drie voorbeelden: van maandloon naar jaarinkomen</h2>
<h3>Elke maand hetzelfde loon</h3>
<p>Je verdient € 1.900 bruto per maand. Twaalf maanden is ${e(1900 * 12)}. Daar komt 8% vakantiegeld bij: ${e(1900 * 12 * 0.08)}. Je toetsingsinkomen is dan ongeveer <strong>${e(a)}</strong>. Woon je alleen, dan hoort daar ${zt(a)} bij.</p>
<h3>Loonsverhoging halverwege het jaar</h3>
<p>Tot en met juni verdien je € 2.300, vanaf juli € 2.700. Je rekent niet met je nieuwe loon voor het hele jaar, maar telt beide helften op. Met vakantiegeld is dat ongeveer <strong>${e(b2)}</strong>. Had je niets doorgegeven, dan rekende Dienst Toeslagen door met ${e(b1)}. Je zou dan ${zt(b1)} krijgen, terwijl je recht hebt op ${zt(b2)}. Wat je te veel kreeg, vraagt de dienst later terug.</p>
<h3>Je baan kwijt in augustus</h3>
<p>Je verdiende zeven maanden € 2.500 en krijgt daarna vijf maanden WW van € 1.750. Een uitkering telt gewoon mee. Met vakantiegeld kom je uit op ongeveer <strong>${e(c)}</strong>, en dus op ${zt(c)}. Je inkomen daalt, maar je toeslag stijgt pas als je het doorgeeft.</p>
<h2>Dit gaat het vaakst mis</h2>
<ul>
<li><strong>Netto invullen in plaats van bruto.</strong> Je bankrekening toont netto. De dienst rekent met bruto. Vul je netto in, dan lijkt je inkomen veel lager en krijg je te veel.</li>
<li><strong>Vakantiegeld of een bonus vergeten.</strong> Die tellen mee in het jaar waarin je ze krijgt.</li>
<li><strong>Het inkomen van je partner weglaten.</strong> Ben je toeslagpartners, dan tellen jullie inkomens op, ook als je apart bankiert.</li>
<li><strong>Het oude jaar laten staan.</strong> In januari gaat je toeslag door met een schatting van de dienst. Kijk elk jaar na of die nog klopt.</li>
</ul>
<p class="subtiel">De bedragen zijn berekend voor ${RJ} en afgerond. De situaties zijn bedacht.</p>
</section>`;
};

export const voorKinderbijslag = () => {
  const k = (kinderen) => kinderbijslag({ kinderen, jaar: RJ }), e = (n) => euroNl(n, 2);
  return `<section class="voorbeelden"><h2>Drie gezinnen doorgerekend</h2>
<ul>
<li><strong>Een baby.</strong> Je krijgt ${e(k([0]).perKwartaal)} per kwartaal. Dat is ${e(k([0]).perJaar)} in een heel jaar.</li>
<li><strong>Kinderen van 4 en 7.</strong> Samen ${e(k([4, 7]).perKwartaal)} per kwartaal. Voor de oudste krijg je meer, omdat het bedrag vanaf 6 jaar omhoog gaat.</li>
<li><strong>Kinderen van 8, 12 en 16.</strong> Samen ${e(k([8, 12, 16]).perKwartaal)} per kwartaal, en ${e(k([8, 12, 16]).perJaar)} in een jaar. Het maakt niet uit hoeveel kinderen je hebt: per kind blijft het bedrag gelijk.</li>
</ul>
<p>Van 0 tot 18 jaar telt dit flink op. Met de bedragen van nu krijg je voor één kind in totaal ongeveer ${euroNl(Math.round((k([1]).perJaar * 6 + k([7]).perJaar * 6 + k([13]).perJaar * 6) / 100) * 100, 0)}. Sommige ouders zetten het elk kwartaal apart voor later. Anderen hebben het nodig voor schoenen en school. Allebei mag: de SVB vraagt niet waar je het aan uitgeeft.</p>
<h2>Kinderbijslag of kindgebonden budget?</h2>
<p>Die twee worden vaak door elkaar gehaald. <strong>Kinderbijslag</strong> krijgt iedereen met kinderen, van de SVB, per kwartaal. <strong>Kindgebonden budget</strong> komt van Dienst Toeslagen, per maand, en hangt af van je inkomen. Je kunt ze allebei krijgen. Kinderbijslag vraag je zelf aan na de geboorte. Kindgebonden budget komt soms vanzelf, maar niet altijd. <a href="/kindgebonden-budget-berekenen/">Kijk of je het mist</a>.</p>
</section>`;
};

export const voorZzp = () => {
  const e = (n) => euroNl(Math.round(n), 0);
  const jaar = (winst, opgegeven, extra = {}) => zzpCheck({ verwachteJaarwinst: winst, opgegevenInkomen: opgegeven, urencriterium: true, jaar: RJ, leeftijd: 38, ...extra });
  const a = jaar(30000, 22000), b = jaar(42000, 24000, { huurt: true, kaleHuur: 680, personen: 1 }), c = jaar(18000, 27000, { huurt: true, kaleHuur: 680, personen: 1 });
  return `<section class="voorbeelden"><h2>Drie ondernemers doorgerekend</h2>
<h3>Een gewoon jaar</h3>
<p>Je maakt ${e(30000)} winst en haalt het urencriterium. Na de aftrek en de vrijstelling blijft er ${e(a.verwachtInkomen)} over. Dát is je toetsingsinkomen, niet je winst en zeker niet je omzet. Wie zijn winst invult, geeft te veel op en krijgt misschien te weinig toeslag.</p>
<h3>Een onverwacht goed jaar</h3>
<p>Je gaf in januari ${e(24000)} op, maar je winst wordt ${e(42000)}. Je inkomen komt uit op ${e(b.verwachtInkomen)}. Je huurt alleen, voor € 680 kaal. Zonder wijziging moet je na afloop ongeveer <strong>${e(Math.abs(b.verschilJaar))}</strong> terugbetalen. Geef je het in juli door, dan is ongeveer de helft daarvan nog te voorkomen.</p>
<h3>Een tegenvallend jaar</h3>
<p>Je dacht aan ${e(27000)}, maar je winst is maar ${e(18000)}. Met een inkomen van ${e(c.verwachtInkomen)} loop je ongeveer <strong>${e(c.verschilJaar)}</strong> mis als je niets doorgeeft. Je krijgt dat later alsnog, maar juist nu heb je het nodig.</p>
<p class="subtiel">Berekend voor ${RJ}. De situaties zijn bedacht.</p>
</section>`;
};

export const voorVermogen = () => rekenvoorbeelden([
  { kop: 'Spaargeld voor een huis', tekst: 'Je woont alleen, verdient € 27.000, huurt voor € 690 kaal en hebt € 30.000 gespaard.', invoer: { inkomen: 27000, huurt: true, kaleHuur: 690, vermogen: 30000, leeftijd: 32 },
    daarna: (q, euro) => { const x = q({ vermogen: 45000 }); return `Spaar je door tot € 45.000, dan vervalt je huurtoeslag helemaal: je krijgt ${verschil(x.verschil, euro)}. Je zorgtoeslag blijft, want daar ligt de grens veel hoger. Het gaat om wat je op 1 januari hebt, niet om later in het jaar.`; } },
  { kop: 'Samen een erfenis', tekst: 'Jullie verdienen samen € 38.000, hebben een kind van 9 en huren voor € 750 kaal. Op 1 januari staat er € 70.000 op de rekening.', invoer: { inkomen: 38000, partner: true, huurt: true, kaleHuur: 750, kinderen: [9], vermogen: 70000, leeftijd: 44 },
    daarna: (q, euro) => `Was de erfenis groter en stond er € 90.000, dan kregen jullie ${verschil(q({ vermogen: 90000 }).verschil, euro)}. Ook het spaargeld op naam van je kind telt mee. Schulden mogen er deels af.` },
]);

export const voorLaagInkomen = () => rekenvoorbeelden([
  { kop: 'Alleen, parttime baan', tekst: 'Je verdient € 18.000 per jaar en huurt voor € 600 kaal.', invoer: { inkomen: 18000, huurt: true, kaleHuur: 600, leeftijd: 45 },
    daarna: () => 'Dit zijn alleen de landelijke toeslagen. Vraag je gemeente ook om kwijtschelding van de afvalstoffenheffing. Is je inkomen al jaren laag, kijk dan of je <a href="/individuele-inkomenstoeslag/">elk jaar een extra bedrag</a> krijgt. Dat komt meestal niet vanzelf.' },
  { kop: 'Gezin met twee kinderen', tekst: 'Jullie verdienen samen € 29.000, hebben kinderen van 5 en 14 en huren voor € 720 kaal.', invoer: { inkomen: 29000, partner: true, huurt: true, kaleHuur: 720, kinderen: [5, 14], leeftijd: 41 },
    daarna: () => 'Daarbovenop komt de kinderbijslag. Kijk ook naar hulp voor school en sport: die loopt via je gemeente, het Jeugdfonds of Stichting Leergeld, en niet via je toeslagen.' },
]);

// ── Engels ──
export const enKinderen = () => rekenvoorbeelden([
  { kop: 'Couple with one child', tekst: 'Together you earn €36,000 a year. Your child is 3.', invoer: { inkomen: 36000, partner: true, kinderen: [3], leeftijd: 33 },
    daarna: (q, euro) => `With a second child of 1 you would get ${verschil(q({ kinderen: [3, 1] }).verschil, euro, 'en')}. Check in Mijn toeslagen that your second child is included.` },
  { kop: 'Single parent, two children', tekst: 'You earn €31,000 a year. Your children are 7 and 12.', invoer: { inkomen: 31000, kinderen: [7, 12], leeftijd: 39 },
    daarna: (q, euro) => `A large part of this is the extra amount for single parents. If a partner moves in and becomes your benefits partner, you lose that part. With the same income you would then get ${verschil(q({ partner: true }).verschil, euro, 'en')}.` },
  { kop: 'Higher income', tekst: 'You are a couple earning €70,000 together, with children of 5, 9 and 14.', invoer: { inkomen: 70000, partner: true, kinderen: [5, 9, 14], leeftijd: 42 },
    daarna: () => 'Many expats think they earn too much. With three children the income limit is much higher than people expect, so it is worth checking.' },
], { taal: 'en', alleen: ['kindgebondenBudget'] });

export const enInkomen = () => {
  const e = (n) => euroNl(Math.round(n), 0, 'en'), z = (inkomen) => allesCheck({ inkomen, jaar: RJ, leeftijd: 30, taal: 'en' }).zorgtoeslag;
  const zt = (x) => (z(x).recht ? `${e(z(x).perMaand)} healthcare allowance per month` : 'no healthcare allowance');
  const [a, b] = [2400 * 12 * 1.08, 3000 * 5 * 1.08];
  return `<section class="voorbeelden"><h2>Two examples</h2>
<h3>A full year at the same salary</h3>
<p>You earn €2,400 gross per month. Twelve months is ${e(2400 * 12)}. Add 8% holiday allowance and you get about <strong>${e(a)}</strong>. If you live alone, that means ${zt(a)}.</p>
<h3>You arrived in the Netherlands in August</h3>
<p>You earn €3,000 gross per month from August to December. That is about <strong>${e(b)}</strong> including holiday allowance. Income you had abroad earlier in the year can also count, so do not assume that only your Dutch salary matters. Ask Dienst Toeslagen if you are not sure, and keep your foreign payslips.</p>
<h2>Common mistakes</h2>
<ul>
<li><strong>Using your net salary.</strong> The amount on your bank account is net. Allowances are based on gross income.</li>
<li><strong>Forgetting the holiday allowance or a bonus.</strong> They count in the year you receive them.</li>
<li><strong>Leaving out your partner.</strong> If you are benefits partners, both incomes count.</li>
<li><strong>Not updating after a raise.</strong> You then receive too much and have to pay it back later.</li>
</ul>
</section>`;
};

export const enKinderbijslag = () => {
  const k = (kinderen) => kinderbijslag({ kinderen, jaar: RJ }), e = (n) => euroNl(n, 2, 'en');
  return `<section class="voorbeelden"><h2>Examples</h2>
<ul>
<li><strong>One baby:</strong> ${e(k([0]).perKwartaal)} per quarter, or ${e(k([0]).perJaar)} per year.</li>
<li><strong>Children of 4 and 7:</strong> ${e(k([4, 7]).perKwartaal)} per quarter. The amount goes up when a child turns 6, and again at 12.</li>
<li><strong>Children of 8, 12 and 16:</strong> ${e(k([8, 12, 16]).perKwartaal)} per quarter.</li>
</ul>
<h2>Child benefit or child budget?</h2>
<p>People often mix these up. <strong>Child benefit</strong> (kinderbijslag) is for every family, whatever you earn. The SVB pays it every quarter. <strong>Child budget</strong> (kindgebonden budget) depends on your income. Dienst Toeslagen pays it every month. You can receive both. <a href="/en/child-budget/">Check your child budget</a>.</p>
</section>`;
};

export const enOpvang = () => {
  const e = (n) => euroNl(Math.round(n), 0, 'en');
  const op = (inkomen, kinderen) => kinderopvangtoeslag({ inkomen, kinderen, taal: 'en', jaar: RJ });
  const dag = { soort: 'dagopvang', uren: 88, uurprijs: 11 }, bso = { soort: 'bso', uren: 40, uurprijs: 9.5 };
  const regel = (kop, r, kosten) => `<li><strong>${kop}</strong> The childcare costs ${e(kosten)} per month. You get about ${e(r.perMaand)} back, so you pay about ${e(kosten - r.perMaand)} yourself.</li>`;
  return `<section class="voorbeelden"><h2>Examples</h2>
<ul>
${regel('One child, two days a week at daycare, income €45,000.', op(45000, [dag]), 88 * 11)}
${regel('The same daycare, income €90,000.', op(90000, [dag]), 88 * 11)}
${regel('Daycare for one child and after-school care for another, income €60,000.', op(60000, [dag, bso]), 88 * 11 + 40 * 9.5)}
</ul>
<p>We used €11 per hour for daycare and €9.50 for after-school care. If your childcare charges more than the official maximum hourly rate, you pay the difference yourself. That is why two families with the same income can have very different costs. Ask for the hourly rate before you sign.</p>
</section>`;
};
