// Verhalen: herkenbare situaties als kort verhaal. Het is fictie en dat staat bij élk verhaal, in
// één woord, en in de inleiding. Kleiner of verstopt mag niet: artikel 6:193d BW, docs/verhalen.md. We zeggen dus nooit dat een naam 'bekend is bij de redactie' en niemand prijst de site aan.
// De toeslagbedragen komen uit de rekenmotor en gaan in januari vanzelf mee; de regels staan
// met hun bron op de pagina waar elk verhaal naar verwijst.
import { readFileSync } from 'node:fs';
import { allesCheck, euro as euroNl } from '../calc/toeslagen.js';
import { zzpCheck } from '../calc/zzp.js';
import { NIEUWSTE_JAAR as RJ } from '../calc/params-officieel.js';
import { FOTOS, img } from './fotos.js';

const eur = (n) => euroNl(Math.round(n), 0);
const per = (i) => {
  const r = allesCheck({ jaar: RJ, leeftijd: 35, ...i });
  const k = (id, p) => (r[id]?.recht ? r[id][p] : 0);
  const som = (p) => k('zorgtoeslag', p) + k('huurtoeslag', p) + k('kindgebondenBudget', p);
  return { maand: som('perMaand'), jaar: som('perJaar'), zorg: k('zorgtoeslag', 'perMaand'), zorgJaar: k('zorgtoeslag', 'perJaar'), huur: k('huurtoeslag', 'perMaand') };
};

// Elke week komen er twee bij (docs/verhalen.md). Bedragen staan er als {naam.maand} of
// {a.jaar-b.jaar}: ze worden uitgerekend met de invoer onder "reken" en nooit overgetypt.
export const WEEKVERHALEN = JSON.parse(readFileSync(new URL('../../data/verhalen.json', import.meta.url), 'utf8')).verhalen;
const OP_PAGINA = 12; // daarna gaan de oudste naar /verhalen/eerder/

export function vulBedragen(tekst, reken = {}) {
  const uit = Object.fromEntries(Object.entries(reken).map(([naam, invoer]) => [naam, per(invoer)]));
  return tekst.replace(/\{(\w+)\.(\w+)(?:-(\w+)\.(\w+))?(?:\/(\d+))?\}/g, (heel, a, x, b, y, deel) => {
    const een = uit[a]?.[x], twee = b ? uit[b]?.[y] : 0;
    if (!Number.isFinite(een) || !Number.isFinite(twee)) throw new Error(`Verhaal: ${heel} is niet uit te rekenen`);
    return eur(Math.abs(een - twee) / (deel || 1));
  });
}
const weekverhaal = (v) => ({ ...v, tekst: v.tekst.map((t) => vulBedragen(t, v.reken)), gevolg: v.gevolg.map((t) => vulBedragen(t, v.reken)), les: vulBedragen(v.les, v.reken) });

export const LABEL = 'Fictie';

