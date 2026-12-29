// Werken de links naar andere websites nog? Rustig: per website één vraag tegelijk, met een pauze, en alleen
// wat robots.txt toestaat. Verstuurt niets en noemt de site niet. Draait nooit vanzelf.
//   node scripts/seo-extern.js uitkomst.json [pauze in ms]
// Een 403, 429 of botcontrole is geen bewijs dat een link stuk is: dat heet 'onbekend'.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { controleer } from './seo-controle.js';

const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const wacht = (ms) => new Promise((r) => setTimeout(r, ms));
const haal = async (u, method = 'GET') => { try { const r = await fetch(u, { method, redirect: 'follow', signal: AbortSignal.timeout(25000), headers: { 'user-agent': UA, accept: 'text/html,*/*', 'accept-language': 'nl' } }); return { status: r.status, naar: r.url, tekst: method === 'GET' ? (await r.text()).slice(0, 200000) : '' }; } catch (e) { return { status: 0, naar: '', tekst: '', fout: String(e.cause?.code || e.name) }; } };

/** Regels voor iedereen (User-agent: *) uit robots.txt; langste regel wint */
export function mag(robots, pad) {
  let van = false, groep = false, beste = [0, true];
  for (const r of String(robots).split(/\r?\n/).map((x) => x.replace(/#.*/, '').trim())) {
    const m = r.match(/^([\w-]+)\s*:\s*(.*)$/); if (!m) continue;
    const k = m[1].toLowerCase(), w = m[2].trim();
    if (k === 'user-agent') { if (!groep) van = false; groep = true; if (w === '*') van = true; continue; }
    groep = false;
    if (van && w && (k === 'disallow' || k === 'allow')) { const re = new RegExp(`^${w.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\\\$$/, '$')}`); if (re.test(pad) && w.length >= beste[0]) beste = [w.length, k === 'allow']; }
  }
  return beste[1];
}

/** Oordeel: goed, stuk of onbekend. Alleen 404 en 410 noemen we stuk. */
export function oordeel({ status, naar = '', tekst = '', fout }, url = '') {
  if (status === 404 || status === 410) return 'stuk';
  if (status >= 200 && status < 300) {
    if (/<title>[^<]*(niet gevonden|not found|404)[^<]*<\/title>/i.test(tekst)) return 'stuk';
    const pad = (u) => { try { return new URL(u).pathname; } catch { return ''; } };
    return pad(naar) === '/' && pad(url).length > 1 ? 'nakijken: komt uit op de startpagina' : 'goed';
  }
  return `onbekend (${fout || status})`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , bestand, pauze = '1500'] = process.argv;
  if (!bestand) throw new Error('geef een bestand voor de uitkomst');
  const uit = existsSync(bestand) ? JSON.parse(readFileSync(bestand, 'utf8')) : {}, perHost = {};
  for (const u of controleer().extern.keys()) if (!uit[u]) (perHost[new URL(u).host] ||= []).push(u);
  const hosts = Object.entries(perHost).sort((a, b) => b[1].length - a[1].length);
  await Promise.all(Array.from({ length: 10 }, async () => {
    while (hosts.length) {
      const [h, lijst] = hosts.shift(), robots = await haal(`https://${h}/robots.txt`), regels = robots.status === 200 ? robots.tekst : '';
      for (const u of lijst) {
        const x = new URL(u);
        if (!mag(regels, x.pathname + x.search)) { uit[u] = { oordeel: 'niet gecontroleerd: robots.txt' }; continue; }
        await wacht(Number(pauze));
        const r = await haal(u); uit[u] = { status: r.status, oordeel: oordeel(r, u), ...(r.naar && r.naar !== u ? { naar: r.naar } : {}) };
        writeFileSync(bestand, JSON.stringify(uit, null, 1));
      }
    }
  }));
  writeFileSync(bestand, JSON.stringify(uit, null, 1));
  console.log(`${Object.keys(uit).length} adressen bekeken`);
}
