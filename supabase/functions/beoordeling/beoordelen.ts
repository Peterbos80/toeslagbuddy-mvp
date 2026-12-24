// Pure hulpfuncties voor de Edge Function 'beoordeling' (los getest in
// test/beoordelingen.test.js). Geen netwerk, geen opslag.

// Zelfde lijst als in src/site/beoordelingen.js (een test bewaakt dat).
// 'rooktest' controleert na een installatie de keten; de database slaat niets op.
export const ONDERDELEN = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag', 'kinderbijslag', 'alles', 'zzp', 'toetsingsinkomen', 'brief-uitleggen', 'brief-maken', 'site'];
export const HERKOMST = ['https://www.toeslagbuddy.nl', 'https://toeslagbuddy.nl'];
export const MAX_TEKST = 300;
export const MAX_NAAM = 30;

const LINK = /https?:|www\.|\b[a-z0-9-]{2,}\.(?:nl|com|net|org|eu|be|de|info|io|shop|online|site|xyz|ru|co)\b/i;
const EMAIL = /[^\s@]+@[^\s@]+/;
// Acht of meer cijfers (ook met spaties, punten of streepjes ertussen): een
// telefoonnummer, BSN, rekeningnummer of kenmerk. Een bedrag als € 1.230 mag.
const LANG_NUMMER = /(?:\d[\s.\-/]?){7}\d/;
const POSTCODE = /\b[1-9]\d{3}\s?[A-Z]{2}\b/;
const IBAN = /\b[A-Z]{2}\d{2}\s?[A-Z]{4}/i;
// Twijfel: eerst laten lezen. Scheldwoorden, beschuldigingen en namen.
const TWIJFEL = /\b(?:kut\w*|kanker\w*|tering\w*|tyfus\w*|klootz\w*|lul\w*|hoer\w*|eikel\w*|godver\w*|mongool\w*|idio(?:o)?t\w*|debiel\w*|homo\w*|jood\w*|joden|neger\w*|moslim\w*|fuck\w*|shit\w*|bitch\w*|casino\w*|crypto\w*|bitcoin\w*|viagra|oplicht\w*|fraud\w*|crimine\w*|dief|dieven|moord\w*|dood\w*|zelfmoord\w*|meneer|mevrouw|dhr|mevr|mw)\b/i;

export type Uitkomst =
  | { fout: 'onderdeel' | 'sterren' | 'te_snel' | 'te_lang' | 'persoonsgegevens' | 'link' }
  | { stil: true }
  | { onderdeel: string; sterren: number; tekst: string; voornaam: string; status: 'zichtbaar' | 'wacht' };

// Onzichtbare tekens en dubbele witruimte eruit
const schoon = (s: unknown) => String(s ?? '').normalize('NFC').replace(/[\p{Cc}\p{Cf}\s]+/gu, ' ').trim();

export function controleer(body: unknown, nu = Date.now()): Uitkomst {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  // `website` is een verborgen veld dat alleen robots invullen
  if (String(b.website ?? '').trim() !== '') return { stil: true };
  const onderdeel = String(b.onderdeel ?? '');
  if (!ONDERDELEN.includes(onderdeel) && onderdeel !== 'rooktest') return { fout: 'onderdeel' };
  const sterren = Number(b.sterren);
  if (!Number.isInteger(sterren) || sterren < 1 || sterren > 5) return { fout: 'sterren' };
  const gestart = Number(b.gestart_op);
  if (!Number.isFinite(gestart) || (gestart <= nu && nu - gestart < 3000)) return { fout: 'te_snel' };
  const tekst = schoon(b.tekst);
  const voornaam = schoon(b.voornaam);
  if ([...tekst].length > MAX_TEKST || [...voornaam].length > MAX_NAAM) return { fout: 'te_lang' };
  const samen = `${voornaam} ${tekst}`;
  if (EMAIL.test(samen) || LANG_NUMMER.test(samen) || POSTCODE.test(samen) || IBAN.test(samen)) return { fout: 'persoonsgegevens' };
  if (LINK.test(samen)) return { fout: 'link' };
  // Voornaam: één of twee woorden met alleen letters. Anders leest iemand hem eerst.
  const naamOk = voornaam === '' || /^\p{L}[\p{L}'’-]*(?: \p{L}[\p{L}'’-]*)?$/u.test(voornaam);
  const letters = tekst.replace(/[^\p{L}]/gu, '');
  const schreeuwt = letters.length > 20 && letters === letters.toUpperCase();
  const twijfel = !naamOk || TWIJFEL.test(samen) || /[<>{}]/.test(samen) || /(.)\1{5,}/u.test(samen) || schreeuwt;
  return { onderdeel, sterren, tekst, voornaam, status: twijfel ? 'wacht' : 'zichtbaar' };
}

export function corsKoppen(herkomst: string | null): Record<string, string> {
  const k: Record<string, string> = { Vary: 'Origin' };
  if (herkomst && HERKOMST.includes(herkomst)) {
    k['Access-Control-Allow-Origin'] = herkomst;
    k['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    k['Access-Control-Allow-Headers'] = 'content-type';
    k['Access-Control-Max-Age'] = '86400';
  }
  return k;
}

// Eerste IP uit x-forwarded-for (alleen voor de limiet; wordt als hash geteld)
export const ipVan = (kop: string | null) => String(kop ?? '').split(',')[0].trim().slice(0, 64);