const eerste = () => {
  const nadia = { nu: per({ inkomen: 25000, huurt: true, kaleHuur: 690, leeftijd: 36 }), later: per({ inkomen: 31000, huurt: true, kaleHuur: 690, leeftijd: 36 }) };
  const terug = nadia.nu.jaar - nadia.later.jaar;
  const willem = { nu: per({ inkomen: 27000, aow: true, leeftijd: 74 }), vorig: per({ inkomen: 27000, aow: true, leeftijd: 73, jaar: RJ - 1 }) };
  const joyce = { samen: per({ inkomen: 58000, partner: true, huurt: true, kaleHuur: 760, kinderen: [7, 13], leeftijd: 41 }), alleen: per({ inkomen: 27000, huurt: true, kaleHuur: 760, kinderen: [7, 13], leeftijd: 41 }) };
  const marieke = zzpCheck({ verwachteJaarwinst: 41000, opgegevenInkomen: 23000, urencriterium: true, jaar: RJ, leeftijd: 38, huurt: true, kaleHuur: 720 });
  const sanne = { nu: per({ inkomen: 9500, leeftijd: 20 }), vorig: per({ inkomen: 9500, leeftijd: 19, jaar: RJ - 1 }) };
  const lotte = { alleen: per({ inkomen: 26000, huurt: true, kaleHuur: 640, leeftijd: 27 }), samen: per({ inkomen: 26000, huurt: true, kaleHuur: 640, medebewoners: 1, inkomenMedebewoners: 29000, leeftijd: 27 }) };
  const kwijt = lotte.alleen.huur - lotte.samen.huur;
  return [
    { id: 'nadia', foto: 'terugbetalen-bellen', wie: 'Nadia, 36, werkt in een kinderdagverblijf', kop: 'Een dag extra werken, en toen kwam de brief', gevolg: ['Wat het kostte', `${eur(terug)} ineens terugbetalen`],
      tekst: [
        'Toen een collega stopte, vroeg haar leidinggevende of Nadia een dag erbij wilde. Natuurlijk wilde ze dat. Ze rekende uit wat ze meer zou verdienen en boekte een weekend weg met haar zus. Aan haar toeslag dacht ze geen seconde.',
        `Een jaar later lag de brief op de mat. Nadia had ${eur(31000)} verdiend, en bij Dienst Toeslagen stond nog ${eur(25000)}. Of ze <strong>${eur(terug)}</strong> wilde terugbetalen. ‘Ik heb die brief drie keer gelezen,’ zegt ze tegen haar zus. ‘En daarna heb ik hem onder de fruitschaal gelegd.’`,
        `Daar lag hij bijna drie weken. Toen belde ze toch. Het hoefde niet in één keer: in 24 maanden kwam het neer op ongeveer ${eur(terug / 24)} per maand. ‘Dat kan ik,’ zei ze hardop, terwijl er niemand in de kamer was.`,
      ],
      les: 'Geef meer uren of een ander loon binnen 4 weken door. Moet je toch terugbetalen? Dan mag het in maximaal 24 maanden. Klopt het bedrag niet, dan heb je 6 weken om bezwaar te maken.', link: ['/toeslag-terugbetalen/', 'Zo betaal je in delen terug'] },
    { id: 'willem', foto: 'familie-dochter-vader', wie: 'Willem, 74, met pensioen', kop: '‘Toeslag? Dat is voor mensen die huren’', gevolg: ['Wat hij elk jaar misliep', `${eur(willem.nu.zorgJaar)}`],
      tekst: [
        'Het huis van Willem is al jaren afbetaald. Daar is hij trots op. Dus toen zijn dochter vroeg of hij zorgtoeslag kreeg, keek hij haar bijna beledigd aan. ‘Ik heb een eigen huis, meid. Dat is niet voor mij.’',
        `Ze pakte haar telefoon en vroeg wat hij binnenkreeg. Zijn AOW en een klein pensioen, samen ${eur(27000)} per jaar. Het huis telde niet mee. Er kwam <strong>${eur(willem.nu.zorg)} per maand</strong> uit.`,
        `Willem zei een tijdje niets. ‘En vorig jaar dan?’ Dat kon ook nog: ${eur(willem.vorig.zorgJaar)}. De jaren daarvoor was hij te laat. Hij heeft maar niet uitgerekend hoeveel dat was.`,
      ],
      les: `Een koophuis maakt voor de zorgtoeslag niet uit. Zorgtoeslag over ${RJ - 1} kun je nog aanvragen tot en met 31 december ${RJ}.`, link: ['/toeslagen-mislopen/', 'Kijk of jij toeslag mist'] },
    { id: 'joyce', foto: 'eenouder-telefoon', wie: 'Joyce, 41, moeder van twee kinderen', kop: 'De avond dat ze dacht dat ze moest verhuizen', gevolg: ['Wat het opleverde', `${eur(joyce.alleen.maand - joyce.samen.maand)} per maand meer toeslag`], goed: true,
      tekst: [
        `Toen hij de deur uit was, ging Joyce aan tafel zitten met de rekenmachine van haar dochter van dertien. De huur was ${eur(760)}. Haar loon was ${eur(27000)} bruto per jaar. Ze rekende het drie keer na, en drie keer kwam ze tekort.`,
        `Samen hadden ze alleen kindgebonden budget gekregen, ${eur(joyce.samen.maand)} per maand. Meer zou het ook niet worden, dacht ze. Ze zocht die avond al naar een kleinere woning, met de kinderen slapend boven haar.`,
        `Een vriendin zei: ‘Vraag alles opnieuw aan. Je bent nu alleen, dat is een ander verhaal.’ Dat was het. Zorgtoeslag, huurtoeslag en meer kindgebonden budget: samen <strong>${eur(joyce.alleen.maand)} per maand</strong>. De kinderen konden op hun eigen kamer blijven.`,
      ],
      les: 'Na een scheiding begint je toeslag opnieuw, vanaf de eerste van de maand nadat jullie apart wonen. Was je getrouwd, dan moet de scheiding ook zijn aangevraagd. Het gaat niet vanzelf: je vraagt het zelf aan.', link: ['/uit-elkaar-toeslagen/', 'Reken uit wat je alleen krijgt'] },
    { id: 'marieke', foto: 'zzp-werkplaats', wie: 'Marieke, 38, timmervrouw', kop: 'Haar beste jaar ooit, met een staartje', gevolg: ['Wat het kostte', `${eur(Math.abs(marieke.verschilJaar))} terugbetalen`],
      tekst: [
        `In januari vulde Marieke ${eur(23000)} in. Een voorzichtige schatting, want het jaar ervoor was mager geweest. In maart belde een aannemer met werk voor de hele zomer. In oktober had ze voor het eerst een wachtlijst.`,
        `Ze maakte ${eur(41000)} winst. Ze kocht een betere zaagtafel en ging een week naar zee. Dat haar toeslag nog op die schatting van januari liep, viel haar pas op toen haar boekhouder vroeg: ‘En je huurtoeslag?’`,
        `Na de aftrekposten telde er ${eur(marieke.verwachtInkomen)} mee als inkomen. Ze had <strong>${eur(Math.abs(marieke.verschilJaar))}</strong> te veel gekregen. ‘Ik was blij met mijn beste jaar,’ zegt ze, ‘en ik schaamde me er bijna voor.’`,
      ],
      les: 'Werk je voor jezelf? Kijk dan elk kwartaal of je schatting nog klopt en pas hem meteen aan. Dan wordt je toeslag lager, maar hoef je later niets terug te geven.', link: ['/zzp-toeslagen/', 'Controleer je schatting'] },
    { id: 'fatima', foto: 'mislopen-gang', wie: 'Fatima, 47, werkt in de schoonmaak', kop: 'De aanslag die elk jaar terugkwam', gevolg: ['Wat het opleverde', `${eur(290)} minder betalen, elk jaar opnieuw aan te vragen`], goed: true,
      tekst: [
        `Elk voorjaar hetzelfde. De aanslag van de gemeente, ${eur(450)}, en elk voorjaar leende Fatima een deel van haar broer. Hij deed er nooit moeilijk over. Dat maakte het voor haar juist erger.`,
        'Dit keer zag een buurvrouw de envelop liggen. ‘Heb je kwijtschelding gevraagd?’ Fatima dacht dat dat alleen kon met een uitkering, en zij werkte gewoon. Toch vulde ze het formulier in. Salarisstrook erbij, huur erbij, bankafschrift erbij.',
        `De gemeente rekende uit dat ze ${eur(200)} per jaar kon missen. Daarvan moest ze 80% betalen: <strong>${eur(160)}</strong>. De rest verviel. Die avond belde ze haar broer, deze keer alleen om bij te praten.`,
      ],
      les: 'Kwijtschelding is er ook als je werkt, AOW hebt of een klein eigen bedrijf. Voor welke belastingen het kan, kiest elke gemeente zelf.', link: ['/kwijtschelding-gemeentebelasting/', 'Zoek jouw gemeente op'] },
    { id: 'sanne', foto: 'student-kamer', wie: 'Sanne, 20, studeert verpleegkunde', kop: 'Twee jaar lang ging het over haar hoofd heen', gevolg: ['Wat ze per jaar misliep', `${eur(sanne.nu.zorgJaar)}`],
      tekst: [
        'Op haar achttiende verjaardag kreeg Sanne een fiets, een taart en een eigen zorgverzekering. Over die laatste zei iedereen alleen dat hij duur was. Dat er zorgtoeslag bij hoorde, zei niemand. Of misschien wel, maar dan had ze niet geluisterd.',
        `Twee jaar later zat ze met een klasgenoot in de trein. ‘Hoe betaal jij je verzekering?’ vroeg Sanne. ‘Van mijn toeslag, natuurlijk.’ Het bleef even stil. Met haar bijbaan van ${eur(9500)} per jaar kon Sanne <strong>${eur(sanne.nu.zorg)} per maand</strong> krijgen.`,
        `Vorig jaar kreeg ze alsnog: ${eur(sanne.vorig.zorgJaar)}. Het jaar waarin ze achttien werd, was ze kwijt. Haar broertje wordt in april achttien. Het staat al in haar agenda.`,
      ],
      les: 'Word je 18, dan heb je een eigen zorgverzekering nodig en kun je zorgtoeslag aanvragen. Dat gaat niet vanzelf.', link: ['/toeslagen-student/', 'Dit kun je als student krijgen'] },
    { id: 'ans-en-rob', foto: 'warmte-woonkamer', wie: 'Ans, 63, en Rob, 66, wonen in een flat met stadswarmte', kop: 'Rob wilde wachten, Ans pakte de telefoon', gevolg: ['Wat het opleverde', `geen afsluiting, en een bedrag per maand dat wel lukt`], goed: true,
      tekst: [
        'Ruim achthonderd euro bijbetalen. Rob legde de jaarafrekening weg en zei wat hij altijd zegt: ‘Eerst maar eens even aankijken.’ Ze hadden de thermostaat al op achttien staan. Ans zat met een deken op de bank en vroeg zich af waar ze nog op kon besparen.',
        'Na de eerste herinnering sliep ze slecht. Ze zag zichzelf al zonder verwarming zitten. Dus belde ze, met een blaadje voor haar neus waarop ze had geschreven wat ze wilde zeggen. Ze kwam tot de tweede regel. ‘Zullen we het over twaalf maanden verdelen?’ vroeg de medewerker.',
        'Ans had zich op een gevecht voorbereid. Nu zat ze met een half blaadje over. ‘Zie je wel,’ zei Rob. Daar heeft hij nog een paar dagen over gehoord.',
      ],
      les: 'Bel meteen, ook als je nog niets kunt betalen. Je warmtebedrijf moet een passende regeling aanbieden. Zolang jullie daarover in overleg zijn, mag het je niet afsluiten.', link: ['/warmterekening-niet-betalen/', 'Dit doe je nu, stap voor stap'] },
    { id: 'lotte-en-daan', foto: 'starters-verhuisdozen', wie: 'Lotte, 27, en Daan, 28, gaan samenwonen', kop: 'Samen goedkoper wonen, dachten ze', gevolg: ['Wat het Lotte kostte', `${eur(kwijt)} huurtoeslag per maand`],
      tekst: [
        `Daan sliep toch al vijf nachten per week bij haar. Dus waarom zou hij nog huur betalen voor een kamer waar alleen zijn planten woonden? Ze maakten een rekensom op de achterkant van een pizzadoos. De huur van ${eur(640)} door twee, dat was ${eur(320)} per persoon.`,
        `Wat niet op de pizzadoos stond: Lotte kreeg ${eur(lotte.alleen.huur)} huurtoeslag per maand. Zodra Daan bij haar stond ingeschreven, telde zijn inkomen mee. Van die huurtoeslag bleef ${lotte.samen.huur ? `${eur(lotte.samen.huur)} over` : '<strong>niets</strong> over'}.`,
        kwijt > 320
          ? `Voor Lotte werd wonen dus niet goedkoper, maar ${eur(kwijt - 320)} per maand duurder. Daan spaarde wel zijn hele kamerhuur uit. Ze hebben er één avond ruzie over gehad, en daarna de kosten opnieuw verdeeld. Eerlijker, vinden ze allebei. De planten staan nu in het raam.`
          : 'Het scheelde dus veel minder dan ze dachten. Daan spaarde wel zijn hele kamerhuur uit. Ze hebben er één avond ruzie over gehad, en daarna de kosten opnieuw verdeeld. De planten staan nu in het raam.',
      ],
      les: 'Bij de huurtoeslag telt het inkomen van iedereen die bij je woont mee, ook als jullie geen toeslagpartners zijn. Reken het uit vóór je iemand inschrijft.', link: ['/samenwonen-toeslagen/', 'Reken uit wat samenwonen doet'] },
    { id: 'dennis', foto: 'huurder-brief', wie: 'Dennis, 44, werkt in een magazijn', kop: 'De la waar alle brieven in verdwenen', gevolg: ['Wat het kostte', 'maanden slecht slapen, en kosten boven op elke rekening'],
      tekst: [
        'Het begon met één rekening die even niet uitkwam. Dennis legde hem in de keukenla, voor volgende maand. De volgende maand lag er een tweede bij. Op een gegeven moment ging de la niet meer goed dicht, en nog steeds had hij niets opengemaakt.',
        `Zijn zoon zocht een schaar en vond de stapel. ‘Pap, hier staat incassobureau op.’ Een rekening van ${eur(250)} was ${eur(290)} geworden. De volgende ook. Dennis had altijd gedacht dat hij geen mens was voor schulden. Hij had werk, hij rookte niet, hij ging nooit op vakantie.`,
        'Die zaterdag maakten ze samen alles open, aan de keukentafel, met een pak vla erbij. Acht brieven, vier bedrijven. Het was erg, maar het was minder erg dan hij in zijn hoofd had. Maandag belde hij de gemeente.',
      ],
      les: 'Maak elke brief open op de dag dat hij komt. Snap je hem niet? <a href="/brief-uitleggen/">BriefBuddy legt uit wat erin staat</a>. Je krijgt eerst 14 dagen om zonder extra kosten te betalen. Lukt dat niet, bel dan meteen. Schuldhulp van je gemeente is gratis, en bij Geldfit kun je anoniem bellen: <a href="tel:08008115">0800 8115</a>.', link: ['/brief-incassobureau/', 'Brief van een incassobureau? Zo controleer je hem'] },
    { id: 'karin-en-paul', foto: 'besparen-tafel', wie: 'Karin, 52, en Paul, 55, zoeken geld voor een nieuwe wasmachine', kop: 'De wasmachine zat in het internetabonnement', gevolg: ['Wat het opleverde', eur(18 * 12) + ' per jaar'], goed: true,
      tekst: [
        'De wasmachine maakte een geluid dat volgens Paul wel meeviel en volgens Karin niet. Een nieuwe kostte vierhonderd euro, en die hadden ze niet liggen. ‘Dan gaan we maar eens kijken waar het heen gaat,’ zei Karin. Ze had de bankafschriften al geprint.',
        `Paul vond het onzin, tot hij bij hun internet kwam. Zes jaar hetzelfde abonnement. De korting van het begin was er al vijf jaar af, en niemand had iets gezegd. Ze betaalden ${eur(18)} per maand meer dan een nieuwe klant bij hetzelfde bedrijf.`,
        `Eén telefoontje later was dat opgelost. Het gaat om ${eur(18 * 12)} per jaar, meer dan een halve wasmachine. Paul belt nu elk jaar in januari. Hij noemt het zijn vaste afspraak, en hij zet er koffie bij.`,
      ],
      les: 'Is je eerste contractperiode voorbij? Dan kun je internet en mobiel elke maand opzeggen. Alleen al vragen om een beter aanbod helpt vaak.', link: ['/internet-en-mobiel-besparen/', 'Zo pak je internet en mobiel aan'] },
  ];
};

