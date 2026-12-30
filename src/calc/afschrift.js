// Bankafschriften lezen (CAMT.053, MT940 en CSV) en optellen per post van de rekening en verantwoording.
// Alles gebeurt op het apparaat. Bewaard worden alleen de totalen per post, nooit losse betalingen.
import { EIGEN, INKOMSTEN, UITGAVEN } from './dossier.js';

const cent = (n) => Math.round(n * 100);
const schoon = (s) => String(s || '').replace(/\s+/g, ' ').trim();
const iban = (s) => { const m = String(s || '').replace(/\s/g, '').toUpperCase().match(/[A-Z]{2}\d{2}[A-Z0-9]{8,30}/); return m ? m[0] : ''; };
/** '1.234,56', '1234.56', '-12,5' of '+3' → centen */
export function bedragCent(s) {
  let t = String(s ?? '').replace(/[^\d,.+-]/g, '');
  const min = /^-|-$/.test(t); t = t.replace(/[+-]/g, '');
  const k = t.lastIndexOf(','), p = t.lastIndexOf('.');
  if (k > p) t = t.replace(/\./g, '').replace(',', '.'); else if (p > k && k >= 0) t = t.replace(/,/g, ''); else if (p >= 0 && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return t && !Number.isNaN(Number(t)) ? (min ? -1 : 1) * cent(Number(t)) : null;
}
export function datumVan(s) {
  const t = String(s || '').trim();
  let m = t.match(/^(\d{4})-?(\d{2})-?(\d{2})/);
  if (m) return `${m[1]}-${m[2]}-${m[3]}`;
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : '';
}

// ── CAMT.053 ──
const ontsnap = (s) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n) > 0x10ffff ? 63 : Number(n))).replace(/&amp;/g, '&');
const blokken = (x, naam) => x.match(new RegExp(`<${naam}(?:\\s[^>]*)?>[\\s\\S]*?</${naam}>`, 'g')) || [];
const eerste = (x, naam) => { const m = x.match(new RegExp(`<${naam}(?:\\s[^>]*)?>([\\s\\S]*?)</${naam}>`)); return m ? m[1] : ''; };
const kaal = (x) => schoon(ontsnap(x.replace(/<[^>]*>/g, ' ')));
function leesCamt(tekst) {
  const x = tekst.replace(/<(\/?)[A-Za-z0-9]+:/g, '<$1'), uit = [];
  for (const s of blokken(x, 'Stmt')) {
    const rekening = iban(eerste(eerste(s, 'Acct'), 'IBAN')), saldi = [];
    for (const b of blokken(s, 'Bal')) saldi.push({ soort: kaal(eerste(eerste(b, 'Tp'), 'Cd')), datum: datumVan(kaal(eerste(b, 'Dt'))), bedrag: (/DBIT/.test(eerste(b, 'CdtDbtInd')) ? -1 : 1) * (bedragCent(kaal(eerste(b, 'Amt'))) || 0) });
    const rijen = blokken(s, 'Ntry').map((n) => {
      const af = /DBIT/.test(eerste(n.replace(/<NtryDtls>[\s\S]*<\/NtryDtls>/, ''), 'CdtDbtInd')), p = eerste(n, 'RltdPties'), wie = af ? 'Cdtr' : 'Dbtr';
      return { datum: datumVan(kaal(eerste(n, 'BookgDt'))), bedrag: (af ? -1 : 1) * Math.abs(bedragCent(kaal(eerste(n.replace(/<NtryDtls>[\s\S]*<\/NtryDtls>/, ''), 'Amt'))) || 0),
        naam: kaal(eerste(eerste(p, wie), 'Nm')), tegen: iban(eerste(eerste(p, `${wie}Acct`), 'IBAN')), tekst: kaal(blokken(n, 'Ustrd').join(' ')) || kaal(eerste(n, 'AddtlNtryInf')) };
    });
    uit.push({ rekening, rijen, begin: saldi.find((b) => /OPBD|PRCD/.test(b.soort)) || null, eind: saldi.find((b) => b.soort === 'CLBD') || null });
  }
  return uit;
}

