// Maakt de centrale documenten uit de losse lijsten in docs/optimalisatie/*.json:
//   docs/TOESLAGBUDDY_BACKLOG.md, _CHANGELOG.md, _TESTREPORT.md en _RISKREGISTER.md
//   node scripts/backlog.js            schrijf de documenten
//   node scripts/backlog.js --controle alleen nakijken (fout = afsluitcode 1)
// De repository is openbaar: geen bezoekcijfers, omzet, leads, namen of open zwakke plekken in deze lijsten.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';

const MAP = 'docs/optimalisatie';
const STATUS = ['IN_PROGRESS', 'TESTING', 'OPEN', 'BLOCKED', 'DEFERRED', 'DONE'], PRIO = ['P0', 'P1', 'P2', 'P3'];
const BATCH = ['Inventarisatie en nulmeting', 'Inhoudelijke betrouwbaarheid', 'Navigatie', 'Startpagina', 'ToeslagenRadar', 'BriefBuddy', 'Mijn Buddy en Helder', 'Aanvullende producten en doelgroepen', 'SEO en content', 'Conversie en meten', 'Toegankelijkheid en vormgeving', 'Techniek en beveiliging', 'Integrale eindcontrole'];
const cel = (x) => String(Array.isArray(x) ? x.join(', ') : x ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ').trim() || '–';
const rij = (l) => `| ${l.map(cel).join(' | ')} |`;
const tabel = (kop, rijen) => [rij(kop), `|${kop.map(() => '---').join('|')}|`, ...rijen.map(rij)].join('\n');

export function lees(map = MAP) {
  const lijsten = readdirSync(map).filter((f) => f.endsWith('.json') && f !== 'nulmeting.json').sort().map((f) => ({ bron: f.replace('.json', ''), ...JSON.parse(readFileSync(`${map}/${f}`, 'utf8')) }));
  const alles = (k) => lijsten.flatMap((l) => (l[k] || []).map((x) => ({ bron: l.bron, ...x })));
  return { lijsten, items: alles('items'), changelog: alles('changelog'), tests: alles('tests'), risicos: alles('risicos'), scores: alles('scores') };
}

/** Wat er niet klopt aan de lijsten zelf. */
export function fouten({ items }) {
  const f = [], gezien = new Set();
  for (const i of items) {
    const w = `${i.bron} ${i.id}`;
    if (!i.id || gezien.has(i.id)) f.push(`${w}: id ontbreekt of is dubbel`);
    gezien.add(i.id);
    if (!PRIO.includes(i.prioriteit)) f.push(`${w}: prioriteit ${i.prioriteit}`);
    if (!STATUS.includes(i.status)) f.push(`${w}: status ${i.status}`);
    if (!(Number(i.batch) >= 0 && Number(i.batch) <= 12)) f.push(`${w}: batch ${i.batch}`);
    if (i.status === 'DONE' && !i.bewijs && !i.tests) f.push(`${w}: DONE zonder bewijs`);
    if (['BLOCKED', 'DEFERRED', 'OPEN'].includes(i.status) && !i.reden) f.push(`${w}: ${i.status} zonder reden`);
    for (const k of ['probleem', 'oplossing', 'acceptatie']) if (!i[k]) f.push(`${w}: ${k} ontbreekt`);
  }
  return f;
}

const tel = (l, k) => l.reduce((a, x) => ({ ...a, [x[k]]: (a[x[k]] || 0) + 1 }), {});
const KOP = (titel, tekst) => `# ${titel}\n\n_Gemaakt met \`node scripts/backlog.js\` uit \`${MAP}/*.json\`. Pas de lijsten aan, niet dit bestand._\n\n${tekst}\n`;

export function documenten(d) {
  const { items } = d, op = (a, b) => PRIO.indexOf(a.prioriteit) - PRIO.indexOf(b.prioriteit) || STATUS.indexOf(a.status) - STATUS.indexOf(b.status) || String(a.id).localeCompare(String(b.id));
  const s = tel(items, 'status');
  const overzicht = tabel(['Prioriteit', 'Totaal', ...STATUS], PRIO.map((p) => { const l = items.filter((i) => i.prioriteit === p), t = tel(l, 'status'); return [p, l.length, ...STATUS.map((x) => t[x] || 0)]; }).concat([['**Totaal**', items.length, ...STATUS.map((x) => s[x] || 0)]]));
  const nog = items.filter((i) => i.status !== 'DONE').sort(op);
  const backlog = KOP('Centrale backlog van ToeslagBuddy', `Deze lijst is leidend. Oudere besluiten en geschiedenis staan in [backlog.md](backlog.md).

## Stand

${overzicht}

## Waar elk hoofdstuk van de opdracht is gepland

${tabel(['Hoofdstuk', 'Onderwerp', 'Punten'], d.lijsten.flatMap((l) => l.dekking || []))}

## Nog niet klaar

${nog.length ? tabel(['ID', 'Prio', 'Batch', 'Onderdeel', 'Probleem', 'Oplossing', 'Status', 'Reden'], nog.map((i) => [i.id, i.prioriteit, i.batch, i.onderdeel, i.probleem, i.oplossing, i.status, i.reden])) : 'Niets.'}

${BATCH.map((naam, n) => { const l = items.filter((i) => Number(i.batch) === n).sort(op); return l.length ? `## Batch ${n}: ${naam}\n\n${tabel(['ID', 'Prio', 'Onderdeel', 'Probleem', 'Oplossing', 'Bestanden', 'Afhankelijk van', 'Risico', 'Goed als', 'Tests', 'Status', 'Commit'], l.map((i) => [i.id, i.prioriteit, i.onderdeel, i.probleem, i.oplossing, i.bestanden, i.afhankelijkheden, i.risico, i.acceptatie, i.tests || i.bewijs, i.status, i.commit]))}\n` : ''; }).filter(Boolean).join('\n')}`);
  const perBron = (l, f) => [...new Set(l.map((x) => x.bron))].map((b) => `## ${d.lijsten.find((x) => x.bron === b)?.onderdeel || b}\n\n${f(l.filter((x) => x.bron === b))}\n`).join('\n');
  return {
    'docs/TOESLAGBUDDY_BACKLOG.md': backlog,
    'docs/TOESLAGBUDDY_CHANGELOG.md': KOP('Wijzigingen in de optimalisatie van 2027', perBron(d.changelog, (l) => tabel(['Wat', 'Waarom', 'Bestanden', 'Commit'], l.map((c) => [c.wat, c.waarom, c.bestanden, c.commit])))),
    'docs/TOESLAGBUDDY_TESTREPORT.md': KOP('Testrapport van de optimalisatie van 2027', `Soorten: **automatisch** (draait bij elke publicatie), **lokaal** (met de hand of met een los script), **productie (alleen lezen)** en **extern** (bij een officiële bron of dienst nagekeken).\n\n${perBron(d.tests, (l) => tabel(['Wat', 'Soort', 'Opdracht', 'Uitkomst', 'Toelichting'], l.map((t) => [t.wat, t.soort, t.commando ? `\`${t.commando}\`` : '', t.uitkomst, t.toelichting])))}`),
    'docs/TOESLAGBUDDY_RISKREGISTER.md': KOP('Risicoregister', `Open zwakke plekken in de beveiliging staan hier bewust niet: de repository is openbaar. Melden: zie [beveiligingsbeleid.md](beveiligingsbeleid.md).\n\n${tabel(['Risico', 'Kans', 'Gevolg', 'Maatregel', 'Status', 'Onderdeel'], [...d.risicos].sort((a, b) => (a.status === 'open' ? 0 : 1) - (b.status === 'open' ? 0 : 1)).map((r) => [r.risico, r.kans, r.gevolg, r.maatregel, r.status, d.lijsten.find((x) => x.bron === r.bron)?.onderdeel || r.bron]))}`),
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const d = lees(), f = fouten(d);
  f.forEach((x) => console.log(`✗ ${x}`));
  for (const i of d.items.filter((x) => x.commit)) for (const c of String(i.commit).match(/\b[0-9a-f]{7,40}\b/g) || []) { try { execSync(`git merge-base --is-ancestor ${c} HEAD`, { stdio: 'ignore' }); } catch { console.log(`✗ ${i.id}: commit ${c} zit niet in deze branch`); f.push(i.id); } }
  if (!process.argv.includes('--controle')) for (const [p, t] of Object.entries(documenten(d))) writeFileSync(p, t);
  console.log(`${d.items.length} punten:`, JSON.stringify(tel(d.items, 'status')), JSON.stringify(tel(d.items, 'prioriteit')));
  if (process.argv.includes('--controle') && f.length) process.exit(1);
}
