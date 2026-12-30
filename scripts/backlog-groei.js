// Maakt de commerciële backlog, het risicoregister en de wijzigingen uit docs/groei/backlog.json.
//   node scripts/backlog-groei.js
// De repository is openbaar: geen bezoekcijfers, omzet, leads of namen van organisaties die we benaderen.
import { readFileSync, writeFileSync } from 'node:fs';

const BRON = 'docs/groei/backlog.json';
const STATUS = ['TESTING', 'OPEN', 'BLOCKED', 'DEFERRED', 'DONE'], PRIO = ['P0', 'P1', 'P2', 'P3'];
export const BATCH = ['Commerciële nulmeting', 'Markt- en concurrentieonderzoek', 'Verdienmodel en prijzen', 'Propositie hulpverleners', 'Landingspagina en pilot', 'ToeslagenRadar', 'BriefBuddy', 'Startpagina en navigatie', 'Partnerlinks en vervolgstappen', 'Vindbaarheid', 'Meten', 'Agents', 'Andere verdienmodellen', 'Eindcontrole'];
const VELDEN = ['id', 'prioriteit', 'batch', 'probleem', 'oplossing', 'waarde', 'grond', 'risico', 'acceptatie', 'tests', 'status'];
const cel = (x) => String(Array.isArray(x) ? x.join(', ') : x ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim() || '–';
const tabel = (kop, rijen) => [kop, kop.map(() => '---'), ...rijen].map((r) => `| ${r.map(cel).join(' | ')} |`).join('\n');

export const lees = () => JSON.parse(readFileSync(BRON, 'utf8'));

export function fouten({ items }) {
  const f = [], gezien = new Set();
  for (const i of items) {
    if (gezien.has(i.id)) f.push(`${i.id}: dubbel`);
    gezien.add(i.id);
    for (const v of VELDEN) if (i[v] === undefined || i[v] === '') f.push(`${i.id}: ${v} ontbreekt`);
    if (!STATUS.includes(i.status) || !PRIO.includes(i.prioriteit) || !BATCH[i.batch]) f.push(`${i.id}: status, prioriteit of batch onbekend`);
    if (i.status === 'DONE' && !i.bewijs) f.push(`${i.id}: klaar zonder bewijs`);
    if (['BLOCKED', 'DEFERRED', 'OPEN'].includes(i.status) && !i.reden) f.push(`${i.id}: ${i.status} zonder reden`);
  }
  for (const b of BATCH.keys()) if (!items.some((i) => i.batch === b)) f.push(`batch ${b} heeft geen punt`);
  return f;
}

const kop = (titel, tekst) => `# ${titel}\n\n_Gemaakt met \`node scripts/backlog-groei.js\` uit \`${BRON}\`. Pas de lijst aan, niet dit bestand._\n\n${tekst}\n`;

export function documenten({ items, risicos, changelog }) {
  const tel = (l, s) => l.filter((i) => i.status === s).length;
  const overzicht = tabel(['Batch', 'Onderwerp', 'Punten', ...STATUS], BATCH.map((b, n) => { const l = items.filter((i) => i.batch === n); return [n, b, l.length, ...STATUS.map((s) => tel(l, s) || '–')]; }));
  const punt = (i) => `### ${i.id} · ${i.onderdeel}\n\n${tabel(['Veld', 'Inhoud'], [['Prioriteit, batch, status', `${i.prioriteit}, batch ${i.batch}, ${i.status}`], ['Probleem', i.probleem], ['Oplossing', i.oplossing], ['Verwachte commerciële waarde', i.waarde], ['Bewijs of hypothese', i.grond], ['Bestanden', i.bestanden], ['Afhankelijk van', i.afhankelijkheden], ['Risico', i.risico], ['Acceptatie', i.acceptatie], ['Tests', i.tests], [i.status === 'DONE' ? 'Bewijs' : 'Reden', i.bewijs || i.reden]])}`;
  return {
    'docs/TOESLAGBUDDY_COMMERCIAL_BACKLOG.md': kop('Commerciële backlog van ToeslagBuddy', `Hoort bij de [groeistrategie](TOESLAGBUDDY_GROWTH_STRATEGY.md). De technische backlog staat in [TOESLAGBUDDY_BACKLOG.md](TOESLAGBUDDY_BACKLOG.md).\n\n## Stand per batch\n\n${overzicht}\n\n## Nog niet klaar\n\n${tabel(['ID', 'Prioriteit', 'Onderwerp', 'Status', 'Reden'], items.filter((i) => i.status !== 'DONE').map((i) => [i.id, i.prioriteit, i.onderdeel, i.status, i.reden]))}\n\n## Alle punten\n\n${items.map(punt).join('\n\n')}`),
    'docs/TOESLAGBUDDY_COMMERCIAL_RISK_REGISTER.md': kop('Commercieel risicoregister', tabel(['ID', 'Risico', 'Kans', 'Gevolg', 'Maatregel', 'Status'], risicos.map((r) => [r.id, r.risico, r.kans, r.gevolg, r.maatregel, r.status]))),
    'docs/TOESLAGBUDDY_GROWTH_CHANGELOG.md': kop('Wijzigingen voor groei', tabel(['Datum', 'Onderdeel', 'Wat er veranderde'], changelog.map((c) => [c.datum, c.onderdeel, c.wat]))),
  };
}

if (process.argv[1]?.endsWith('backlog-groei.js')) {
  const d = lees(), f = fouten(d);
  if (f.length) { console.error(f.join('\n')); process.exit(1); }
  for (const [pad, tekst] of Object.entries(documenten(d))) writeFileSync(pad, tekst);
  console.log(`${d.items.length} punten: ${STATUS.map((s) => `${s} ${d.items.filter((i) => i.status === s).length}`).join(', ')}`);
}
