// Lichte codecontrole zonder extra pakket: npm run lint (draait ook mee in npm test).
//   1. syntax: elk eigen bestand door `node --check`
//   2. imports: bestaat het bestand, en exporteert het die naam? Een verkeerde naam
//      legt in de browser de hele pagina plat, terwijl de bouw gewoon slaagt.
//   3. ongebruikt: ingevoerde of gemaakte namen die nergens meer voorkomen
//   4. browsercode: niets wat oudere telefoons niet kennen (.at(), lookbehind)
// Typecontrole (tsc) draait bewust niet mee: zonder typebestanden geeft die vooral
// meldingen over de vorm van objecten, en het pakket is groter dan de hele site.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { cpus } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const MAPPEN = ['public/js', 'src', 'agents', 'scripts', 'social', 'supabase', 'test'];
const LOS = ['build.js', 'serve.js', 'site.config.js'];
const OVERSLAAN = /(^|\/)(vendor|node_modules|output|code)(\/|$)/;
// Deze mappen komen bij het bouwen samen in dist/js (build.js)
const PLAT = ['public/js', 'src/calc', 'src/i18n', 'src/deals', 'src/familie'];

function bestanden(map, uit = []) {
  for (const naam of readdirSync(join(ROOT, map))) {
    const pad = `${map}/${naam}`;
    if (OVERSLAAN.test(pad)) continue;
    if (statSync(join(ROOT, pad)).isDirectory()) bestanden(pad, uit);
    else if (/\.m?js$/.test(naam)) uit.push(pad);
  }
  return uit;
}
export const eigenBestanden = () => [...LOS, ...MAPPEN.filter((m) => existsSync(join(ROOT, m))).flatMap((m) => bestanden(m))];

// Commentaar eruit (regels die met // of * beginnen en blokken); teksten blijven staan
export const zonderCommentaar = (code) => code.replace(/^\s*\/\/.*$/gm, '').replace(/^\s*\/\*[\s\S]*?\*\/\s*$/gm, '').replace(/([;,{})\]])\s+\/\/ .*$/gm, '$1');

const IMPORT = /^import\s+([^'"]*?)\s*from\s*['"]([^'"]+)['"]/gm;
const EXPORT = /^export\s+(?:async\s+)?(?:const|let|var|function\*?|class)\s+([\w$]+)/gm;
const EXPORT_LIJST = /^export\s*\{([^}]*)\}/gm;

/** Wat een bestand exporteert; null als dat niet uit de tekst te halen is (export * from). */
export function exports(code) {
  if (/^export\s*\*/m.test(code)) return null;
  const uit = new Set([...code.matchAll(EXPORT)].map((m) => m[1]));
  for (const m of code.matchAll(/^export\s+(?:const|let)\s*\{([^}]*)\}\s*=/gm)) for (const n of m[1].split(',')) uit.add(n.split(':').pop().trim());
  for (const m of code.matchAll(EXPORT_LIJST)) for (const n of m[1].split(',')) if (n.trim()) uit.add(n.trim().split(/\s+as\s+/).pop());
  if (/^export\s+default\b/m.test(code)) uit.add('default');
  return uit;
}

/** @returns {{van:string, namen:{bron:string, hier:string}[]}[]} */
export function imports(code) {
  return [...code.matchAll(IMPORT)].map(([, wat, van]) => {
    const namen = [];
    const lijst = wat.match(/\{([^}]*)\}/)?.[1];
    for (const n of (lijst || '').split(',').map((x) => x.trim()).filter(Boolean)) { const [bron, hier] = n.split(/\s+as\s+/); namen.push({ bron, hier: hier || bron }); }
    const rest = wat.replace(/\{[^}]*\}/, '').split(',').map((x) => x.trim()).filter(Boolean);
    for (const n of rest) namen.push(n.startsWith('*') ? { bron: '*', hier: n.split(/\s+as\s+/)[1] } : { bron: 'default', hier: n });
    return { van, namen };
  });
}

