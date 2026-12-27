// BriefBuddy: spreekt iemands eigen verhaal zichzelf tegen? We stellen alleen een vraag,
// we veranderen niets. Alles gebeurt op het apparaat. Liever een keer niets zeggen dan
// iemand onnodig laten twijfelen: bij woorden als 'maar', 'niet' of 'eerst' zwijgen we.
import { datumsIn, bedragenIn } from './brieflezer.js';

const euro = (n) => `€ ${n.toLocaleString('nl-NL', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
const datum = (iso) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });

const DAGEN = { januari: 31, februari: 29, maart: 31, april: 30, mei: 31, juni: 30, juli: 31, augustus: 31, september: 30, oktober: 31, november: 30, december: 31 };
const GEBEURD = [
  ['betaald', /\bbetaald\b|\bovergemaakt\b/i],
  ['verhuisd', /\bverhuisd\b/i],
  ['opgezegd', /\bopgezegd\b/i],
  ['ontvangen', /\bontvangen\b|\bgekregen\b/i],
];
const BEDRAG_VAN = [
  ['je huur', /\bhuur\b(?!toeslag)/i],
  ['je inkomen', /\binkomen\b/i],
  ['de rekening', /\brekening\b|\bfactuur\b/i],
  ['de boete', /\bboete\b/i],
  ['je schuld', /\bschuld\b/i],
];
// Dan noemt iemand met opzet twee bedragen of twee momenten
const VERSCHIL = /\bmaar\b|\bniet\b|\bgeen\b|\beerst\b|\bdaarna\b|\blater\b|\bnieuwe?\b|\boude?\b|\bwas\b|\bwerd\b|\bin plaats van\b|\bvolgens\b|\bverhoogd?\b|\bverlaagd?\b|\bjullie\b|\buw?\b|\bnog een\b|\bopnieuw\b|\bweer\b|\btermijn\w*|\bdeel\b|\brest\b|\btot\b|\bper\b|\bplus\b/i;

/** Geeft hoogstens twee vragen terug, of een lege lijst. */
export function tegenspraak(verhaal, nu = new Date()) {
  const t = String(verhaal || '');
  const uit = [];
  const vandaag = `${nu.getFullYear()}-${String(nu.getMonth() + 1).padStart(2, '0')}-${String(nu.getDate()).padStart(2, '0')}`;

  for (const m of t.matchAll(new RegExp(`\\b(\\d{1,2})\\s+(${Object.keys(DAGEN).join('|')})\\b`, 'gi'))) {
    if (Number(m[1]) > DAGEN[m[2].toLowerCase()] || Number(m[1]) === 0) uit.push(`${m[1]} ${m[2].toLowerCase()} bestaat niet. Welke datum bedoel je?`);
  }

  // Zin voor zin, zodat een datum bij de juiste gebeurtenis hoort. 'nr. 4' of '4.500' breekt een zin niet.
  const zinnen = t.split(/[!?\n;]+|\.(?=\s+[A-Z]|\s*$)/).map((z) => z.trim()).filter(Boolean);
  const vrij = !VERSCHIL.test(t);
  for (const [woord, re] of GEBEURD) {
    const data = zinnen.filter((z) => re.test(z)).flatMap((z) => (datumsIn(z).length === 1 ? datumsIn(z).map((d) => d.iso) : []));
    const later = data.find((d) => d > vandaag);
    if (later) uit.push(`Je schrijft dat je iets hebt ${woord} op ${datum(later)}. Die datum moet nog komen. Klopt het jaartal?`);
    const anders = [...new Set(data)];
    if (vrij && !later && anders.length > 1) uit.push(`Je noemt twee datums bij ‘${woord}’: ${datum(anders[0])} en ${datum(anders[1])}. Klopt dat?`);
  }
  if (vrij) for (const [wat, re] of BEDRAG_VAN) {
    const b = [...new Set(zinnen.filter((z) => re.test(z) && bedragenIn(z).length === 1).map((z) => bedragenIn(z)[0].bedrag))];
    if (b.length > 1) uit.push(`Je noemt twee bedragen voor ${wat}: ${euro(b[0])} en ${euro(b[1])}. Klopt dat?`);
  }
  return [...new Set(uit)].slice(0, 2);
}
