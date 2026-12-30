// Bouwt het CRM: haalt de vastgezette versie van Atomic CRM op, legt onze laag (crm/laag) eroverheen
// en zet het resultaat in public/crm/. Draai dit na elke wijziging in crm/.
//   node scripts/crm-bouwen.js [map]     map = werkmap die blijft bestaan (scheelt opnieuw installeren)
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { crmVersie } from './crm-versie.js';

const wortel = join(import.meta.dirname, '..'), bron = JSON.parse(readFileSync(join(wortel, 'crm/bron.json'), 'utf8'));
const map = process.argv[2] || mkdtempSync(join(tmpdir(), 'tb-crm-'));
const doe = (cmd, args, env = {}) => execFileSync(cmd, args, { cwd: map, stdio: ['ignore', 'inherit', 'inherit'], env: { ...process.env, ...env } });

if (!existsSync(join(map, '.git'))) {
  mkdirSync(map, { recursive: true });
  doe('git', ['init', '-q']);
  doe('git', ['fetch', '-q', '--depth', '1', bron.bron, bron.commit]);
  doe('git', ['checkout', '-q', 'FETCH_HEAD']);
}
const commit = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: map, encoding: 'utf8' }).trim();
if (commit !== bron.commit) throw new Error(`Verkeerde versie van Atomic CRM: ${commit}`);
// Zonder installatiescripts: pakketten van anderen mogen hier niets uitvoeren
if (!existsSync(join(map, 'node_modules'))) doe('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund']);

for (const d of ['tb', 'tb-publiek', 'uit']) rmSync(join(map, d), { recursive: true, force: true });
cpSync(join(wortel, 'crm/laag'), join(map, 'tb'), { recursive: true });
cpSync(join(wortel, 'agents/prijzen.js'), join(map, 'tb/prijzen.js'));
mkdirSync(join(map, 'tb-publiek'));
cpSync(join(wortel, 'public/favicon.svg'), join(map, 'tb-publiek/logo.svg'));
cpSync(join(wortel, 'crm/LICENTIE-ATOMIC-CRM.txt'), join(map, 'tb-publiek/LICENTIE-ATOMIC-CRM.txt'));
mkdirSync(join(map, 'kantoor'), { recursive: true });
cpSync(join(wortel, 'crm/kantoor/index.html'), join(map, 'kantoor/index.html'));
for (const f of ['index.html', 'vite.config.ts']) cpSync(join(wortel, 'crm', f), join(map, f === 'index.html' ? f : 'vite.tb.config.ts'));
doe('npx', ['vite', 'build', '--config', 'vite.tb.config.ts']);

const uit = join(wortel, 'public/crm');
rmSync(uit, { recursive: true, force: true });
cpSync(join(map, 'uit'), uit, { recursive: true });
writeFileSync(join(uit, 'versie.json'), JSON.stringify({ atomicCrm: bron.commit, laag: crmVersie(wortel) }, null, 1) + '\n');
console.log('✓ public/crm/ is klaar');
