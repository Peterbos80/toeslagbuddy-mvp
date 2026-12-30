// Versleuteling voor het CRM van een kantoor. Alles gebeurt in de browser (Web Crypto).
// • Eén willekeurige kantoorsleutel (AES-GCM 256) versleutelt elke regel.
// • Die sleutel zit in twee sloten: één met het kantoorwachtwoord, één met de herstelcode.
//   Beide met PBKDF2-SHA-256 en 600.000 rondes. De server bewaart alleen de sloten.
// • Bij elke regel hoort zijn plek (kantoor, soort, nummer, versie). Zo kan niemand op de server
//   ongemerkt twee regels verwisselen of een oude versie terugzetten onder een nieuw nummer.
import { RONDES, afleiden, willekeurig } from './kluis.js';

const enc = new TextEncoder(), dec = new TextDecoder(), subtle = () => globalThis.crypto.subtle;
const LETTERS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 tekens, zonder I, O, 0 en 1
export const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
export const vanB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

// 24 tekens van 5 bits: 120 bits, in groepjes van vier
export const nieuweHerstelcode = () => [...willekeurig(24)].map((n) => LETTERS[n & 31]).join('').match(/.{4}/g).join('-');
const schoon = (code) => String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '');

const inSlot = (id) => enc.encode(`toeslagbuddy-crm-slot-v1|${id}`);
async function maakSlot(rauw, geheim, kantoor, naam, rondes) {
  const zout = willekeurig(16), iv = willekeurig(12), sleutel = await afleiden(geheim, zout, rondes);
  const data = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: inSlot(`${kantoor}|${naam}`) }, sleutel, rauw);
  return { zout: b64(zout), rondes, iv: b64(iv), data: b64(new Uint8Array(data)) };
}
async function openSlot(slot, geheim, kantoor, naam) {
  // Een server die minder rondes opgeeft, zou het raden makkelijker maken: dat weigeren we
  if (!slot || Number(slot.rondes) < 100000) return null;
  try {
    const sleutel = await afleiden(geheim, vanB64(slot.zout), Number(slot.rondes));
    return new Uint8Array(await subtle().decrypt({ name: 'AES-GCM', iv: vanB64(slot.iv), additionalData: inSlot(`${kantoor}|${naam}`) }, sleutel, vanB64(slot.data)));
  } catch { return null; }
}
const alsSleutel = (rauw) => subtle().importKey('raw', rauw, 'AES-GCM', false, ['encrypt', 'decrypt']);

async function maakSloten(rauw, kantoor, wachtwoord, rondes) {
  const herstelcode = nieuweHerstelcode();
  const [w, h] = await Promise.all([maakSlot(rauw, wachtwoord, kantoor, 'wachtwoord', rondes), maakSlot(rauw, schoon(herstelcode), kantoor, 'herstel', rondes)]);
  return { sloten: { wachtwoord: w, herstel: h }, herstelcode };
}

// De eerste keer. Geeft de sleutel, wat de server bewaart, en de herstelcode (één keer te zien)
export async function nieuwKantoor(kantoor, wachtwoord, rondes = RONDES) {
  const rauw = willekeurig(32), r = await maakSloten(rauw, kantoor, wachtwoord, rondes);
  return { ...r, sleutel: await alsSleutel(rauw) };
}
// Openen met het kantoorwachtwoord of de herstelcode; null als het niet klopt
export async function openKantoor(kantoor, sloten, geheim) {
  const rauw = (await openSlot(sloten?.wachtwoord, geheim, kantoor, 'wachtwoord')) || (schoon(geheim).length === 24 ? await openSlot(sloten?.herstel, schoon(geheim), kantoor, 'herstel') : null);
  return rauw && alsSleutel(rauw);
}
// Nieuw wachtwoord: dezelfde kantoorsleutel, twee nieuwe sloten en een nieuwe herstelcode
export async function nieuwWachtwoord(kantoor, sloten, geheim, wachtwoord, rondes = RONDES) {
  const rauw = (await openSlot(sloten?.wachtwoord, geheim, kantoor, 'wachtwoord')) || (await openSlot(sloten?.herstel, schoon(geheim), kantoor, 'herstel'));
  return rauw && maakSloten(rauw, kantoor, wachtwoord, rondes);
}

const plek = (kantoor, r) => enc.encode(`toeslagbuddy-crm-v1|${kantoor}|${r.soort}|${r.id}|${r.versie}`);
export async function sluitRegel(sleutel, kantoor, { soort, id, versie }, inhoud) {
  const iv = willekeurig(12);
  const data = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: plek(kantoor, { soort, id, versie }) }, sleutel, enc.encode(JSON.stringify(inhoud)));
  return { soort, id, versie, iv: b64(iv), data: b64(new Uint8Array(data)) };
}
export async function openRegel(sleutel, kantoor, r) {
  return JSON.parse(dec.decode(await subtle().decrypt({ name: 'AES-GCM', iv: vanB64(r.iv), additionalData: plek(kantoor, r) }, sleutel, vanB64(r.data))));
}
