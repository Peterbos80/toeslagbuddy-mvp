// Partnerlinks die de partneragent automatisch vond (data/partners/*.json),
// samengevoegd met site.config.js. Een link die je zelf in site.config.js
// zet, gaat altijd voor. Alleen nette https-links komen in de site.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const MAP = join(dirname(fileURLToPath(import.meta.url)), '../../data/partners');
const veilig = (u) => /^https:\/\/[\w.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(u || '');

export function koppelPartners(config, map = MAP) {
  if (!existsSync(map)) return [];
  const gekoppeld = [];
  for (const f of readdirSync(map).filter((x) => x.endsWith('.json')).sort()) {
    const { links = {} } = JSON.parse(readFileSync(join(map, f), 'utf8'));
    for (const [k, l] of Object.entries(links)) {
      const p = config.partners[k];
      if (!p || p.url || !veilig(l.url)) continue;
      p.url = l.url;
      gekoppeld.push(`${k} (${f.replace('.json', '')})`);
    }
  }
  return gekoppeld;
}
