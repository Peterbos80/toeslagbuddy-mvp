// Kleine zip-maker zonder extra pakketten: elk bestand ongecomprimeerd, met een vaste datum
// zodat dezelfde inhoud altijd hetzelfde bestand geeft.
import { crc32 } from 'node:zlib';

const kop = (delen) => { const b = Buffer.alloc(delen.reduce((a, [n]) => a + n, 0)); let p = 0; for (const [n, v] of delen) { if (n === 2) b.writeUInt16LE(v, p); else b.writeUInt32LE(v, p); p += n; } return b; };
const DATUM = (2026 - 1980) * 512 + 12 * 32 + 24;

/** bestanden: [[pad, inhoud]] → zipbestand */
export function maakZip(bestanden) {
  const lokaal = [], lijst = [];
  let plek = 0;
  for (const [pad, inhoud] of bestanden) {
    const naam = Buffer.from(pad, 'utf8'), data = Buffer.from(inhoud), som = crc32(data);
    const vast = [[2, 0x0800], [2, 0], [2, 0], [2, DATUM], [4, som], [4, data.length], [4, data.length], [2, naam.length], [2, 0]];
    const l = Buffer.concat([kop([[4, 0x04034b50], [2, 20], ...vast]), naam, data]);
    lijst.push(Buffer.concat([kop([[4, 0x02014b50], [2, 0x0314], [2, 20], ...vast, [2, 0], [2, 0], [2, 0], [4, (0o100644 << 16) >>> 0], [4, plek]]), naam]));
    lokaal.push(l);
    plek += l.length;
  }
  const centraal = Buffer.concat(lijst);
  return Buffer.concat([...lokaal, centraal, kop([[4, 0x06054b50], [2, 0], [2, 0], [2, lijst.length], [2, lijst.length], [4, centraal.length], [4, plek], [2, 0]])]);
}
