// Vaste regel van de site: je hoort alleen een stem die echt klinkt, nooit een robotstem.
// Dat geldt voor de video's, de ingesproken zinnen en het voorlezen op je eigen apparaat.
// Wie een nieuwe stem toevoegt, zet hem hier pas bij na een luisterproef (docs/ontwerp.md, regel 13).

/** Stemmen waarmee we zelf inspreken. Piper en Chatterbox staan hier met opzet niet bij. */
const INGESPROKEN = /^(voxcpm2|parkiet)-/;
export const isEchteStem = (naam) => INGESPROKEN.test(String(naam || ''));

// Stemmen op het apparaat die als een robot klinken: eSpeak, de compacte stemmen van Apple
// en de oude stemmen van Windows. Een verbeterde of natuurlijke versie mag wel.
const ROBOT = /espeak|e-speak|compact|eloquence|microsoft|robosoft|festival|pico/i;
const GOED = /premium|enhanced|verbeterd|natural|natuurlijk|neural/i;
export function klinktEcht(stem) {
  const naam = `${(stem && stem.name) || ''} ${(stem && stem.voiceURI) || ''}`;
  return GOED.test(naam) || !ROBOT.test(naam);
}
/** Hoger is beter: een verbeterde stem gaat voor. */
const rangVan = (stem) => (GOED.test(`${stem.name || ''} ${stem.voiceURI || ''}`) ? 1 : 0);

/** Kiest een lokale stem voor de taal ('nl-NL' of 'nl'), of null als er geen is. */
export function kiesLokaleStem(voices, lang = 'nl-NL') {
  const taal = String(lang).toLowerCase().replace('_', '-');
  const basis = taal.split('-')[0];
  const lokaal = [...(voices || [])].filter((v) => v && v.localService === true && typeof v.lang === 'string' && klinktEcht(v)).sort((a, b) => rangVan(b) - rangVan(a));
  const code = (v) => v.lang.toLowerCase().replace('_', '-');
  return lokaal.find((v) => code(v) === taal) || lokaal.find((v) => code(v).split('-')[0] === basis) || null;
}
