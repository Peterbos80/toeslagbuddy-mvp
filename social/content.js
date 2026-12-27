// Maakt Instagram-posts (carrousels) en een contentkalender. Alle bedragen
// komen rechtstreeks uit de rekenmotor, dus ze kloppen altijd met de site.
import { allesCheck, zorgtoeslag, euro } from '../src/calc/toeslagen.js';
import { HUURTOESLAG, KINDGEBONDEN_BUDGET, KINDEROPVANGTOESLAG } from '../src/calc/params.js';
import { NIEUWSTE_JAAR as JAAR, KGB_JAAR, huurtoeslagParams, kinderopvangParams, kgbParams } from '../src/calc/params-officieel.js';
import { maxInkomen } from '../src/site/tabellen.js';
import { personas } from './personas.js';
import { meningVoorWeek } from './meningen.js';
import { seizoen } from '../src/site/seizoen.js';

// Altijd de bedragen van het nieuwste officiële jaar, net als op de site
const H = huurtoeslagParams(JAAR) || HUURTOESLAG;
const O = kinderopvangParams(JAAR) || KINDEROPVANGTOESLAG;
const K = kgbParams(KGB_JAAR) || KINDGEBONDEN_BUDGET;
const zorgMax = (partner = false) => euro(Math.floor(zorgtoeslag({ inkomen: 0, partner, jaar: JAAR }).perJaar / 12));
const zorgGrens = (partner = false) => euro(Math.round(maxInkomen(zorgtoeslag, { partner, jaar: JAAR }) / 100) * 100);

const NAMEN = {
  zorgtoeslag: 'Zorgtoeslag',
  huurtoeslag: 'Huurtoeslag',
  kindgebondenBudget: 'Kindgebonden budget',
  kinderopvangtoeslag: 'Kinderopvangtoeslag',
  kinderbijslag: 'Kinderbijslag',
};

const bedrag = (r) => (Number.isInteger(r.perMaand) ? euro(r.perMaand) : euro(Math.round(r.perMaand)));

// Carrousel "Zoveel krijgt [persona]" – het sterkste format: concreet en herkenbaar.
// Ronde 2 en 3 van een persona rekenen met een ander inkomen, zodat elke post nieuw is.
const INKOMEN_VARIANT = [1, 1.3, 0.8];

function rekenvoorbeeld(persona, ronde = 0) {
  // Een voorbeeld zonder toeslag helpt niemand: dan rekenen we met een lager inkomen
  const metInkomen = (factor) => ({ ...persona, situatie: { ...persona.situatie, inkomen: Math.round((persona.situatie.inkomen * factor) / 500) * 500 } });
  const heeftRecht = (x) => allesCheck({ ...x.situatie, jaar: JAAR }).totaalPerMaand >= 25;
  const p = [INKOMEN_VARIANT[ronde % INKOMEN_VARIANT.length], 0.9, 0.8].map(metInkomen).find(heeftRecht) || metInkomen(1);
  const haakIndex = ronde;
  const r = allesCheck({ ...p.situatie, jaar: JAAR });
  const regels = Object.keys(NAMEN)
    .filter((k) => r[k] && r[k].recht)
    .map((k) => [`${NAMEN[k]}${r[k].bedragenVan && r[k].bedragenVan !== r[k].jaar ? ` (bedrag ${r[k].bedragenVan})` : ''}`, `${bedrag(r[k])} p/m`]);
  // Het totaal is precies de som van de bedragen die we laten zien (de toeslagdienst rondt per toeslag af)
  const totaal = Object.keys(NAMEN).filter((k) => r[k] && r[k].recht).reduce((som, k) => som + Math.round(r[k].perMaand), 0);
  const situatie = [
    p.situatie.partner ? 'met partner' : 'alleenstaand',
    `inkomen ${euro(p.situatie.inkomen)} per jaar`,
    p.situatie.huurt ? `kale huur ${euro(p.situatie.kaleHuur)}` : 'koopwoning',
    p.situatie.kinderen.length ? `${p.situatie.kinderen.length} kind${p.situatie.kinderen.length > 1 ? 'eren' : ''} (${p.situatie.kinderen.join(' en ')} jaar)` : 'geen kinderen',
  ];
  const haak = p.haakjes[haakIndex % p.haakjes.length];
  return {
    type: 'rekenvoorbeeld',
    persona: p.id,
    slides: [
      { soort: 'haak', titel: haak, sub: 'Swipe voor het rekenvoorbeeld →' },
      { soort: 'persona', titel: `${p.naam}, ${p.leeftijd}`, sub: p.rol, lijst: situatie, label: 'Rekenvoorbeeld · fictief' },
      { soort: 'bedragen', titel: `Hier heeft ${p.naam} recht op in ${JAAR}`, lijst: regels },
      { soort: 'totaal', titel: `${euro(totaal)} per maand`, sub: `Dat is ${euro(totaal * 12)} per jaar` },
      { soort: 'cta', titel: 'Hoeveel is het bij jou?', sub: 'Gratis & anoniem, in 2 minuten', knop: 'toeslagbuddy.nl' },
    ],
    caption: [
      haak,
      '',
      `Rekenvoorbeeld (fictief): ${p.naam}, ${p.leeftijd}, ${p.rol}. ${situatie.join(', ').replace(/^./, (c) => c.toUpperCase())}.`,
      '',
      ...regels.map(([n, b]) => `✅ ${n}: ${b}`),
      `💰 Totaal: ${euro(totaal)} per maand`,
      '',
      'Jouw situatie is anders? Reken het zelf uit via de link in onze bio. Gratis, anoniem, geen DigiD nodig.',
      '',
      'ℹ️ Indicatie, gebaseerd op de officiële rekenregels ' + JAAR + '. ToeslagBuddy is onafhankelijk en geen onderdeel van de Belastingdienst.',
      '',
      [...p.hashtags, '#toeslagen', '#toeslagbuddy', '#geldbesparen'].join(' '),
    ].join('\n'),
  };
}

