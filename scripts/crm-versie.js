// Vingerafdruk van alles waar het CRM van wordt gebouwd (de rekenregels niet: die leest het CRM van de site zelf). De test vergelijkt die met public/crm/versie.json.
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export function crmVersie(wortel) {
  const h = createHash('sha256'), lees = (p) => h.update(p).update(readFileSync(join(wortel, p)));
  for (const f of readdirSync(join(wortel, 'crm/laag')).sort()) lees(`crm/laag/${f}`);
  for (const f of ['crm/bron.json', 'crm/index.html', 'crm/kantoor/index.html', 'crm/vite.config.ts', 'agents/prijzen.js']) lees(f);
  return h.digest('hex').slice(0, 16);
}