/** Alle verhalen, nieuwste eerst. */
export const verhalen = () => [...[...WEEKVERHALEN].reverse().sort((a, b) => b.datum.localeCompare(a.datum)).map(weekverhaal), ...eerste()];
const plekVan = (i) => (i < OP_PAGINA ? '/verhalen/' : '/verhalen/eerder/');

const blok = (v, i) => {
  const f = FOTOS.find((x) => x.id === v.foto);
  return `<section class="voorbeelden verhaal" id="${v.id}" aria-labelledby="v-${v.id}">
<h2 id="v-${v.id}">${v.kop}</h2>
<p class="verhaal-wie">${v.wie} <small>${LABEL}</small></p>
${f ? `<div class="verhaal-foto">${img(f, '(max-width: 760px) 92vw, 700px', i > 0)}</div>\n` : ''}${v.tekst.map((t) => `<p>${t}</p>`).join('\n')}
<dl class="verhaal-gevolg"><dt>${v.gevolg[0]}</dt><dd>${v.gevolg[1]}</dd></dl>
<div class="verhaal-les"><h3>${v.goed ? 'Zo regel je dit' : 'Zo was het te voorkomen'}</h3><p>${v.les}</p><p><a href="${v.link[0]}">${v.link[1]}</a></p></div>
</section>`;
};

