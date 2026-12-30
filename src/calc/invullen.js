// De cliënt vult zelf in, en alleen het kantoor kan het lezen. Werkt in de browser en in Node (Web Crypto).
// • Per link een nieuw sleutelpaar (ECDH P-256). De openbare helft zit in de link, achter het #: dat deel van een
//   webadres gaat nooit naar een server. De geheime helft staat versleuteld in het dossier van het kantoor.
// • De browser van de cliënt maakt een eigen eenmalig paar, leidt daar een AES-GCM-sleutel uit af (HKDF-SHA-256)
//   en stuurt alleen onleesbare tekst. Bij de tekst hoort het nummer van de link: verwisselen kan niet.
const subtle = () => globalThis.crypto.subtle, enc = new TextEncoder(), EC = { name: 'ECDH', namedCurve: 'P-256' };
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const vanB64u = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const willekeurig = (n) => globalThis.crypto.getRandomValues(new Uint8Array(n));

export async function afdrukVan(code) {
  return [...new Uint8Array(await subtle().digest('SHA-256', enc.encode(code)))].map((x) => x.toString(16).padStart(2, '0')).join('');
}
/** Een nieuwe vraag aan een cliënt: { id, code, pub, geheim }. 'geheim' blijft in het dossier. */
export async function nieuwVerzoek() {
  const paar = await subtle().generateKey(EC, true, ['deriveBits']), r = willekeurig(16);
  r[6] = (r[6] & 15) | 64; r[8] = (r[8] & 63) | 128;
  const h = [...r].map((x) => x.toString(16).padStart(2, '0')).join('');
  return { id: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`, code: b64u(willekeurig(18)), pub: b64u(await subtle().exportKey('raw', paar.publicKey)), geheim: (await subtle().exportKey('jwk', paar.privateKey)).d };
}
export const linkVoor = (v, basis, demo = false) => `${basis}/invullen/#${v.id}.${v.code}.${v.pub}${demo ? '.demo' : ''}`;
export function leesLink(hash) {
  const m = String(hash || '').match(/^#?([0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})\.([A-Za-z0-9_-]{20,60})\.([A-Za-z0-9_-]{87})(\.demo)?$/);
  return m && { id: m[1], code: m[2], pub: m[3], demo: !!m[4] };
}
const openbaar = (pub) => subtle().importKey('raw', vanB64u(pub), EC, false, []);
async function sleutel(prive, pub, id, doel) {
  const bits = await subtle().deriveBits({ name: 'ECDH', public: await openbaar(pub) }, prive, 256);
  return subtle().deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode(id), info: enc.encode('toeslagbuddy-invullen-v1') }, await subtle().importKey('raw', bits, 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, [doel]);
}
export async function sluitAntwoord(link, antwoord) {
  const paar = await subtle().generateKey(EC, false, ['deriveBits']), iv = willekeurig(12);
  const data = await subtle().encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(link.id) }, await sleutel(paar.privateKey, link.pub, link.id, 'encrypt'), enc.encode(JSON.stringify(antwoord)));
  return { v: 1, pub: b64u(await subtle().exportKey('raw', paar.publicKey)), iv: b64u(iv), data: b64u(data) };
}
/** Alleen met de geheime helft uit het dossier. Klopt er iets niet, dan komt er een fout en geen halve tekst. */
export async function openAntwoord(v, r) {
  const p = vanB64u(v.pub), prive = await subtle().importKey('jwk', { kty: 'EC', crv: 'P-256', x: b64u(p.slice(1, 33)), y: b64u(p.slice(33)), d: v.geheim }, EC, false, ['deriveBits']);
  return JSON.parse(new TextDecoder().decode(await subtle().decrypt({ name: 'AES-GCM', iv: vanB64u(r.iv), additionalData: enc.encode(v.id) }, await sleutel(prive, r.pub, v.id, 'decrypt'), vanB64u(r.data))));
}

// ── De vragen, in gewone taal ──
const getal = (s) => { let t = String(s ?? '').replace(/[€\s]/g, '').replace(/[.,][-–—]+$/, ''); if (!t) return null; t = /,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/[.,](?=\d{3}(\D|$))/g, ''); const n = Number(t); return Number.isFinite(n) && n >= 0 ? n : null; };
const rond = (n) => (n === null ? '' : String(Math.round(n * 100) / 100));
/**
 * Van wat de cliënt invult naar de velden van de toeslagencontrole. Wat leeg blijft, blijft leeg: het kantoor ziet
 * dan dat het nog moet worden nagevraagd. We raden niets.
 */
export function naarSituatie(a = {}) {
  const partner = a.partner === 'ja' ? 1 : 0, leeftijden = String(a.kinderen || '').match(/\d+/g) || [], anderen = getal(a.anderen) ?? 0, heeftKind = a.heeft_kinderen === 'ja' && leeftijden.length;
  const uit = {
    leeftijd: rond(getal(a.leeftijd)), partner: a.partner || '', inkomen: rond(getal(a.inkomen)), netto_maand: rond(getal(a.netto_maand)), vermogen: rond(getal(a.vermogen)),
    huurt: a.wonen ? (a.wonen === 'huur' ? 'ja' : 'nee') : '', kale_huur: a.wonen === 'huur' ? rond(getal(a.kale_huur)) : '',
    volwassenen: a.partner ? String(1 + partner + anderen) : '', personen: a.partner ? String(1 + partner + anderen + (heeftKind ? leeftijden.length : 0)) : '',
    inkomen_medebewoners: anderen ? rond(getal(a.inkomen_anderen)) : '', kinderen: heeftKind ? leeftijden.join(', ') : '', langdurig_laag_inkomen: a.langdurig || '', gemeente: String(a.gemeente || '').trim().slice(0, 60),
  };
  for (const [veld, van] of [['voorschot_zorgtoeslag', 'zorgtoeslag'], ['voorschot_huurtoeslag', 'huurtoeslag'], ['voorschot_kgb', 'kgb']]) uit[veld] = a.toeslagen === 'nee' ? '0' : rond(getal(a[van]));
  return Object.fromEntries(Object.entries(uit).filter(([, v]) => v !== ''));
}
/** Wat moet er echt in voordat het zin heeft om te versturen? */
export function mist(a = {}) {
  const uit = [];
  if (!(getal(a.leeftijd) >= 15 && getal(a.leeftijd) <= 120)) uit.push(['leeftijd', 'Vul je leeftijd in.']);
  if (!a.partner) uit.push(['partner', 'Kies of je een partner hebt.']);
  if (!a.wonen) uit.push(['wonen', 'Kies hoe je woont.']);
  if (a.heeft_kinderen === 'ja' && !/\d/.test(a.kinderen || '')) uit.push(['kinderen', 'Vul de leeftijd van je kinderen in.']);
  for (const [v, t] of [['inkomen', 'je inkomen per jaar'], ['netto_maand', 'wat er per maand binnenkomt'], ['kale_huur', 'je huur'], ['vermogen', 'je spaargeld'], ['zorgtoeslag', 'je zorgtoeslag'], ['huurtoeslag', 'je huurtoeslag'], ['kgb', 'je kindgebonden budget']])
    if (String(a[v] || '').trim() && getal(a[v]) === null) uit.push([v, `We kunnen ${t} niet lezen. Vul alleen een getal in, bijvoorbeeld 650.`]);
  return uit;
}
