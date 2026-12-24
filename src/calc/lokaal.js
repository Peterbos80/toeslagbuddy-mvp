// Regelingen van je gemeente. De lijst met geldende regels komt uit de officiële
// regelingenbank van de overheid (lokaleregelgeving.overheid.nl) en wordt
// opgehaald door scripts/lokaal.js. Werkt in Node en in de browser.

export const LOKAAL_BRON = 'https://lokaleregelgeving.overheid.nl/';

// Volgorde = hoe we het tonen. `zoek` is de zoekvraag op de titel van de regel,
// `titel` moet daarna ook echt kloppen (de zoekdienst is ruimer dan wij willen).
export const LOKALE_THEMAS = {
  inkomenstoeslag: {
    naam: 'Individuele inkomenstoeslag',
    uitleg: 'Een bedrag per jaar als je al langer een laag inkomen hebt. Je mag het vrij besteden.',
    voor: 'Vanaf 21 jaar tot je AOW-leeftijd, met al jaren een laag inkomen en weinig vermogen.',
    vraag: 'een individuele inkomenstoeslag',
    zoek: 'dcterms.title any "inkomenstoeslag inkomenstoeslagen"',
    titel: /inkomenstoeslag/i,
  },
  bijzonder: {
    naam: 'Bijzondere bijstand',
    uitleg: 'Voor noodzakelijke kosten die je niet zelf kunt betalen. Denk aan een koelkast, een bril of extra stookkosten door ziekte.',
    voor: 'Ook als je werkt. De gemeente kijkt naar je inkomen, je vermogen en je situatie.',
    vraag: 'bijzondere bijstand',
    zoek: 'dcterms.title adj "bijzondere bijstand"',
    titel: /bijzondere bijstand/i,
  },
  minima: {
    naam: 'Meedoen, stadspas en regelingen voor minima',
    uitleg: 'Bijvoorbeeld een stadspas, een kindpakket, of geld voor sport, cultuur en school.',
    voor: 'Huishoudens met een laag inkomen. De grens verschilt per gemeente.',
    vraag: 'de regelingen voor inwoners met een laag inkomen (zoals een stadspas, kindpakket of meedoenregeling)',
    zoek: 'dcterms.title any "minimabeleid minimaregeling minimaregelingen minima armoedebeleid stadspas kindpakket meedoenregeling participatiefonds declaratieregeling"',
    titel: /minima|armoede|stadspas|kindpakket|meedoen|participatiefonds|declaratiereg/i,
  },
  kwijtschelding: {
    naam: 'Kwijtschelding van gemeentelijke belastingen',
    uitleg: 'Je hoeft de afvalstoffenheffing en soms de rioolheffing (deels) niet te betalen.',
    voor: 'Een laag inkomen en weinig vermogen. Soms regelt een belastingkantoor in de regio dit.',
    vraag: 'kwijtschelding van gemeentelijke belastingen',
    zoek: 'dcterms.title any "kwijtschelding kwijtscheldingsregels kwijtscheldingsbeleid kwijtscheldingsverordening"',
    titel: /kwijtscheld/i,
  },
  energie: {
    naam: 'Hulp bij energiekosten',
    uitleg: 'Een energiefonds, energiecoach of andere hulp om je energierekening te verlagen.',
    voor: 'Verschilt per gemeente. Sommige regels zijn van een eerder jaar: vraag of je nog kunt aanvragen.',
    vraag: 'hulp bij mijn energiekosten (zoals een energiefonds of energiecoach)',
    zoek: 'dcterms.title any "energiearmoede energietoeslag energiefonds energiehulp energiebesparing energiebesparende energiecoach"',
    titel: /energie/i,
  },
  woning: {
    naam: 'Subsidie voor je woning',
    uitleg: 'Subsidie of een lening van je gemeente om je huis te isoleren of te verduurzamen.',
    voor: 'Meestal eigenaren van een koopwoning. Vraag de subsidie aan vóórdat je de klus laat doen.',
    vraag: 'subsidie of een lening voor isolatie en verduurzaming van mijn woning',
    zoek: 'dcterms.title any "isolatie isoleren isolatiemaatregelen woningisolatie duurzaamheidslening verduurzaming verduurzamen"',
    titel: /isol|duurza/i,
  },
  studietoeslag: {
    naam: 'Studietoeslag',
    uitleg: 'Elke maand extra geld als je studeert en door een medische beperking niet kunt bijverdienen.',
    voor: 'Studenten met een structurele medische beperking.',
    vraag: 'de studietoeslag',
    zoek: 'dcterms.title any "studietoeslag"',
    titel: /studietoeslag/i,
  },
  schulden: {
    naam: 'Gratis hulp bij schulden',
    uitleg: 'Elke gemeente helpt gratis bij schulden, ook als je een baan of een koophuis hebt.',
    voor: 'Iedereen vanaf 18 jaar. Hoe eerder je belt, hoe makkelijker het op te lossen is.',
    vraag: 'schuldhulpverlening',
    zoek: 'dcterms.title any "schuldhulpverlening schuldhulp schulddienstverlening"',
    titel: /schuld/i,
  },
};

// Deze drie bestaan in elke gemeente door landelijke wetten (Participatiewet en
// Wet gemeentelijke schuldhulpverlening), ook als we geen eigen regel vinden.
export const ALTIJD = ['inkomenstoeslag', 'bijzonder', 'schulden', 'studietoeslag'];

export const lokaalUrl = (id) => `${LOKAAL_BRON}CVDR${id}`;