/** Op de pagina waar het verhaal over gaat: één regel die ernaartoe wijst. */
export const naarVerhaal = (slug) => {
  const l = verhalen(), i = l.findIndex((x) => x.link[0] === slug), v = l[i];
  return v ? `<p class="naar-verhaal">Liever een verhaal? <a href="${plekVan(i)}#${v.id}">${v.kop}</a> <span class="subtiel">(fictie)</span></p>` : '';
};

export const verhalenPagina = {
  slug: '/verhalen/',
  kort: 'Verhalen over geld',
  title: 'Korte verhalen over geld en toeslag: herken je dit?',
  description: 'Korte verhalen over terugbetalen, scheiden, schulden en besparen. De personages zijn fictie, de regels en toeslagbedragen kloppen. Met hoe je het voorkomt.',
  h1: 'Korte verhalen over geld',
  intro: 'Elke week twee nieuwe. De personages zijn fictie. Wat ze meemaken, kan iedereen overkomen, en de regels en toeslagbedragen kloppen.',
  body: () => {
    const l = verhalen().slice(0, OP_PAGINA), ouder = verhalen().length > OP_PAGINA;
    return `<nav class="verhaal-keuze" aria-label="Kies een verhaal"><ul>${l.map((v) => `<li><a href="#${v.id}">${v.kop}</a></li>`).join('')}</ul></nav>
${l.map(blok).join('\n')}
${ouder ? '<p><a href="/verhalen/eerder/">Lees ook de eerdere verhalen</a></p>\n' : ''}<h2 id="jouw-verhaal">Heb jij zelf iets meegemaakt?</h2>
<p>Een echt verhaal helpt anderen het meest. Wil je het vertellen? <a href="/contact/">Stuur ons een bericht</a>. Wij schrijven het op en jij leest het eerst. Het komt alleen op de site als jij ja zegt, en je naam hoeft er niet bij. Stuur nooit je BSN of foto’s van brieven mee.</p>
<h2>Zo zijn deze verhalen gemaakt</h2>
<p>We schreven ze met hulp van AI, op basis van situaties die vaak misgaan. De namen, de gesprekken en de rekeningen zijn verzonnen. Ook de foto’s zijn met AI gemaakt. De toeslagbedragen rekenden we uit met onze eigen rekenhulpen, met de regels van ${RJ}. Bij elk verhaal staat een link naar de pagina met de officiële bron.</p>`;
  },
};

const eerder = {
  slug: '/verhalen/eerder/',
  kort: 'Eerdere verhalen',
  kruimel: [['/', 'Home'], ['/verhalen/', 'Verhalen over geld'], ['/verhalen/eerder/', 'Eerdere verhalen']],
  title: 'Eerdere verhalen over geld en toeslag',
  description: 'Alle eerdere korte verhalen over toeslag, rekeningen en besparen. De personages zijn fictie, de regels en toeslagbedragen kloppen.',
  h1: 'Eerdere verhalen over geld',
  intro: 'De verhalen van de afgelopen tijd. De personages zijn fictie, de regels en toeslagbedragen kloppen.',
  body: () => `${verhalen().slice(OP_PAGINA).map((v) => blok(v, 1)).join('\n')}
<p><a href="/verhalen/">Terug naar de nieuwste verhalen</a></p>`,
};
export const verhalenPaginas = verhalen().length > OP_PAGINA ? [verhalenPagina, eerder] : [verhalenPagina];
