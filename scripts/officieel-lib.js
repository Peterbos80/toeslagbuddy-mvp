// Officiële bedragen uit de bronpagina's halen (Dienst Toeslagen, Rijksoverheid,
// Ministerie van VRO) en streng controleren voordat ze op de site komen.
// Alleen pure functies: getest met vaste kopieën van de bronpagina's
// (test/fixtures/officieel). Het ophalen zelf staat in scripts/officieel.js.

const ENT = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', euro: '€', '#39': "'", apos: "'" };
export const tekstVan = (h) =>
  String(h)
    .replace(/<br\s*\/?>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&(#x?[0-9a-f]+|\w+);/gi, (m, e) => {
      if (e[0] === '#') return String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)));
      return ENT[e.toLowerCase()] ?? m;
    })
    .replace(/[\u00a0\u202f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/** "€ 1.234,56" → 1234.56; "-€ 47,57" → -47.57; "96,0%" → 0.96 */
export function getal(s) {
  const t = String(s).replace(/\s/g, '');
  const pct = t.endsWith('%');
  const neg = /^-|^−/.test(t);
  const m = t.match(/\d[\d.]*(,\d+)?/);
  if (!m) return null;
  const n = Number(m[0].replace(/\./g, '').replace(',', '.'));
  const v = neg ? -n : n;
  return pct ? Math.round((v / 100) * 10000) / 10000 : v;
}

/** Alle tabellen met hun titel (caption, anders de laatste koppen ervoor) en rijen als tekst. */
export function tabellen(html) {
  const uit = [];
  const re = /<table[\s\S]*?<\/table>/gi;
  let m;
  while ((m = re.exec(html))) {
    const t = m[0];
    const cap = t.match(/<caption[^>]*>([\s\S]*?)<\/caption>/i);
    const ervoor = html.slice(Math.max(0, m.index - 3000), m.index);
    const koppen = [...ervoor.matchAll(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi)].map((k) => tekstVan(k[1]));
    const rijen = [...t.matchAll(/<tr[\s\S]*?<\/tr>/gi)].map((r) => [...r[0].matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((c) => tekstVan(c[1])));
    uit.push({ titel: cap ? tekstVan(cap[1]) : '', koppen: koppen.slice(-2), rijen });
  }
  return uit;
}

/** Zorgtoeslag: de tabellen 'Tabel zorgtoeslag per maand <jaar>' (eerst alleen, dan met partner). */
export function zorgtoeslagTabellen(html, jaar) {
  const t = tabellen(html).filter((x) => x.titel.includes(`per maand ${jaar}`));
  const rijen = (x) => x.rijen.map((r) => [getal(r[0]), getal(r[1])]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  const partner = t.find((x) => /toeslagpartner/i.test(x.rijen[0]?.join(' ') || ''));
  const alleen = t.find((x) => x !== partner);
  if (!alleen || !partner) throw new Error(`zorgtoeslagtabellen ${jaar} niet gevonden`);
  return { alleen: rijen(alleen), partner: rijen(partner) };
}

/** Vermogensgrenzen uit de tekst: eerst alleen, dan met toeslagpartner. Zinnen over het vorige jaar tellen niet mee. */
export function vermogensgrenzen(html, jaar) {
  const tekst = tekstVan(html.replace(/<script[\s\S]*?<\/script>/gi, ''));
  const start = tekst.search(new RegExp(`in ${jaar}[^.]{0,160}€`, 'i'));
  if (start < 0) throw new Error(`geen vermogensgrens voor ${jaar} gevonden`);
  const stuk = tekst
    .slice(start, start + 700)
    .split(/(?<=\.)\s+(?=[A-Z€])/)
    .filter((z) => !new RegExp(`^In ${jaar - 1} was`, 'i').test(z));
  const bedragen = stuk.join(' ').match(/€ ?\d{1,3}(?:\.\d{3})+/g) || [];
  const [alleen, partner] = bedragen.map(getal);
  if (!alleen || !partner) throw new Error(`vermogensgrenzen ${jaar} onvolledig`);
  return { alleen, partner };
}

/** Huurtoeslagparameters (Ministerie van VRO): de tabel onder de kop met het jaartal. */
export function huurtoeslagParameters(html, jaar) {
  const t = tabellen(html).find((x) => x.koppen.at(-1) === String(jaar) || x.titel.includes(String(jaar)) && !x.titel.includes(String(jaar - 1)));
  if (!t) throw new Error(`huurtoeslagparameters ${jaar} niet gevonden`);
  const rij = (naam) => t.rijen.find((r) => r[0].toLowerCase().startsWith(naam.toLowerCase()));
  const een = (naam) => getal(rij(naam)?.[1]);
  const meer = (naam) => getal(rij(naam)?.[2]);
  return {
    inkomensijkpuntEen: een('Inkomensgrens min. eigen bijdrage'),
    inkomensijkpuntMeer: meer('Inkomensgrens min. eigen bijdrage'),
    basishuurEen: een('Minimum basishuur'),
    basishuurMeer: meer('Minimum basishuur'),
    maximaleHuurgrens: een('Huurgrens'),
    aftoppingsgrensKlein: een('Aftoppingsgrens laag'),
    aftoppingsgrensGroot: een('Aftoppingsgrens hoog'),
    kwaliteitskortingsgrens: een('Kwaliteitskortingsgrens'),
    // Jongeren onder 23: de huurtoeslag stopt bij de kwaliteitskortingsgrens
    maximaleHuurgrensJong: een('Kwaliteitskortingsgrens'),
  };
}

/** Kinderopvangtoeslag: maximale uurprijzen en de tabel met vergoedingspercentages. */
export function kinderopvangtoeslag(html, jaar) {
  const t = tabellen(html);
  const prijzen = t.find((x) => /uurprij/i.test(x.titel) && x.titel.includes(String(jaar)));
  const tabel = t.find((x) => /vergoedingspercentage/i.test(x.rijen[0]?.join(' ') || '') && (x.rijen[0] || []).join(' ').includes(String(jaar)));
  if (!prijzen || !tabel) throw new Error(`kinderopvangtoeslag ${jaar} niet gevonden`);
  const prijs = (woord) => getal(prijzen.rijen.find((r) => r[0].toLowerCase().startsWith(woord))?.[1]);
  return {
    maxUurprijs: { dagopvang: prijs('dagopvang'), bso: prijs('buitenschoolse'), gastouder: prijs('gastouder') },
    tabel: tabel.rijen
      .slice(1)
      .map((r) => [/hoger/i.test(r[1]) ? Infinity : getal(r[1]), getal(r[2]), getal(r[3])])
      .filter((r) => r.every((x) => x === Infinity || Number.isFinite(x))),
  };
}

// ── Zorgtoeslag: formule die elke rij van de officiële tabel exact volgt ──
// Per maand = afronden naar beneden van (max − afbouw × (inkomen − drempel)) / 12.
// We zoeken drempel en afbouw waarbij één maximum voor álle rijen past.
function maxBereik(rijen, drempel, afbouw) {
  let lo = -Infinity;
  let hi = Infinity;
  for (const [inkomen, bedrag] of rijen) {
    const af = afbouw * Math.max(0, inkomen - drempel);
    lo = Math.max(lo, 12 * bedrag + af);
    hi = Math.min(hi, 12 * (bedrag + 1) + af);
    if (lo >= hi) return null;
  }
  return [lo, hi];
}
export function zorgtoeslagFormule({ alleen, partner }, { drempels = [28000, 34000], stapDrempel = 4, afbouwen = [0.12, 0.16] } = {}) {
  let beste = null;
  for (let d = drempels[0]; d <= drempels[1]; d += stapDrempel) {
    for (let a = Math.round(afbouwen[0] * 10000); a <= Math.round(afbouwen[1] * 10000); a++) {
      const afbouw = a / 10000;
      const ba = maxBereik(alleen, d, afbouw);
      if (!ba) continue;
      const bp = maxBereik(partner, d, afbouw);
      if (!bp) continue;
      // Ruimste marge = minst gevoelig voor afronding
      const marge = Math.min(ba[1] - ba[0], bp[1] - bp[0]);
      if (!beste || marge > beste.marge) {
        beste = { drempelinkomen: d, afbouwpercentage: afbouw, maxJaarAlleen: Math.round(((ba[0] + ba[1]) / 2) * 10) / 10, maxJaarPartner: Math.round(((bp[0] + bp[1]) / 2) * 10) / 10, marge };
      }
    }
  }
  if (!beste) throw new Error('geen formule die alle rijen van de zorgtoeslagtabel volgt');
  const { marge, ...formule } = beste;
  return formule;
}
export const zorgtoeslagUitFormule = (f, inkomen, partner) =>
  Math.floor(Math.max(0, (partner ? f.maxJaarPartner : f.maxJaarAlleen) - f.afbouwpercentage * Math.max(0, inkomen - f.drempelinkomen)) / 12);

// ── Kindgebonden budget: de jaarlijkse mededeling in de Staatscourant ──
// De percentages staan voor drie jaar vast in de wet (Staatsblad 2024, 433).
const KGB_AFBOUW = { 2026: 0.076, 2027: 0.0805, 2028: 0.085 };
/**
 * Bedragen uit 'Mededeling … van de per 1 januari <jaar> gewijzigde bedragen'.
 * Het drempelinkomen is wettelijk 108% van twaalf keer het minimumloon per
 * maand, naar boven afgerond (met toeslagpartner: plus het bedrag uit lid 8).
 */
export function kindgebondenBudgetBedragen(html, jaar) {
  const t = tekstVan(html);
  const wet = '(?:,? van de Wet op het kindgebonden budget,)';
  const zoek = (naam, re) => {
    const m = t.match(re);
    if (!m) throw new Error(`kindgebonden budget ${jaar}: ${naam} niet gevonden`);
    return m.slice(1).map(getal);
  };
  const EUR = '€ ?(\\d[\\d.]*(?:,\\d+)?)';
  const [minimumloon] = zoek('minimumloon', new RegExp(`wettelijk minimumloon met ingang van 1 januari ${jaar} vastgesteld op ${EUR} bruto per maand`));
  const [alleen, partner] = zoek('vermogen', new RegExp(`genoemd in artikel 1, vierde lid${wet} bedragen ${EUR},? respectievelijk ${EUR}`));
  const [eerste, volgende] = zoek('bedrag per kind', new RegExp(`genoemd in artikel 2, tweede lid${wet} bedragen:(?: a\\.)? in onderdeel a: ${EUR}\\.?(?: en)?(?: b\\.)? in onderdeel b: ${EUR}`));
  const lid = (n) => zoek(`artikel 2, ${n} lid`, new RegExp(`genoemd in artikel 2, ${n} lid${wet} bedra(?:agt|gen) ${EUR}`))[0];
  if (eerste !== volgende) throw new Error(`kindgebonden budget ${jaar}: bedrag voor het eerste en volgende kind verschilt (${eerste} en ${volgende})`);
  if (!KGB_AFBOUW[jaar]) throw new Error(`kindgebonden budget ${jaar}: afbouwpercentage nog niet bekend`);
  const drempel = Math.ceil(Math.round(minimumloon * 12 * 108) / 100);
  return {
    bedragPerKind: eerste,
    extra12tot15: lid('vierde'),
    extra16tot17: lid('vijfde'),
    alleenstaandeOuderkop: lid('zesde'),
    drempelinkomenAlleen: drempel,
    drempelinkomenPartner: drempel + lid('achtste'),
    afbouwpercentage: KGB_AFBOUW[jaar],
    vermogen: { alleen, partner },
  };
}

/** Klopt de mededeling met zichzelf en met de vermogensgrens van Dienst Toeslagen? */
export function controleerKgb(b, vermogen) {
  const fout = [];
  const eis = (ok, tekst) => ok || fout.push(`kindgebonden budget: ${tekst}`);
  eis(b.bedragPerKind > 1500 && b.bedragPerKind < 5000, `bedrag per kind ${b.bedragPerKind} onwaarschijnlijk`);
  eis(b.extra12tot15 > 300 && b.extra16tot17 > b.extra12tot15 && b.extra16tot17 < 2500, 'verhoging vanaf 12 of 16 jaar onwaarschijnlijk');
  eis(b.alleenstaandeOuderkop > 2000 && b.alleenstaandeOuderkop < 7000, `alleenstaande-ouderkop ${b.alleenstaandeOuderkop} onwaarschijnlijk`);
  eis(b.drempelinkomenAlleen > 25000 && b.drempelinkomenAlleen < 45000 && b.drempelinkomenPartner > b.drempelinkomenAlleen + 5000 && b.drempelinkomenPartner < b.drempelinkomenAlleen + 20000, 'drempelinkomen onwaarschijnlijk');
  eis(b.afbouwpercentage > 0.05 && b.afbouwpercentage < 0.15, 'afbouwpercentage onwaarschijnlijk');
  eis(b.vermogen.alleen === vermogen.alleen && b.vermogen.partner === vermogen.partner, `vermogensgrens in de Staatscourant (${b.vermogen.alleen} / ${b.vermogen.partner}) wijkt af van Dienst Toeslagen (${vermogen.alleen} / ${vermogen.partner})`);
  return fout;
}

// ── Controles: alleen wat hier doorheen komt, gaat automatisch live ──
const oplopend = (r, i) => i === 0 || r[0] > 0;
export function controleer(d) {
  const fout = [];
  const eis = (ok, tekst) => ok || fout.push(tekst);
  const z = d.zorgtoeslag;
  for (const [soort, rijen] of [['alleen', z.alleen], ['partner', z.partner]]) {
    eis(rijen.length >= 15 && rijen.length <= 80, `zorgtoeslag ${soort}: ${rijen.length} rijen`);
    eis(rijen.every((r, i) => i === 0 || (r[0] > rijen[i - 1][0] && r[1] <= rijen[i - 1][1])), `zorgtoeslag ${soort}: niet oplopend/aflopend`);
    eis(rijen[0][1] >= 80 && rijen[0][1] <= (soort === 'alleen' ? 250 : 450), `zorgtoeslag ${soort}: maximum ${rijen[0][1]} onwaarschijnlijk`);
    for (const [inkomen, bedrag] of rijen) eis(zorgtoeslagUitFormule(z.formule, inkomen, soort === 'partner') === bedrag, `zorgtoeslag ${soort}: formule wijkt af bij ${inkomen}`);
  }
  const v = z.vermogen;
  eis(v.alleen >= 30000 && v.alleen <= 300000 && v.partner > v.alleen && v.partner < v.alleen * 2, 'zorgtoeslag: vermogensgrenzen onwaarschijnlijk');
  const kv = d.kindgebondenBudget.vermogen;
  eis(kv.alleen >= 30000 && kv.partner > kv.alleen, 'kindgebonden budget: vermogensgrenzen onwaarschijnlijk');
  const h = d.huurtoeslag;
  for (const [k, w] of Object.entries(h)) eis(Number.isFinite(w) && w > 0, `huurtoeslag: ${k} ontbreekt`);
  eis(h.basishuurEen > 100 && h.basishuurEen < 400, 'huurtoeslag: basishuur onwaarschijnlijk');
  eis(h.kwaliteitskortingsgrens > h.basishuurEen && h.aftoppingsgrensKlein > h.kwaliteitskortingsgrens && h.aftoppingsgrensGroot >= h.aftoppingsgrensKlein && h.maximaleHuurgrens > h.aftoppingsgrensGroot, 'huurtoeslag: grenzen in verkeerde volgorde');
  eis(h.inkomensijkpuntMeer > h.inkomensijkpuntEen, 'huurtoeslag: inkomensgrenzen in verkeerde volgorde');
  eis(h.vermogensgrensPerPersoon >= 15000 && h.vermogensgrensPerPersoon <= 100000, 'huurtoeslag: vermogensgrens onwaarschijnlijk');
  const k = d.kinderopvangtoeslag;
  eis(Object.values(k.maxUurprijs).every((p) => p > 5 && p < 25), 'kinderopvang: uurprijzen onwaarschijnlijk');
  eis(k.tabel.length >= 30 && k.tabel.at(-1)[0] === Infinity && k.tabel.every(oplopend), 'kinderopvang: tabel onvolledig');
  eis(k.tabel.every((r, i) => r[1] > 0.3 && r[1] <= 0.97 && r[2] > 0.3 && r[2] <= 0.97 && (i === 0 || (r[0] > k.tabel[i - 1][0] && r[1] <= k.tabel[i - 1][1]))), 'kinderopvang: percentages onwaarschijnlijk');
  return fout;
}

/** Hoeveel is er veranderd? Grote sprongen (meer dan 15%) gaan niet automatisch live. */
export function sprongen(oud, nieuw, pad = '') {
  if (!oud || !nieuw) return [];
  if (typeof nieuw === 'number' && typeof oud === 'number') {
    return oud && Number.isFinite(oud) && Number.isFinite(nieuw) && Math.abs(nieuw - oud) / Math.abs(oud) > 0.15 ? [`${pad}: ${oud} → ${nieuw}`] : [];
  }
  if (typeof nieuw !== 'object') return [];
  return Object.keys(nieuw).flatMap((k) => (k === 'opgehaald' || k === 'bronnen' ? [] : sprongen(oud[k], nieuw[k], pad ? `${pad}.${k}` : k)));
}

/** Het gegenereerde JS-bestand (werkt in Node én in de browser). */
export function alsModule(d) {
  const json = JSON.stringify(d, (k, v) => (v === Infinity ? '__ONEINDIG__' : v), 2)
    .replace(/"__ONEINDIG__"/g, 'Infinity')
    // rijen van getallen op één regel, zodat een wijziging in de diff leesbaar is
    .replace(/\[\s*([^\[\]{}"]*?)\s*\]/g, (m, inhoud) => `[${inhoud.split(/\s*,\s*/).join(', ')}]`);
  return `// GEGENEREERD door scripts/officieel.js uit de officiële bronpagina's.
// Niet met de hand aanpassen: de dagelijkse controle overschrijft dit bestand.
export const OFFICIEEL = ${json};
`;
}

const MAAND_NL = ['januari', 'februari', 'maart', 'april', 'mei', 'juni', 'juli', 'augustus', 'september', 'oktober', 'november', 'december'];
const WEEKDAG_NL = ['zondag', 'maandag', 'dinsdag', 'woensdag', 'donderdag', 'vrijdag', 'zaterdag'];
/**
 * Betaaldatums van Dienst Toeslagen: 'Woensdag 20 januari voor de maand februari 2027'.
 * Alleen data die kloppen met de weekdag en met 'een maand vooruit' gaan door.
 */
export function betaaldata(html) {
  const uit = [];
  const re = new RegExp(`(${WEEKDAG_NL.join('|')})\\s+(\\d{1,2})\\s+(${MAAND_NL.join('|')})\\s+voor de maand\\s+(${MAAND_NL.join('|')})\\s+(\\d{4})`, 'gi');
  for (const [, dag, d, m, vm, vj] of tekstVan(html).matchAll(re)) {
    const maand = MAAND_NL.indexOf(m.toLowerCase()), voor = MAAND_NL.indexOf(vm.toLowerCase());
    const jaar = Number(vj) - (voor === 0 ? 1 : 0);
    const datum = new Date(Date.UTC(jaar, maand, Number(d)));
    if ((maand + 1) % 12 !== voor || datum.getUTCDate() !== Number(d) || WEEKDAG_NL[datum.getUTCDay()] !== dag.toLowerCase()) throw new Error(`Betaaldatum klopt niet: ${dag} ${d} ${m} voor ${vm} ${vj}`);
    uit.push({ datum: datum.toISOString().slice(0, 10), voor: `${vj}-${String(voor + 1).padStart(2, '0')}` });
  }
  if (!uit.length) throw new Error('Geen betaaldatums gevonden');
  return uit.sort((a, b) => a.datum.localeCompare(b.datum));
}
/** Nieuwe data erbij; wat al bekend was blijft staan (de officiële pagina haalt oude maanden weg). */
export function voegBetaaldataSamen(oud = [], nieuw = []) {
  const per = new Map([...oud, ...nieuw].map((x) => [x.voor, x]));
  return [...per.values()].sort((a, b) => a.datum.localeCompare(b.datum)).slice(-30);
}
