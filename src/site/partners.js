// Partnerlinks die de partneragent automatisch vond (data/partners/*.json),
// samengevoegd met site.config.js. Een link die je zelf in site.config.js
// zet, gaat altijd voor. Alleen nette https-links komen in de site.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { VERGELIJKERS, leesVergelijkers, ankerVan } from './vergelijkers.js';

const MAP = join(dirname(fileURLToPath(import.meta.url)), '../../data/partners');
const veilig = (u) => /^https:\/\/[\w.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(u || '');

// 'Internet van Budget Thuis' is prima op een knop; 'X (NL) - meervoordeel …' korten we in
export const netteNaam = (n) => String(n || '').replace(/^daisycon:\s*/i, '').replace(/\s*[([](nl|b2c|nederland)[)\]]/i, '').split(/\s+[|–-]\s+/)[0].trim().slice(0, 40);

export function koppelPartners(config, map = MAP) {
  if (!existsSync(map)) return [];
  // Vergelijkers op onze eigen pagina's gaan voor: daar ziet de bezoeker meer aanbieders
  config.vergelijkers = leesVergelijkers(join(map, 'daisycon.json'));
  const gekoppeld = [];
  const VOORKEUR = ['daisycon.json', 'tradetracker.json', 'awin.json'];
  const rang = (f) => (VOORKEUR.includes(f) ? VOORKEUR.indexOf(f) : VOORKEUR.length);
  for (const f of readdirSync(map).filter((x) => x.endsWith('.json')).sort((a, b) => rang(a) - rang(b) || a.localeCompare(b))) {
    const { links = {} } = JSON.parse(readFileSync(join(map, f), 'utf8'));
    for (const [k, l] of Object.entries(links)) {
      const p = config.partners[k];
      if (!p || !veilig(l.url)) continue;
      const eigen = VERGELIJKERS[k] && config.vergelijkers.aan.includes(k);
      // Andere goedgekeurde aanbieders blijven als extra keuze onder de knop staan
      const rest = [l, ...(l.opties || [])].filter((o) => veilig(o.url) && !/^daisycon:/i.test(o.campagne || ''));
      if (p.url) {
        if (p.automatisch) voegToe(p, rest);
        continue;
      }
      p.automatisch = true;
      if (eigen) {
        p.url = `${VERGELIJKERS[k].pagina}#${ankerVan(k)}`;
        p.intern = true;
        voegToe(p, rest);
      } else {
        p.url = l.url;
        // Eén aanbieder is geen vergelijker: dat zeggen we erbij
        if (l.vergelijker === false) p.aanbieder = netteNaam(l.campagne);
        voegToe(p, rest.filter((o) => o.url !== l.url));
      }
      gekoppeld.push(`${k} (${f.replace('.json', '')})`);
    }
  }
  // Een vergelijker zonder partnerlink (alleen het hulpmiddel is goedgekeurd)
  for (const k of config.vergelijkers.aan) {
    const p = config.partners[k];
    if (!p || p.url) continue;
    p.url = `${VERGELIJKERS[k].pagina}#${ankerVan(k)}`;
    p.intern = true;
    gekoppeld.push(`${k} (eigen vergelijker)`);
  }
  return gekoppeld;
}

function voegToe(p, lijst) {
  p.opties ||= [];
  for (const o of lijst) {
    const naam = netteNaam(o.campagne);
    if (naam && p.opties.length < 3 && naam !== p.aanbieder && !p.opties.some((x) => x.naam === naam)) p.opties.push({ url: o.url, naam });
  }
}
