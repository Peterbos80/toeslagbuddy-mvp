// Documentenkluis: versleutelen op het eigen apparaat (Web Crypto).
// Sleutel uit het wachtwoord met PBKDF2-SHA-256 (600.000 rondes), dan
// AES-GCM 256 met een nieuwe IV per stuk. Het wachtwoord en de sleutel
// verlaten het apparaat nooit; er is geen server.
const enc = new TextEncoder();
const dec = new TextDecoder();
const subtle = () => globalThis.crypto.subtle;

export const RONDES = 600000;
export const MAX_BESTAND = 10 * 1024 * 1024;
export const TYPES = ['application/pdf', 'image/jpeg', 'image/png', 'image/heic', 'image/heif', 'image/webp'];
export const CONTROLE = 'toeslagbuddy-kluis-v1';

export const CATEGORIEEN = {
  toeslagen: 'Toeslagen',
  belasting: 'Belasting',
  zorg: 'Zorg en verzekering',
  wonen: 'Wonen (huur, hypotheek, energie)',
  inkomen: 'Werk en inkomen',
  overig: 'Overig',
};

export const willekeurig = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export function wachtwoordFout(w, herhaal) {
  if (String(w || '').length < 10) return 'Kies een wachtwoord van minstens 10 tekens. Een zin van een paar woorden werkt goed.';
  if (herhaal !== undefined && w !== herhaal) return 'De twee wachtwoorden zijn niet gelijk.';
  return null;
}

export async function afleiden(wachtwoord, zout, rondes = RONDES) {
  const basis = await subtle().importKey('raw', enc.encode(wachtwoord), 'PBKDF2', false, ['deriveKey']);
  return subtle().deriveKey({ name: 'PBKDF2', salt: zout, iterations: rondes, hash: 'SHA-256' }, basis, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

export async function versleutel(sleutel, bytes) {
  const iv = willekeurig(12);
  const data = await subtle().encrypt({ name: 'AES-GCM', iv }, sleutel, bytes);
  return { iv, data: new Uint8Array(data) };
}

export async function ontsleutel(sleutel, iv, data) {
  return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv }, sleutel, data));
}

export const versleutelJson = (sleutel, obj) => versleutel(sleutel, enc.encode(JSON.stringify(obj)));
export const ontsleutelJson = async (sleutel, iv, data) => JSON.parse(dec.decode(await ontsleutel(sleutel, iv, data)));

// Nieuwe kluis: zout, rondes en een controlewaarde om het wachtwoord te toetsen
export async function nieuweKluis(wachtwoord, rondes = RONDES) {
  const zout = willekeurig(16);
  const sleutel = await afleiden(wachtwoord, zout, rondes);
  const controle = await versleutel(sleutel, enc.encode(CONTROLE));
  return { sleutel, meta: { versie: 1, zout, rondes, controle } };
}

// Opent een kluis; geeft null bij een verkeerd wachtwoord
export async function openKluis(wachtwoord, meta) {
  const sleutel = await afleiden(wachtwoord, meta.zout, meta.rondes);
  try {
    const t = dec.decode(await ontsleutel(sleutel, meta.controle.iv, meta.controle.data));
    return t === CONTROLE ? sleutel : null;
  } catch {
    return null;
  }
}

export function bestandFout(bestand) {
  if (!bestand) return 'Kies eerst een bestand.';
  if (bestand.size > MAX_BESTAND) return 'Dit bestand is groter dan 10 MB. Maak er een kleinere foto of pdf van.';
  if (bestand.type && !TYPES.includes(bestand.type)) return 'Dit soort bestand kan niet in de kluis. Gebruik een pdf of een foto (jpg, png, heic of webp).';
  return null;
}

// Advies: stukken over toeslagen en belasting minstens 5 jaar na het jaar
// waar ze over gaan bewaren (herziening toeslag en navorderingsaanslag:
// beide 5 jaar na het einde van het jaar, bron Belastingdienst).
export function bewaarTot(categorie, jaar) {
  const j = Number(jaar);
  if (!['toeslagen', 'belasting'].includes(categorie) || !Number.isInteger(j) || j < 2000 || j > 2100) return null;
  return `${j + 5}-12-31`;
}

// Kopie: alles base64, nog steeds versleuteld
const b64 = (u8) => {
  let s = '';
  for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000));
  return btoa(s);
};
const vanB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const stuk = (x) => ({ iv: b64(x.iv), data: b64(x.data) });
const vanStuk = (x) => ({ iv: vanB64(x.iv), data: vanB64(x.data) });

export function naarKopie(meta, docs) {
  return JSON.stringify({
    soort: 'toeslagbuddy-kluis', versie: 1,
    meta: { versie: meta.versie, zout: b64(meta.zout), rondes: meta.rondes, controle: stuk(meta.controle) },
    docs: docs.map((d) => ({ id: d.id, aangemaakt: d.aangemaakt, info: stuk(d.info), inhoud: stuk(d.inhoud) })),
  });
}

export function vanKopie(tekst) {
  const k = JSON.parse(tekst);
  if (k?.soort !== 'toeslagbuddy-kluis' || k.versie !== 1) throw new Error('geen kluiskopie');
  return {
    meta: { versie: 1, zout: vanB64(k.meta.zout), rondes: Number(k.meta.rondes), controle: vanStuk(k.meta.controle) },
    docs: (k.docs || []).map((d) => ({ id: String(d.id), aangemaakt: String(d.aangemaakt), info: vanStuk(d.info), inhoud: vanStuk(d.inhoud) })),
  };
}

export const zelfdeKluis = (a, b) => a && b && a.zout.length === b.zout.length && a.zout.every((x, i) => x === b.zout[i]);