// Losse feiten: kort, deelbaar, opslaan-waardig.
const feiten = () => [
  {
    id: 'huur-geen-max',
    persona: 'flex',
    slides: [
      { soort: 'haak', titel: `Huur boven ${euro(H.maximaleHuurgrens, 2)}?`, sub: `Sinds 2026 kun je tóch huurtoeslag krijgen` },
      { soort: 'tekst', titel: 'Wat is er veranderd?', lijst: ['Geen maximale huur meer als voorwaarde', `Er wordt gerekend tot ${euro(H.maximaleHuurgrens, 2)}`, 'Servicekosten tellen niet meer mee', 'Volledige toeslag vanaf 21 jaar (was 23)'] },
      { soort: 'cta', titel: 'Check of jij nu wél recht hebt', sub: 'Met de bedragen van ' + JAAR, knop: 'toeslagbuddy.nl' },
    ],
    caption: `Vroeger: huur te hoog = geen huurtoeslag. Sinds 2026 niet meer! 🏠\n\nIs je kale huur hoger dan ${euro(H.maximaleHuurgrens, 2)}? Dan wordt er gerekend alsof je huur ${euro(H.maximaleHuurgrens, 2)} is, en kun je dus tóch huurtoeslag krijgen (als je inkomen en vermogen niet te hoog zijn).\n\nOok nieuw: servicekosten tellen niet meer mee en je krijgt de volledige huurtoeslag al vanaf 21 jaar.\n\n👉 Check je huurtoeslag via de link in bio.\n\n#huurtoeslag #huren #vrijesector #middenhuur #toeslagen #toeslagbuddy`,
  },
  {
    id: 'zorgtoeslag-max',
    persona: 'student',
    slides: [
      { soort: 'haak', titel: `Tot ${zorgMax()} per maand`, sub: 'voor je zorgverzekering' },
      { soort: 'tekst', titel: 'Zorgtoeslag ' + JAAR, lijst: [`Alleen: max. ${zorgMax()} p/m`, `Met partner: max. ${zorgMax(true)} p/m`, `Inkomensgrens: ${zorgGrens()} (alleen)`, `Samen: ${zorgGrens(true)}`] },
      { soort: 'cta', titel: 'Heb jij het al aangevraagd?', sub: 'Reken het uit in 1 minuut', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Verdien je minder dan ${zorgGrens()} per jaar? Dan heb je waarschijnlijk recht op zorgtoeslag. 💚\n\nAlleen: maximaal ${zorgMax()} per maand\nMet toeslagpartner: maximaal ${zorgMax(true)} per maand\n\nStudiefinanciering telt níet mee als inkomen. Over ${JAAR} kun je aanvragen tot en met 31 december ${JAAR + 1}.\n\n👉 Link in bio voor je eigen berekening.\n\n#zorgtoeslag #student #zorgverzekering #geldtips #toeslagbuddy`,
  },
  {
    id: 'alo-kop',
    persona: 'alleenstaande-ouder',
    slides: [
      { soort: 'haak', titel: `${euro(K.alleenstaandeOuderkop)} extra per jaar`, sub: 'voor alleenstaande ouders' },
      { soort: 'tekst', titel: 'De alleenstaande-ouderkop', lijst: ['Komt bovenop het kindgebonden budget', `Maximaal tot een inkomen van ${euro(K.drempelinkomenAlleen)}`, 'Daarboven daalt het geleidelijk', 'Kinderalimentatie telt níet mee als inkomen'] },
      { soort: 'cta', titel: 'Krijg jij het al?', sub: 'Check al je toeslagen in één keer', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Ben je alleenstaande ouder? Dan krijg je bovenop het kindgebonden budget maximaal ${euro(K.alleenstaandeOuderkop)} per jaar extra: de alleenstaande-ouderkop. 💪\n\nGoed om te weten: kinderalimentatie telt niet mee als inkomen, partneralimentatie wel.\n\n👉 Bereken via de link in bio wat jij krijgt – anoniem, je gegevens blijven op je telefoon.\n\n#alleenstaandeouder #kindgebondenbudget #alleenstaandemoeder #alleenstaandevader #toeslagbuddy`,
  },
  {
    id: 'opvang-96',
    persona: 'jong-gezin',
    slides: [
      { soort: 'haak', titel: '96% van je kinderopvang terug?', sub: `Tot ${euro(O.inkomenMaximaalPercentage)} gezamenlijk inkomen` },
      { soort: 'tekst', titel: 'Maximale uurprijs ' + JAAR, lijst: [`Dagopvang: ${euro(O.maxUurprijs.dagopvang, 2)}`, `BSO: ${euro(O.maxUurprijs.bso, 2)}`, `Gastouder: ${euro(O.maxUurprijs.gastouder, 2)}`, 'Hoger? Dat verschil betaal je zelf'] },
      { soort: 'cta', titel: 'Wat kost jouw opvang netto?', sub: 'Reken het uit per kind', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Tot een gezamenlijk inkomen van ${euro(O.inkomenMaximaalPercentage)} krijg je 96% van de maximale uurprijs terug. 👶\n\nMaar let op: is de uurprijs van je opvang hoger dan het maximum (dagopvang ${euro(O.maxUurprijs.dagopvang, 2)}), dan betaal je dat verschil helemaal zelf.\n\n👉 Bereken je netto kosten via de link in bio.\n\n#kinderopvang #kinderopvangtoeslag #jonggezin #werkendeouders #toeslagbuddy`,
  },
  {
    id: 'terugbetalen',
    persona: 'flex',
    slides: [
      { soort: 'haak', titel: 'Nooit meer toeslag terugbetalen', sub: '5 tips die écht helpen' },
      { soort: 'tekst', titel: 'Zo voorkom je het', lijst: ['Geef wijzigingen binnen 4 weken door', 'Schat je inkomen liever iets te hoog', 'Check je voorschot elke januari', 'Let op je vermogen op 1 januari', 'Reken opnieuw als je situatie verandert'] },
      { soort: 'cta', titel: 'Bewaar deze post 📌', sub: 'En reken je toeslag opnieuw uit', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Terugbetalen is het grootste toeslag-schrikbeeld. Zo voorkom je het: 👇\n\n1️⃣ Geef veranderingen binnen 4 weken door\n2️⃣ Schat je inkomen liever iets te hoog – te weinig gekregen krijg je later alsnog\n3️⃣ Check je voorschot elke januari\n4️⃣ Let op je vermogen op 1 januari\n5️⃣ Reken opnieuw als je situatie verandert\n\n📌 Bewaar deze post voor later.\n\n#toeslagen #terugbetalen #geldzaken #flexwerk #toeslagbuddy`,
  },
  {
    id: 'opa-oma',
    persona: 'aow',
    slides: [
      { soort: 'haak', titel: 'Check dit samen met je opa of oma', sub: 'Veel ouderen laten toeslag liggen' },
      { soort: 'tekst', titel: 'Met AOW heb je vaak recht op', lijst: ['Zorgtoeslag', 'Huurtoeslag – met extra vergoeding bij hogere huur', 'AIO-aanvulling bij een onvolledige AOW', 'Kwijtschelding gemeentelijke belastingen'] },
      { soort: 'cta', titel: 'Samen in 2 minuten gecheckt', sub: 'Geen DigiD nodig', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Stuur dit door naar je ouders, opa of oma. ❤️\n\nMet AOW en een klein pensioen heb je vaak recht op zorgtoeslag en huurtoeslag. Heeft iemand in huis de AOW-leeftijd, dan krijg je zelfs extra vergoeding over het deel van de huur boven de aftoppingsgrens.\n\n👉 Doe samen de check via de link in bio. Gratis, anoniem en zonder DigiD.\n\n#aow #pensioen #ouderen #mantelzorg #huurtoeslag #toeslagbuddy`,
  },
  // Plaatjes met bedragen uit de eigen rekenregels (src/site/beelden.js)
  {
    id: 'plaatje-betaaldagen',
    slides: [
      { soort: 'plaatje', titel: 'Alle betaaldagen', bestand: 'betaaldagen-toeslagen' },
      { soort: 'cta', titel: 'Zet ze in je agenda', sub: 'Gratis, zonder account', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Wanneer komt je toeslag binnen? Bewaar dit plaatje. 📅\n\nHet geld is altijd voor de maand erna. Op onze site zet je alle dagen in één keer in je agenda.\n\nToeslagBuddy is onafhankelijk en geen onderdeel van de Belastingdienst.\n\n#toeslagen #zorgtoeslag #huurtoeslag #kindgebondenbudget #toeslagbuddy`,
  },
  {
    id: 'plaatje-inkomen',
    slides: [
      { soort: 'plaatje', titel: 'Toeslag per inkomen', bestand: 'hoeveel-toeslag-per-inkomen' },
      { soort: 'cta', titel: 'Hoeveel is het bij jou?', sub: 'Gratis & anoniem, in 2 minuten', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Hoeveel toeslag hoort bij jouw inkomen? 👀\n\nDit zijn voorbeelden met een kale huur van € 700 en weinig spaargeld. Bij jou kan het anders zijn. Reken het zelf uit via de link in onze bio.\n\nℹ️ Indicatie, met de officiële rekenregels. ToeslagBuddy is onafhankelijk en geen onderdeel van de Belastingdienst.\n\n#toeslagen #huurtoeslag #zorgtoeslag #kindgebondenbudget #toeslagbuddy`,
  },
];

// Seizoenspost: hetzelfde moment als de seizoensbalk op de site (src/site/seizoen.js)
const SEIZOEN_POSTS = {
  '/zorgverzekering-overstappen/': (j) => ({
    id: `seizoen-overstappen-${j}`,
    slides: [
      { soort: 'haak', titel: `Zorgverzekering ${j + 1}: nog tot 31 december overstappen`, sub: 'Swipe voor de 3 stappen →' },
      { soort: 'tekst', titel: 'Zo bespaar je', lijst: ['Kijk wat je aanvullend echt gebruikt', 'Vergelijk de basisverzekering: dekking is overal gelijk', 'Laag inkomen? Vraag naar de gemeentepolis'] },
      { soort: 'tekst', titel: 'Je zorgtoeslag', lijst: ['Loopt gewoon door bij een overstap', 'Hangt af van je inkomen, niet van je verzekeraar', 'Check of je er recht op hebt'] },
      { soort: 'cta', titel: 'Stappenplan in gewone taal', sub: 'Gratis, zonder account', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Overstappen van zorgverzekering kan nog tot en met 31 december. 🩺\n\nDe basisverzekering dekt overal hetzelfde, maar de prijs verschilt flink. En je zorgtoeslag loopt gewoon door: die hangt af van je inkomen, niet van je verzekeraar.\n\n👉 Stappenplan en zorgtoeslag-check via de link in bio.\n\n#zorgverzekering #overstappen #zorgtoeslag #besparen #toeslagbuddy`,
  }),
  '/zorgtoeslag-berekenen/': (j) => ({
    id: `seizoen-voorschot-${j}`,
    slides: [
      { soort: 'haak', titel: `Nieuw jaar: klopt je voorschot voor ${j} nog?`, sub: 'Swipe →' },
      { soort: 'tekst', titel: 'Check het nu', lijst: ['Nieuwe bedragen sinds 1 januari', 'Ander inkomen? Geef het meteen door', 'Te hoog voorschot = later terugbetalen'] },
      { soort: 'cta', titel: 'Vul in wat je nu krijgt', sub: 'Dan zie je meteen of het klopt', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Nieuw jaar, nieuwe bedragen. Klopt je toeslag-voorschot nog? 📅\n\nVul op ToeslagBuddy in wat je nu krijgt. Je ziet meteen of het te hoog of te laag is, en hoeveel dat over het jaar scheelt.\n\n👉 Link in bio. Gratis en anoniem.\n\n#toeslagen #voorschot #zorgtoeslag #huurtoeslag #toeslagbuddy`,
  }),
  '/toeslag-terugbetalen/': (j) => ({
    id: `seizoen-aangifte-${j}`,
    slides: [
      { soort: 'haak', titel: 'Aangifte gedaan? Check dan je toeslag', sub: 'Swipe →' },
      { soort: 'tekst', titel: 'Waarom nu', lijst: ['Je weet nu je echte inkomen', 'Klopt het niet met Mijn toeslagen? Pas het aan', 'Hoe eerder, hoe minder je terugbetaalt'] },
      { soort: 'cta', titel: 'Zo voorkom je terugbetalen', sub: 'Uitleg in gewone taal', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Aangifte inkomstenbelasting gedaan? Dan is dit hét moment om je toeslag te checken. 🧾\n\nKlopt het inkomen in Mijn toeslagen niet meer met je aangifte, pas het dan nu aan. Zo voorkom je dat je straks moet terugbetalen.\n\n👉 Link in bio.\n\n#aangifte #toeslagen #terugbetalen #belastingdienst #toeslagbuddy`,
  }),
  '/toeslagen-aanvragen/': (j) => ({
    id: `seizoen-31december-${j}`,
    slides: [
      { soort: 'haak', titel: `Nog tot en met 31 december: toeslag over ${j - 1} aanvragen`, sub: 'Ook met terugwerkende kracht →' },
      { soort: 'tekst', titel: 'Je krijgt dan alsnog', lijst: ['Zorgtoeslag over het hele jaar', 'Huurtoeslag over het hele jaar', 'Kindgebonden budget over het hele jaar'] },
      { soort: 'cta', titel: 'Check in 2 minuten', sub: 'Gratis, zonder DigiD', knop: 'toeslagbuddy.nl' },
    ],
    caption: `Wist je dat je toeslag over vorig jaar nog kunt aanvragen, tot en met 31 december? 💸\n\nZorgtoeslag, huurtoeslag en kindgebonden budget krijg je dan met terugwerkende kracht over het hele jaar. Veel mensen laten dit geld liggen.\n\n👉 Check in 2 minuten via de link in bio.\n\n#toeslagen #terugwerkendekracht #zorgtoeslag #huurtoeslag #toeslagbuddy`,
  }),
};
export function seizoenPost(datum) {
  const z = seizoen(datum);
  const maak = z && SEIZOEN_POSTS[z.url];
  return maak ? { type: 'seizoen', ...maak(datum.getFullYear()) } : null;
}

// Reel: een van de verticale uitlegvideo's (public/video/uitleg/*-verticaal.mp4)
const VIDEO_TEKST = {
  toeslagen: ['Op welke toeslagen heb jij recht?', '#toeslagen #zorgtoeslag #huurtoeslag'],
  zorgtoeslag: ['Zorgtoeslag in 1 minuut', '#zorgtoeslag #zorgverzekering'],
  zzp: ['Zzp? Voorkom dat je toeslag moet terugbetalen', '#zzp #ondernemen #toeslagen'],
  verpleeghuis: ['Wat kost een verpleeghuis?', '#verpleeghuis #mantelzorg #wlz'],
  'na-overlijden': ['Wat regel je na een overlijden?', '#overlijden #nalatenschap #familie'],
  pro: ['Voor bewindvoerders: alle cliënten in één keer gecheckt', '#bewindvoering #budgetcoach'],
};
export function videoPost(naam, url) {
  const [titel, tags] = VIDEO_TEKST[naam] || [naam, ''];
  return {
    id: `video-${naam}`,
    type: 'video',
    slides: [],
    video: `${url}/video/uitleg/${naam}-verticaal.mp4`,
    afbeeldingen: [`${url}/video/uitleg/${naam}-verticaal.jpg`],
    caption: `${titel} 🎬\n\nUitleg in gewone taal, met ondertitels. Meer weten of het zelf uitrekenen? Link in bio. Gratis en anoniem.\n\nℹ️ ToeslagBuddy is onafhankelijk en geen onderdeel van de overheid.\n\n${tags} #toeslagbuddy`.trim(),
  };
}
export const VIDEOS = Object.keys(VIDEO_TEKST);

/**
 * Doorlopende contentkalender: 4 posts per week om 19:00.
 * ma: rekenvoorbeeld · wo: feit (of seizoenspost) · vr: video (Reel) · za: rekenvoorbeeld.
 * Vanaf 2027 staat er elke week één mening tussen (social/meningen.js): om en om op za en wo.
 * De volgorde loopt rond, dus de kalender stopt nooit. Posts uit
 * social/extra.json (geschreven door de wekelijkse AI-agent) gaan voor op hun datum.
 * @param {string} startDatum YYYY-MM-DD (een maandag)
 * @param {{ van?: string, tot?: string, weken?: number, extra?: object[], url?: string, videos?: string[] }} opties
 */
export function kalender(startDatum, opties = {}) {
  if (typeof opties === 'number') opties = { weken: opties };
  const { extra = [], url = 'https://www.toeslagbuddy.nl', videos = VIDEOS } = opties;
  const start = new Date(`${startDatum}T12:00:00Z`);
  const dagMs = 864e5;
  const van = opties.van ? new Date(`${opties.van}T12:00:00Z`) : start;
  const tot = opties.tot ? new Date(`${opties.tot}T12:00:00Z`) : new Date(start.getTime() + (opties.weken ?? 6) * 7 * dagMs - dagMs);
  const f = feiten();
  const maxRekenvoorbeelden = personas.length * INKOMEN_VARIANT.length;
  const extraOp = new Map(extra.map((e) => [e.datum, e]));
  // Een extra bericht op een dag zonder vast bericht komt er gewoon bij
  const los = extra.filter((e) => ![1, 3, 5, 6].includes(new Date(`${e.datum}T12:00:00Z`).getUTCDay()) && e.datum >= van.toISOString().slice(0, 10) && e.datum <= tot.toISOString().slice(0, 10))
    .map((e) => ({ type: 'extra', ...e, tijd: '19:00' }));
  const posts = [];
  const klaar = () => [...posts, ...los].sort((a, b) => a.datum.localeCompare(b.datum));
  const eersteWeek = Math.max(0, Math.floor((van - start) / (7 * dagMs)));
  for (let w = eersteWeek; ; w++) {
    for (const [dag, soort, n] of [[0, 'persona', 0], [2, 'feit', 0], [4, 'video', 0], [5, 'persona', 1]]) {
      const datum = new Date(start.getTime() + (w * 7 + dag) * dagMs);
      if (datum > tot) return klaar();
      if (datum < van) continue;
      const iso = datum.toISOString().slice(0, 10);
      let post;
      if (extraOp.has(iso)) post = { type: 'extra', ...extraOp.get(iso) };
      else if (iso >= '2027-01-01' && dag === (w % 2 === 0 ? 5 : 2)) post = meningVoorWeek(w);
      else if (soort === 'persona') {
        const pi = (w * 2 + n) % maxRekenvoorbeelden;
        const p = personas[pi % personas.length];
        const ronde = Math.floor(pi / personas.length);
        post = { id: `${p.id}-${ronde + 1}`, ...rekenvoorbeeld(p, ronde) };
      } else if (soort === 'feit') post = (w % 2 === 0 && seizoenPost(datum)) || { type: 'feit', ...f[w % f.length] };
      else if (videos.length) post = videoPost(videos[w % videos.length], url);
      if (post) posts.push({ ...post, datum: iso, tijd: '19:00' });
    }
  }
}