const plat = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/['’`]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();

// Andere namen die mensen gebruiken
const BIJNAMEN = { 'den haag': "'s-Gravenhage", 'den bosch': "'s-Hertogenbosch", 'the hague': "'s-Gravenhage", 'adam': 'Amsterdam', 'rdam': 'Rotterdam' };
// Gemeenten die ook een gewoon woord zijn: alleen herkennen na 'gemeente', of na 'in' met een hoofdletter
const DUBBEL = new Set(['best', 'goes', 'epe', 'ede', 'urk', 'laren', 'bergen', 'losser', 'heerde', 'asten', 'buren', 'dalen', 'sluis', 'horst', 'haren', 'soest', 'noordwijk']);

/**
 * Postcode → gemeente, met de tabel van het CBS (data/postcodes.json). De
 * postcode verlaat het apparaat niet. '3511 AB' of alleen '3511' mag allebei.
 */
export function postcodeGemeente(tabel, invoer) {
  const m = String(invoer || '').toUpperCase().replace(/\s+/g, '').match(/^([1-9]\d{3})([A-Z]{2})?$/);
  if (!m) return null;
  const i = (m[2] ? tabel.pc6[m[1] + m[2]] : undefined) ?? tabel.pc4[m[1]];
  return i === undefined ? null : tabel.namen[i];
}
export const lijktPostcode = (invoer) => /^\s*\d/.test(String(invoer || ''));

/** Zoek een gemeente op naam zoals iemand hem intikt. */
export function vindGemeente(namen, invoer) {
  const q = plat(invoer).replace(/^gemeente /, '');
  if (!q) return null;
  const bij = BIJNAMEN[q];
  if (bij && namen.includes(bij)) return bij;
  return namen.find((n) => plat(n) === q) || (q.length >= 4 ? namen.filter((n) => plat(n).startsWith(q)).find((_, i, a) => a.length === 1) || null : null);
}

/** Staat er een gemeente in een vraag? ("ik woon in Utrecht, waar heb ik recht op") */
export function gemeenteIn(namen, vraag) {
  const ruw = ` ${String(vraag || '')} `;
  const t = ` ${plat(vraag)} `;
  for (const [k, v] of Object.entries(BIJNAMEN)) if (k.length > 5 && t.includes(` ${k} `) && namen.includes(v)) return v;
  let beste = null;
  for (const n of namen) {
    const p = plat(n);
    if (!p || !t.includes(` ${p} `)) continue;
    if (DUBBEL.has(p)) {
      const kern = n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (!t.includes(` gemeente ${p} `) && !new RegExp(`\\b(in|uit|te|van)\\s+${kern}\\b`).test(ruw)) continue;
    }
    if (!beste || p.length > plat(beste).length) beste = n;
  }
  return beste;
}

/** Welke soort hulp zoekt iemand? Leeg = alles tonen. */
export function themasIn(vraag) {
  const t = plat(vraag);
  const uit = [];
  if (/inkomenstoeslag/.test(t)) uit.push('inkomenstoeslag');
  if (/bijzondere bijstand|koelkast|wasmachine|bril|bewindvoerder/.test(t)) uit.push('bijzonder');
  if (/stadspas|kindpakket|sport|zwem|minima|meedoen|leergeld|schoolspullen/.test(t)) uit.push('minima');
  if (/kwijtscheld|afvalstoffen|rioolheffing|gemeentelijke belasting|gemeentebelasting/.test(t)) uit.push('kwijtschelding');
  if (/energie|stookkosten|warmte|stadsverwarming|gasrekening|stroom/.test(t)) uit.push('energie');
  if (/isol|verduurza|warmtepomp|zonnepane|woningsubsidie/.test(t)) uit.push('woning');
  if (/studietoeslag|studeer|student/.test(t)) uit.push('studietoeslag');
  if (/schuld|incasso|deurwaarder|achterstand/.test(t)) uit.push('schulden');
  return uit;
}

/** Wat er voor een gemeente te tonen is, in vaste volgorde. */
export function voorGemeente(data, gemeente, themas = []) {
  const g = data?.gemeenten?.[gemeente];
  if (!g) return null;
  const kies = themas.length ? themas : Object.keys(LOKALE_THEMAS);
  return kies.map((id) => ({
    id,
    ...LOKALE_THEMAS[id],
    altijd: ALTIJD.includes(id),
    regels: (g[id] || []).map(([titel, cvdr, sinds]) => ({ titel, url: lokaalUrl(cvdr), sinds })),
  }));
}

/** Korte brief of e-mail aan de gemeente. */
export function vraagAanGemeente(gemeente, themas = []) {
  const wat = (themas.length ? themas : ['inkomenstoeslag', 'bijzonder', 'minima']).map((t) => LOKALE_THEMAS[t]?.vraag).filter(Boolean);
  return [
    `Onderwerp: waar heb ik recht op bij de gemeente${gemeente ? ` ${gemeente}` : ''}?`,
    '',
    'Geachte heer, mevrouw,',
    '',
    `Ik woon in de gemeente ${gemeente || '[naam van je gemeente]'} en heb een laag inkomen. Ik wil graag weten of ik recht heb op:`,
    ...wat.map((w) => `- ${w}`),
    '',
    'Wilt u mij laten weten:',
    '- of ik hiervoor in aanmerking kom, en tot welk inkomen dat kan;',
    '- hoe ik het aanvraag en welke papieren u nodig heeft;',
    '- vóór welke datum ik het moet aanvragen;',
    '- of er nog andere regelingen zijn die bij mijn situatie passen?',
    '',
    'Met vriendelijke groet,',
    '',
    '[je naam]',
    '[je telefoonnummer]',
  ].join('\n');
}
