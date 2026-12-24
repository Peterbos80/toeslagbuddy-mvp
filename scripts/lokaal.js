// Haalt per gemeente op welke regelingen nu gelden, uit de officiële
// regelingenbank (CVDR, zoekservice.overheid.nl). Schrijft data/lokaal.json.
//   node scripts/lokaal.js
// Gaat er iets mis, dan blijft het vorige bestand staan.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { LOKALE_THEMAS } from '../src/calc/lokaal.js';
import { leesRecords, verwerk, controleer } from './lokaal-lib.js';

const DOEL = new URL('../data/lokaal.json', import.meta.url);
const vandaag = new Date().toISOString().slice(0, 10);
const PER = 100;

async function haal(query, start) {
  const u = `https://zoekservice.overheid.nl/sru/Search?${new URLSearchParams({ 'x-connection': 'cvdr', operation: 'searchRetrieve', version: '2.0', startRecord: String(start), maximumRecords: String(PER), query })}`;
  for (let poging = 1; ; poging++) {
    try {
      const r = await fetch(u, { headers: { accept: 'application/xml', 'user-agent': 'ToeslagBuddy-bronnencheck/1.0' }, signal: AbortSignal.timeout(60000) });
      const t = await r.text();
      if (r.ok && t.includes('numberOfRecords')) return t;
      throw new Error(`HTTP ${r.status}`);
    } catch (e) {
      if (poging >= 4) throw e;
      await new Promise((k) => setTimeout(k, poging * 3000));
    }
  }
}

const per = {};
for (const [id, t] of Object.entries(LOKALE_THEMAS)) {
  const q = `(${t.zoek}) and overheidrg.datumGeldendOp="${vandaag}" and organisatietype="Gemeente"`;
  const eerste = await haal(q, 1);
  const totaal = Number(eerste.match(/numberOfRecords>(\d+)/)?.[1] || 0);
  const starts = [];
  for (let s = PER + 1; s <= totaal; s += PER) starts.push(s);
  const rest = [];
  for (let i = 0; i < starts.length; i += 4) rest.push(...(await Promise.all(starts.slice(i, i + 4).map((s) => haal(q, s)))));
  per[id] = [eerste, ...rest].flatMap(leesRecords);
  console.log(`${id}: ${per[id].length} van ${totaal} regels`);
}

const nieuw = { bijgewerkt: vandaag, gemeenten: verwerk(per, vandaag) };
const oud = existsSync(DOEL) ? JSON.parse(readFileSync(DOEL, 'utf8')) : null;
const fout = controleer(nieuw, oud);
if (fout) {
  console.error(`✗ Niet opgeslagen: ${fout}`);
  process.exit(1);
}
// Eén gemeente per regel: dan is in git te zien wat er veranderde
writeFileSync(DOEL, `{"bijgewerkt":"${nieuw.bijgewerkt}","gemeenten":{\n${Object.entries(nieuw.gemeenten).map(([n, g]) => `${JSON.stringify(n)}:${JSON.stringify(g)}`).join(',\n')}\n}}\n`);
console.log(`✓ ${Object.keys(nieuw.gemeenten).length} gemeenten opgeslagen`);