const keer = (code, naam) => code.match(new RegExp(`(?<![\\w$])${naam.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'))?.length || 0;

/** Namen die maar één keer in het bestand voorkomen: gemaakt, maar nooit gebruikt. */
export function ongebruikt(ruw) {
  const code = zonderCommentaar(ruw);
  const uit = imports(code).flatMap((i) => i.namen.map((n) => n.hier)).filter((n) => keer(code, n) === 1);
  for (const [, naam] of code.matchAll(/^\s*(?:const|let|var|(?:async\s+)?function\*?|class)\s+([\w$]+)/gm)) if (keer(code, naam) === 1) uit.push(naam);
  return [...new Set(uit)];
}

/** Zoekt het bestand achter een import. In de browser staan alle scripts plat naast elkaar. */
export function vind(pad, van) {
  const eigen = resolve(ROOT, dirname(pad), van);
  if (existsSync(eigen)) return eigen;
  if (PLAT.some((m) => pad.startsWith(`${m}/`))) for (const m of PLAT) { const k = join(ROOT, m, van.replace(/^(\.\.?\/)+([\w-]+\/)*/, '')); if (existsSync(k)) return k; }
  return null;
}

function syntax(pad) {
  return new Promise((klaar) => {
    let fout = '';
    const p = spawn(process.execPath, ['--check', join(ROOT, pad)], { stdio: ['ignore', 'ignore', 'pipe'], env: { ...process.env, NODE_OPTIONS: '' } });
    p.stderr.on('data', (d) => { fout += d; });
    p.on('close', (code) => klaar(code ? `${pad}: ${fout.split('\n').find((r) => /Error/.test(r)) || 'syntaxfout'}` : null));
  });
}

/** @returns {Promise<string[]>} één regel per fout; leeg = alles in orde */
export async function controleer(lijst = eigenBestanden()) {
  const fouten = [];
  const cache = new Map();
  const exportsVan = (vol) => { if (!cache.has(vol)) cache.set(vol, exports(readFileSync(vol, 'utf8'))); return cache.get(vol); };
  for (const pad of lijst) {
    const code = readFileSync(join(ROOT, pad), 'utf8');
    for (const naam of ongebruikt(code)) fouten.push(`${pad}: '${naam}' wordt nergens gebruikt`);
    for (const { van, namen } of imports(zonderCommentaar(code))) {
      if (!van.startsWith('.')) continue;
      const vol = vind(pad, van);
      if (!vol) { if (!OVERSLAAN.test(van)) fouten.push(`${pad}: ${van} bestaat niet`); continue; }
      if (!vol.endsWith('.js') || OVERSLAAN.test(relative(ROOT, vol))) continue;
      const er = exportsVan(vol);
      if (er) for (const n of namen) if (n.bron !== '*' && !er.has(n.bron)) fouten.push(`${pad}: ${van} heeft geen '${n.bron}'`);
    }
    if (PLAT.some((m) => pad.startsWith(`${m}/`))) {
      if (/\.at\(/.test(zonderCommentaar(code))) fouten.push(`${pad}: .at() werkt niet op oudere telefoons`);
      if (/\(\?<[=!]/.test(zonderCommentaar(code))) fouten.push(`${pad}: lookbehind (?<= of (?<!) werkt niet in oudere Safari`);
    }
  }
  const rij = [...lijst];
  await Promise.all(Array.from({ length: Math.max(2, cpus().length) }, async () => { while (rij.length) { const f = await syntax(rij.pop()); if (f) fouten.push(f); } }));
  return fouten.sort();
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const lijst = eigenBestanden();
  const fouten = await controleer(lijst);
  for (const f of fouten) console.log(`✗ ${f}`);
  console.log(fouten.length ? `${fouten.length} fouten` : `✓ ${lijst.length} bestanden in orde`);
  process.exitCode = fouten.length ? 1 : 0;
}