// ── MT940 ──
function leesMt940(tekst) {
  const uit = []; let nu = null, rij = null, in86 = false;
  const saldo = (r) => { const m = r.match(/^([CD])(\d{2})(\d{2})(\d{2})[A-Z]{3}([\d,]+)/); return m ? { datum: `20${m[2]}-${m[3]}-${m[4]}`, bedrag: (m[1] === 'D' ? -1 : 1) * (bedragCent(m[5]) || 0) } : null; };
  for (const regel of tekst.split(/\r?\n/)) {
    const m = regel.match(/^:(\d{2}[A-Z]?):(.*)$/);
    if (!m) { if (in86 && rij && !/^-|^\{/.test(regel)) rij.tekst += regel; continue; }
    in86 = false; const [, code, r] = m;
    if (code === '20') nu = null;
    if (code === '25') { nu = { rekening: iban(r), rijen: [], begin: null, eind: null }; uit.push(nu); rij = null; }
    if (!nu) continue;
    if (/^60/.test(code)) nu.begin = saldo(r);
    if (/^62/.test(code)) { nu.eind = saldo(r); rij = null; }
    if (code === '61') { const t = r.match(/^(\d{2})(\d{2})(\d{2})(?:\d{4})?(R?[CD])[A-Z]?([\d,]+)/); if (t) { const af = t[4] === 'D' || t[4] === 'RC'; rij = { datum: `20${t[1]}-${t[2]}-${t[3]}`, bedrag: (af ? -1 : 1) * (bedragCent(t[5]) || 0), naam: '', tegen: '', tekst: '' }; nu.rijen.push(rij); } }
    if (code === '86' && rij) { rij.tekst = r; in86 = true; }
  }
  for (const s of uit) for (const r of s.rijen) {
    const t = r.tekst, c = t.match(/\/CNTP\/([^/]*)\/([^/]*)\/([^/]*)/), n = t.match(/\/NAME\/([^/]*)/), o = t.match(/\/REMI\/(?:USTD\/\/)?(.*?)(?:\/(?:EREF|CNTP|PURP|ISDT|CSID|SVWZ|IBAN|NAME)\/|$)/);
    r.tegen = iban(c?.[1] || t.match(/\/IBAN\/([^/]*)/)?.[1] || ''); r.naam = schoon(c?.[3] || n?.[1]); r.tekst = schoon((o?.[1] || t.replace(/\/[A-Z]{4}\//g, ' ')).replace(/\/+$/, ''));
  }
  return uit;
}

// ── CSV van de bank ──
function csvRijen(tekst) {
  const kop = tekst.slice(0, tekst.indexOf('\n') < 0 ? undefined : tekst.indexOf('\n')), scheid = [';', '\t', ','].map((c) => [c, kop.split(c).length]).sort((a, b) => b[1] - a[1])[0][0];
  const uit = []; let rij = [], vak = '', q = false;
  for (let i = 0; i < tekst.length; i++) {
    const c = tekst[i];
    if (q) { if (c === '"') { if (tekst[i + 1] === '"') { vak += '"'; i++; } else q = false; } else vak += c; } else if (c === '"') q = true;
    else if (c === scheid) { rij.push(vak); vak = ''; } else if (c === '\n') { rij.push(vak.replace(/\r$/, '')); if (rij.some((v) => v.trim())) uit.push(rij); rij = []; vak = ''; } else vak += c;
  }
  rij.push(vak); if (rij.some((v) => v.trim())) uit.push(rij);
  return uit;
}
const KOLOM = {
  datum: /^(datum|boekdatum|transactiedatum|date|boekingsdatum)$/, bedrag: /^(bedrag( \(eur\))?|amount|transactiebedrag|bedrag eur)$/, richting: /^(af bij|af\/bij|bij\/af|creditdebet|debet\/credit|d\/c)$/,
  naam: /^(naam( \/ omschrijving| tegenpartij| tegenrekening)?|name|tegenrekeninghouder)$/, tegen: /^(tegenrekening( iban\/bban)?|tegenrekeningnummer|counterparty|iban tegenrekening)$/,
  rekening: /^(rekening|iban\/bban|rekeningnummer|account|iban|van rekening)$/, saldo: /^(saldo na (trn|mutatie)|saldo na transactie)$/, tekst: /^(mededelingen|omschrijving(-\d)?|description)$/,
};
function leesBankCsv(tekst) {
  const rijen = csvRijen(tekst.replace(/^\uFEFF/, ''));
  const k = {}; (rijen[0] || []).forEach((v, i) => { const n = schoon(v).toLowerCase(); for (const [naam, re] of Object.entries(KOLOM)) if (re.test(n)) (k[naam] ||= []).push(i); });
  if (!k.datum || !k.bedrag) return [];
  const per = new Map(), pak = (r, naam) => (k[naam] ? schoon(k[naam].map((i) => r[i] || '').join(' ')) : '');
  for (const r of rijen.slice(1)) {
    const datum = datumVan(pak(r, 'datum')); let bedrag = bedragCent(pak(r, 'bedrag'));
    if (!datum || bedrag === null) continue;
    if (k.richting) bedrag = (/^(af|d|debet)/i.test(pak(r, 'richting')) ? -1 : 1) * Math.abs(bedrag);
    const rek = iban(pak(r, 'rekening')) || '', s = per.get(rek) || { rekening: rek, rijen: [], begin: null, eind: null }; per.set(rek, s);
    s.rijen.push({ datum, bedrag, naam: pak(r, 'naam'), tegen: iban(pak(r, 'tegen')), tekst: pak(r, 'tekst'), saldo: k.saldo ? bedragCent(pak(r, 'saldo')) : null });
  }
  for (const s of per.values()) {
    // ING zet de nieuwste bovenaan, Rabobank de oudste
    if (s.rijen.length > 1 && s.rijen[0].datum > s.rijen[s.rijen.length - 1].datum) s.rijen.reverse();
    const a = s.rijen[0], z = s.rijen[s.rijen.length - 1];
    if (a?.saldo != null && z.saldo != null) { s.begin = { datum: a.datum, bedrag: a.saldo - a.bedrag }; s.eind = { datum: z.datum, bedrag: z.saldo }; }
  }
  return [...per.values()];
}

/** Eén bestand → [{ rekening, rijen, begin, eind }], of een duidelijke fout. */
export function leesAfschrift(tekst) {
  const t = String(tekst || ''), lijst = /<(\w+:)?BkToCstmrStmt/.test(t) ? leesCamt(t) : /^:61:/m.test(t) ? leesMt940(t) : leesBankCsv(t);
  return lijst.some((s) => s.rijen.length) ? { fout: null, lijst } : { fout: 'Dit is geen bankafschrift dat we kennen. Download bij de bank een bestand in CAMT.053, MT940 of CSV.', lijst: [] };
}

// ── Welke post? ──
const HERKEN_IN = [
  ['kgb', /kindgebonden/i], ['kinderopvangtoeslag', /kinderopvangtoeslag|\bkot\b/i], ['huurtoeslag', /huurtoeslag/i], ['zorgtoeslag', /zorgtoeslag/i], ['kinderbijslag', /kinderbijslag|\bakw\b/i], ['studiefinanciering', /\bduo\b|studiefinanciering/i],
  ['vakantiegeld', /vakantie(geld|toeslag|uitkering)/i], ['bijstand-bewind', /bijz\w*\.? bijst\w*.*(bewind|mentor|curat)/i], ['bijstand', /bijz\w*\.? bijst|inkomenstoeslag/i], ['alimentatie', /alimentatie|\blbio\b/i],
  ['pensioen', /pensioen|\babp\b|\bpfzw\b|\bbpf|\bpmt\b|\bpme\b/i], ['uitkering', /\buwv\b|\bsvb\b|sociale verzekeringsbank|\baow\b|\bwia\b|\bwajong\b|uitkering|participatiewet|bijstand|sociale dienst/i],
  ['salaris', /salaris|\bloon\b|payroll/i], ['belastingteruggave', /belastingdienst|teruggaaf|teruggave/i], ['rente', /creditrente|spaarrente|\brente\b/i], ['dividend', /dividend/i], ['nalatenschap', /nalatenschap|erfenis/i],
];
const HERKEN_UIT = [
  ['leefgeld', /leefgeld|zakgeld|weekgeld|huishoudgeld/i], ['eigenrisico', /eigen risico/i], ['kinderopvang', /kinderopvang|kinderdagverblijf|\bbso\b/i],
  ['uitvaart', /uitvaart|\bdela\b|monuta|yarden|ardanta/i], ['autoverzekering', /auto ?verzekering/i], ['inboedel', /inboedel|aansprakelijk|opstal|woonverzekering|brandverzekering/i],
  ['zorgverzekering', /zilveren kruis|\bcz\b|\bvgz\b|menzis|\bfbto\b|anderzorg|\bdsw\b|\bohra zorg|onvz|just\b.*zorg|zorgverzeker|zorgpremie|\bunivé zorg|\bdsw\b|stad holland|zorg en zekerheid|salland/i],
  ['energie', /vattenfall|\beneco\b|\bessent\b|greenchoice|budget energie|oxxio|\bengie\b|vandebron|energiedirect|pure energie|\benergie\b|warmtebedrijf/i], ['water', /vitens|waternet|brabant water|\bevides\b|\bpwn\b|\bdunea\b|\boasen\b|waterbedrijf|\bwml\b|\bwmd\b/i],
  ['mobiel', /simyo|lebara|hollandsnieuwe|\bsimpel\b|\bben nl\b|mobiel/i], ['internet', /\bziggo\b|\bkpn\b|\bodido\b|t-mobile|delta fiber|youfone|caiway|internet|vodafone/i],
  ['waterschap', /waterschap|hoogheemraadschap|wetterskip/i], ['gemeente', /gemeentelijke (belasting|heffing)|belastingsamenwerking|cocensus|\bgblt\b|\bbsgw\b|\bbghu\b|sabewa|gbtwente|afvalstoffen|rioolheffing|^gemeente /i],
  ['wegenbelasting', /motorrijtuigen|wegenbelasting|\bmrb\b/i], ['boetes', /\bcjib\b|justitieel incasso|\bboete\b/i], ['wmo', /\bcak\b|\bwmo\b/i],
  ['bewindvoerder', /bewindvoer|beschermingsbewind|\bcurator\b/i], ['mentor', /mentorschap|\bmentor\b/i], ['boedel', /boedelafdracht|boedelrekening|\bwsnp\b|\bmsnp\b/i],
  ['schulden', /deurwaarder|\bincasso ?bureau|incassobureau|kredietbank|flanderijn|\blavg\b|syncasso|\bggn\b|aflossing|betalingsregeling|regeling dossier/i], ['hypotheek', /hypothe/i],
  ['huur', /\bhuur\b|woonstichting|woningstichting|woningcorporatie|wooncorporatie|woonbedrijf|woningbouw|wonen/i], ['medisch', /apotheek|tandarts|fysio|famed|infomedics|ziekenhuis|huisarts|opticien/i],
  ['inkomstenbelasting', /inkomstenbelasting|\bbelastingdienst\b.*\b(ib|aanslag)\b/i], ['bankkosten', /kosten .*(rekening|pakket)|basispakket|betaalpakket|oranjepakket|rekeningkosten/i], ['debetrente', /debetrente|rente rood/i],
  ['reiskosten', /ns groep|ns reizigers|ov-chip|translink|\barriva\b|\bgvb\b|\bqbuzz\b|connexxion|\btaxi/i], ['dieren', /dierenarts|dierenkliniek/i], ['hobby', /spotify|netflix|videoland|disney|contributie|sportschool|basic-?fit|abonnement|bibliotheek|loterij/i],
  ['juridisch', /advocaat|griffie|rechtsbijstand/i], ['kleding', /zeeman|\bh ?& ?m\b|c ?& ?a\b|primark|wibra|zalando|scapino/i],
];
const SPAAR = /spaarrekening|naar sparen|van sparen|oranje ?spaar/i;
/** Voorstel voor de post; leeg als we het niet zeker weten. Eigen keuzes van het kantoor gaan voor. */
export const sleutelVan = (r) => `${r.bedrag < 0 ? 'uit' : 'in'}:${(r.naam || r.tekst || r.tegen || 'onbekend').toLowerCase().replace(/\d{3,}/g, '').replace(/[^a-zà-ÿ0-9 ]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50)}`;
export function postVan(r, { keuzes = {}, eigen = new Set() } = {}) {
  if (r.tegen && eigen.has(r.tegen)) return EIGEN[0];
  const k = keuzes[sleutelVan(r)]; if (k) return k;
  const t = `${r.naam} ${r.tekst}`;
  if (SPAAR.test(t)) return EIGEN[0];
  return (r.bedrag < 0 ? HERKEN_UIT : HERKEN_IN).find(([, re]) => re.test(t))?.[0] || '';
}

/** Dezelfde betaling in twee bestanden telt één keer; twee gelijke betalingen in één bestand tellen twee keer. */
export function voegSamen(bestanden) {
  const per = new Map();
  for (const s of bestanden.flat()) {
    const r = per.get(s.rekening) || { rekening: s.rekening, tel: new Map(), saldi: [] }; per.set(s.rekening, r);
    const hier = new Map();
    for (const x of s.rijen) { const k = [x.datum, x.bedrag, x.tegen, x.naam, x.tekst].join('|'); hier.set(k, [...(hier.get(k) || []), x]); }
    for (const [k, l] of hier) if (l.length > (r.tel.get(k)?.length || 0)) r.tel.set(k, l);
    if (s.begin && s.eind) r.saldi.push([s.begin, s.eind]);
  }
  return [...per.values()].map((r) => ({ rekening: r.rekening, rijen: [...r.tel.values()].flat().sort((a, b) => a.datum.localeCompare(b.datum)),
    saldi: r.saldi.sort((a, b) => a[0].datum.localeCompare(b[0].datum) || a[1].datum.localeCompare(b[1].datum)) }));
}

/** Alles van één jaar opgeteld per post, met wat nog gekozen moet worden en of de saldi kloppen. Bedragen in euro. */
export function verantwoording(rekeningen, jaar, keuzes = {}) {
  const eigen = new Set(rekeningen.map((r) => r.rekening).filter(Boolean)), bij = {}, af = {}, open = new Map(), tel = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  let n = 0, tussen = 0, van1 = '', tot1 = '', begin = 0, eind = 0, saldoBekend = rekeningen.length > 0;
  for (const r of rekeningen) {
    const van = r.rijen.filter((x) => x.datum.slice(0, 4) === String(jaar)), voor = r.rijen.filter((x) => x.datum < `${jaar}-01-01`);
    for (const x of van) {
      n++; if (!van1 || x.datum < van1) van1 = x.datum; if (x.datum > tot1) tot1 = x.datum;
      const post = postVan(x, { keuzes, eigen });
      if (post === EIGEN[0]) { tussen += x.bedrag; continue; }
      if (!post) { const k = sleutelVan(x), o = open.get(k) || { sleutel: k, naam: x.naam || x.tekst.slice(0, 60) || 'Zonder naam', bij: x.bedrag >= 0, aantal: 0, bedrag: 0, tekst: x.tekst.slice(0, 90) }; o.aantal++; o.bedrag += Math.abs(x.bedrag); open.set(k, o); continue; }
      // Geld terug op een uitgave (of andersom) gaat van die post af
      const naar = INKOMSTEN.some(([id]) => id === post) ? bij : af, teken = naar === bij ? 1 : -1;
      naar[post] = (naar[post] || 0) + teken * x.bedrag;
    }
    const s = r.saldi[0];
    if (!s) { saldoBekend = false; continue; }
    const b = s[0].bedrag + voor.reduce((a, x) => a + x.bedrag, 0); begin += b; eind += b + van.reduce((a, x) => a + x.bedrag, 0);
  }
  const laatste = saldoBekend && rekeningen.every((r) => { const l = r.saldi[r.saldi.length - 1]; return r.saldi[0][0].bedrag + r.rijen.reduce((a, x) => a + (x.datum <= l[1].datum ? x.bedrag : 0), 0) === l[1].bedrag; });
  const naarEuro = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v / 100]));
  const rest = (b) => [...open.values()].reduce((a, o) => a + (o.bij === b ? o.bedrag : 0), 0);
  return { jaar: Number(jaar), aantal: n, van: van1, tot: tot1, in: naarEuro(bij), uit: naarEuro(af), totaalIn: (tel(bij) + rest(true)) / 100, totaalUit: (tel(af) + rest(false)) / 100, eigen: tussen / 100,
    open: [...open.values()].map((o) => ({ ...o, bedrag: o.bedrag / 100 })).sort((a, b) => b.bedrag - a.bedrag), begin: saldoBekend ? begin / 100 : null, eind: saldoBekend ? eind / 100 : null, klopt: saldoBekend ? laatste : null };
}
export const POSTKEUZE = { in: [...INKOMSTEN, EIGEN], uit: [...UITGAVEN, EIGEN] };
