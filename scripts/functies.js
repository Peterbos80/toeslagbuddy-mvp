// Maakt docs/TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md: elke functie met pagina's, scripts, tests en hoe zeker
// we weten dat hij werkt. Draai na een bouw:  npm run build:test && node scripts/functies.js
//   Niveau 1 code aanwezig, 2 lokaal getest, 3 automatisch getest, 4 extern gekoppeld, 5 in productie actief,
//   6 in productie nagekeken (met datum). Niveau 6 staat hieronder met de hand: alleen wat echt is bekeken.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const FUNCTIES = JSON.parse(readFileSync('data/agents/functies.json', 'utf8')).functies;
const EXTRA = [
  { id: 'start', naam: 'Startpagina met Snelcheck', paginas: ['/'] },
  { id: 'kluis', naam: 'Documentenkluis', paginas: ['/documentenkluis/'] },
  { id: 'herinneringen', naam: 'Herinneringen per e-mail', paginas: ['/herinneringen/', '/afmelden/'], extern: 'Brevo (e-mail)' },
  { id: 'abonnementen', naam: 'Abonnementenoverzicht', paginas: ['/abonnementen-overzicht/'] },
  { id: 'zzp', naam: 'Zzp-check', paginas: ['/zzp-toeslagen/'] },
  { id: 'verhuizen', naam: 'Verhuischecklist', paginas: ['/verhuizen-checklist/'] },
  { id: 'beoordelen', naam: 'Beoordeling geven', paginas: ['/beoordelingen/'], extern: 'Supabase' },
  { id: 'contact', naam: 'Contactformulier', paginas: ['/contact/'], extern: 'Supabase en Brevo' },
  { id: 'engels', naam: 'Engelse pagina’s', paginas: ['/en/*'] },
  { id: 'beheer', naam: 'Beheeroverzicht voor de eigenaar', paginas: ['/beheer/'], extern: 'Supabase' },
];
const EXTERN = { 'brief-maken': 'Cloudflare Workers AI via Supabase, alleen na toestemming', 'vaste-lasten': 'Daisycon (vergelijkers en partnerlinks)', energie: 'Daisycon (vergelijker)', nieuws: 'nieuwsfeeds, elke dag opgehaald', gemeente: 'overheid.nl (verordeningen), automatisch bijgewerkt', gemeentepaginas: 'overheid.nl (verordeningen)' };
const GEZIEN = {
  start: 'twee ingangen en ‘Zo werkt het’ (30-12-2026)', radar: 'eerste vraag in beeld (30-12-2026)', 'brief-uitleggen': 'strafbeschikking met juiste termijn (29-12-2026)',
  helder: 'noodhulp met 113 (30-12-2026)', buddy: 'eerste datum en stappen (30-12-2026)', toeslagen: 'huurtoeslag met huisgenoot en partner (29-12-2026)',
};

const testen = [...readdirSync('test/e2e').map((f) => `test/e2e/${f}`), ...readdirSync('test').filter((f) => f.endsWith('.test.js')).map((f) => `test/${f}`)].map((f) => [f, readFileSync(f, 'utf8')]);
const vouw = (p) => {
  if (!p.endsWith('*')) return existsSync(join('dist', p, 'index.html')) ? [p] : [];
  const map = p.slice(0, -1);
  return [map, ...(existsSync(join('dist', map)) ? readdirSync(join('dist', map), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `${map}${d.name}/`) : [])].filter((x) => existsSync(join('dist', x, 'index.html')));
};
const ALGEMEEN = /^(site|teller|chat|haak|start)$/;

const rijen = [...EXTRA.slice(0, 1), ...FUNCTIES, ...EXTRA.slice(1)].map((f) => {
  const paginas = f.paginas.flatMap(vouw), weg = f.paginas.filter((p) => !vouw(p).length);
  const scripts = [...new Set(paginas.flatMap((p) => [...readFileSync(join('dist', p, 'index.html'), 'utf8').matchAll(/<script[^>]+src="\/js\/([a-z0-9-]+)\.js/g)].map((m) => m[1])))].filter((s) => !ALGEMEEN.test(s));
  const raakt = testen.filter(([, t]) => f.paginas.some((p) => (p === '/' ? /basis \+ '\/'|basis\}\/`/.test(t) : t.includes(p.replace(/\*$/, ''))))).map(([n]) => n);
  const extern = f.extern || EXTERN[f.id] || '', gezien = GEZIEN[f.id];
  const niveau = gezien ? 6 : raakt.length ? 5 : 1;
  return { ...f, paginas, weg, scripts, raakt, extern, gezien, niveau };
});

const kort = (l, n = 3) => (l.length > n ? `${l.slice(0, n).join(', ')} en ${l.length - n} meer` : l.join(', ')) || '–';
const md = `# Overzicht van alle functies

Gemaakt door \`scripts/functies.js\`; niet met de hand aanpassen. ${rijen.length} functies.

Hoe zeker is het dat een functie werkt?

1. code aanwezig · 2. lokaal getest · 3. automatisch getest · 4. extern gekoppeld · 5. in productie actief · 6. in productie nagekeken

Alles met een automatische test staat vanzelf ook in productie: publiceren kan alleen als alle tests slagen. Niveau 6
geven we alleen als het op de echte site is bekeken, met datum. Een extern onderdeel kan ook met geslaagde tests haperen.

| Functie | Pagina’s | Eigen scripts | Automatische tests | Externe koppeling | Niveau | Op de echte site bekeken |
|---|---|---|---|---|---|---|
${rijen.map((r) => `| ${r.naam} | ${r.paginas.length > 3 ? `${r.paginas.length} pagina’s, o.a. ${r.paginas.slice(0, 2).join(', ')}` : r.paginas.join(', ')} | ${kort(r.scripts)} | ${r.raakt.length ? `${r.raakt.length}: ${kort(r.raakt.map((x) => x.replace(/^test\/(e2e\/)?|\.(e2e|test)\.js$/g, '')))}` : '**geen eigen test**'} | ${r.extern || '–'} | ${r.niveau} | ${r.gezien || 'nog niet'} |`).join('\n')}

Zonder eigen test: ${rijen.filter((r) => !r.raakt.length).map((r) => r.naam).join(', ') || 'geen'}. ${rijen.some((r) => r.weg.length) ? `Niet gevonden: ${rijen.flatMap((r) => r.weg).join(', ')}.` : 'Alle genoemde pagina’s bestaan.'}
`;
writeFileSync('docs/TOESLAGBUDDY_FUNCTIONALITY_INVENTORY.md', md);
console.log(`${rijen.length} functies; niveau 6: ${rijen.filter((r) => r.niveau === 6).length}; zonder test: ${rijen.filter((r) => !r.raakt.length).map((r) => r.id).join(', ') || 'geen'}; niet gevonden: ${rijen.flatMap((r) => r.weg).join(', ') || 'geen'}`);
