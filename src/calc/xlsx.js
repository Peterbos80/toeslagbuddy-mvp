// Leest de lijst uit een Excel-bestand (.xlsx) en geeft gewone rijen met tekst terug.
// Alles gebeurt in de browser, zonder extra bibliotheek: een .xlsx is een zip met XML.
// Daarna gaat de lijst door dezelfde filters als een geplakte lijst (leesCsvVeilig in pro.js).
const MAX_UIT = 40 * 1024 * 1024; // uitgepakt; een kleine zip kan anders het geheugen vullen
const WAARDE = { lt: '<', gt: '>', amp: '&', quot: '"', apos: "'" };
const tekst = (s) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => {
  const c = h ? parseInt(h, 16) : d ? Number(d) : 0;
  return n ? WAARDE[n] ?? m : c > 0 && c <= 0x10ffff ? String.fromCodePoint(c) : '';
});
const attr = (s, naam) => s.match(new RegExp(`(?:^|\\s)(?:\\w+:)?${naam}="([^"]*)"`))?.[1];

async function pakUit(bytes, methode, budget) {
  if (methode === 0) { budget.over -= bytes.length; return bytes; }
  if (methode !== 8 || typeof DecompressionStream === 'undefined') throw new Error('niet-ondersteund');
  const lezer = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const delen = [];
  let n = 0;
  for (;;) {
    const { done, value } = await lezer.read();
    if (done) break;
    n += value.length;
    if ((budget.over -= value.length) < 0) { lezer.cancel(); throw new Error('te-groot'); }
    delen.push(value);
  }
  const uit = new Uint8Array(n);
  let p = 0;
  for (const d of delen) { uit.set(d, p); p += d.length; }
  return uit;
}

// De inhoudsopgave van een zip staat achteraan
function inhoud(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  let e = b.length - 22;
  while (e >= 0 && e > b.length - 66000 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0 || v.getUint32(e, true) !== 0x06054b50) throw new Error('geen-zip');
  const uit = new Map();
  let p = v.getUint32(e + 16, true);
  for (let i = v.getUint16(e + 10, true); i > 0; i--) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('geen-zip');
    const naam = v.getUint16(p + 28, true), begin = v.getUint32(p + 42, true);
    uit.set(new TextDecoder().decode(b.subarray(p + 46, p + 46 + naam)), {
      methode: v.getUint16(p + 10, true), grootte: v.getUint32(p + 20, true),
      van: begin + 30 + v.getUint16(begin + 26, true) + v.getUint16(begin + 28, true),
    });
    p += 46 + naam + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
  }
  return uit;
}

const kolom = (ref) => { let n = 0; for (const c of ref.replace(/\d+/g, '')) n = n * 26 + c.charCodeAt(0) - 64; return n - 1; };

// Is dit opmaaknummer een datum? 14-22 en 45-47 zijn vaste datumnotaties van Excel
function datumStijlen(xml) {
  const eigen = new Map([...xml.matchAll(/<(?:\w+:)?numFmt\s([^>]*)>/g)].map((m) => [attr(m[1], 'numFmtId'), tekst(attr(m[1], 'formatCode') || '')]));
  const xfs = xml.match(/<(?:\w+:)?cellXfs[\s\S]*?<\/(?:\w+:)?cellXfs>/)?.[0] || '';
  return [...xfs.matchAll(/<(?:\w+:)?xf\s([^>]*)>/g)].map((m) => {
    const id = attr(m[1], 'numFmtId');
    return (id >= 14 && id <= 17) || id === '22' || /[dy]/i.test((eigen.get(id) || '').replace(/"[^"]*"|\[[^\]]*\]|\\./g, ''));
  });
}
const alsDatum = (n) => { const d = new Date(Math.round((n - 25569) * 864e5)); return `${d.getUTCDate()}-${d.getUTCMonth() + 1}-${d.getUTCFullYear()}`; };

/**
 * @param {ArrayBuffer} buffer
 * @returns {Promise<string[][]>} de rijen van het eerste zichtbare werkblad
 * @throws Error met message 'geen-zip', 'niet-ondersteund', 'te-groot' of 'geen-werkblad'
 */
export async function leesXlsx(buffer) {
  const b = new Uint8Array(buffer);
  const zip = inhoud(b);
  const budget = { over: MAX_UIT };
  const lees = async (pad) => {
    const f = zip.get(pad);
    return f ? new TextDecoder().decode(await pakUit(b.subarray(f.van, f.van + f.grootte), f.methode, budget)) : '';
  };
  const boek = await lees('xl/workbook.xml');
  const blad = [...boek.matchAll(/<(?:\w+:)?sheet\s([^>]*)>/g)].map((m) => m[1]).find((s) => !/hidden/i.test(attr(s, 'state') || ''));
  if (!blad) throw new Error('geen-werkblad');
  const rel = [...(await lees('xl/_rels/workbook.xml.rels')).matchAll(/<(?:\w+:)?Relationship\s([^>]*)>/g)].map((m) => m[1]).find((s) => attr(s, 'Id') === attr(blad, 'id'));
  const doel = rel ? attr(rel, 'Target') : 'worksheets/sheet1.xml';
  const xml = await lees(doel.startsWith('/') ? doel.slice(1) : `xl/${doel}`);
  if (!xml) throw new Error('geen-werkblad');
  const strook = (s) => tekst([...s.replace(/<(?:\w+:)?rPh[\s\S]*?<\/(?:\w+:)?rPh>/g, '').matchAll(/<(?:\w+:)?t(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?t>/g)].map((m) => m[1]).join(''));
  const gedeeld = [...(await lees('xl/sharedStrings.xml')).matchAll(/<(?:\w+:)?si(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => strook(m[1]));
  const datum = datumStijlen(await lees('xl/styles.xml'));
  const rijen = [];
  for (const [, r] of xml.matchAll(/<(?:\w+:)?row(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?row>/g)) {
    const rij = [];
    for (const [, a, inh = ''] of r.matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
      const soort = attr(a || '', 't'), ref = attr(a || '', 'r');
      const v = inh.match(/<(?:\w+:)?v(?:\s[^>]*)?>([\s\S]*?)<\/(?:\w+:)?v>/)?.[1] ?? '';
      const w = soort === 's' ? gedeeld[Number(v)] ?? '' : soort === 'inlineStr' ? strook(inh) : soort === 'b' ? (v === '1' ? 'ja' : 'nee') : soort === 'e' ? '' : tekst(v);
      const getal = !soort || soort === 'n';
      // Gewone getallen met een komma, zoals in een Nederlandse Excel
      rij[ref ? kolom(ref) : rij.length] = getal && w !== '' && datum[Number(attr(a || '', 's'))] ? alsDatum(Number(w)) : getal && /^-?\d+\.\d+$/.test(w) ? String(Math.round(Number(w) * 100) / 100).replace('.', ',') : w;
    }
    rijen.push(Array.from(rij, (x) => x ?? ''));
  }
  return rijen;
}

/** Alle bestanden in een zip, als tekst. Banken leveren afschriften vaak zo aan: één bestand per dag. */
export async function leesZip(buffer) {
  const b = new Uint8Array(buffer), uit = [], budget = { over: MAX_UIT };
  for (const [naam, f] of inhoud(b)) {
    if (/\/$|^__MACOSX/.test(naam)) continue;
    uit.push({ naam, tekst: new TextDecoder().decode(await pakUit(b.subarray(f.van, f.van + f.grootte), f.methode, budget)) });
  }
  return uit;
}
