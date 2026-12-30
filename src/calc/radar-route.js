// Eén route langs de checks: Snelcheck → ToeslagenRadar → precies narekenen. Hier staat wat er
// meegaat van de ene naar de andere, zodat niemand iets twee keer hoeft in te vullen.
//   weet = vragen waarvan het antwoord al vaststaat; die slaat de Radar over
// Het gaat via sessionStorage: alleen op dit apparaat, alleen na een klik.
import { grenzen } from './vermogenscheck.js';

export const VRAGEN = ['partner', 'leeftijd', 'wonen', 'huur', 'mede', 'aantal', 'leeftijden', 'opvang', 'inkomen', 'spaargeld', 'speelt', 'krijgt', 'plaats'];
export const TOESLAGEN = ['zorgtoeslag', 'huurtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag'];

/** Van de Snelcheck. Samenwonen is nog geen toeslagpartner: bij 'ja' blijft die vraag staan, alvast ingevuld. */
export function uitSnelcheck(a) {
  const partner = a.partner === 'ja' || a.partner === true ? true : a.partner === 'nee' || a.partner === false ? false : null;
  const weet = [];
  if (partner === false) weet.push('partner');
  if (a.huurt) weet.push('wonen');
  if (!a.kinderen) weet.push('aantal', 'leeftijden', 'opvang');
  return { van: 'snelcheck', partner, wonen: a.huurt ? 'huur' : null, aantal: a.kinderen ? null : 0, kinderen: [], opvang: a.kinderen && a.opvang ? true : null, klasse: a.klasse === null || a.klasse === undefined ? null : Number(a.klasse), weet };
}

/** Van een rekenhulp. d = de gelezen velden uit app.js. Wat een formulier niet vraagt, weten we niet. */
export function uitRekenhulp(calc, d) {
  const uit = { van: calc, partner: null, leeftijd: null, wonen: null, kaleHuur: null, aangepast: !!d.aangepasteWoning, medebewoners: 0, inkomenMedebewoners: null, aantal: null, kinderen: [], opvang: null, opvangUren: null, inkomen: null, spaargeld: null, speelt: [], krijgt: d.voorschot > 0 && TOESLAGEN.includes(calc) ? [calc] : null };
  const weet = new Set();
  const heeft = (...x) => x.forEach((v) => weet.add(v));
  // Alleen als er één volwassene is, is het inkomen van het hele huishouden ook jouw inkomen
  const alleen = calc === 'huurtoeslag' ? Math.round(d.volwassenen || 1) <= 1 : null;

  if (['zorgtoeslag', 'kindgebondenBudget', 'alles'].includes(calc)) { uit.partner = !!d.partner; heeft('partner'); }
  if (alleen) { uit.partner = false; heeft('partner', 'mede'); }
  if (['zorgtoeslag', 'kindgebondenBudget', 'kinderopvangtoeslag', 'alles'].includes(calc) || alleen) { uit.inkomen = d.inkomen ?? null; if (uit.inkomen !== null) heeft('inkomen'); }
  if (['zorgtoeslag', 'kindgebondenBudget', 'alles'].includes(calc) || alleen) {
    const g = grenzen();
    const wie = uit.partner ? 'partner' : 'alleen';
    const v = Number(d.vermogen) || 0;
    uit.spaargeld = v <= g.huurtoeslag[wie] ? 'laag' : v <= Math.min(g.zorgtoeslag[wie], g.kindgebondenBudget[wie]) ? 'midden' : 'hoog';
    heeft('spaargeld');
  }
  if (['huurtoeslag', 'alles'].includes(calc)) {
    uit.leeftijd = d.leeftijd || (d.aow ? 67 : null);
    if (uit.leeftijd !== null) heeft('leeftijd');
    if (calc === 'huurtoeslag' || d.huurt) {
      uit.wonen = 'huur';
      heeft('wonen');
      if (d.kaleHuur > 0) { uit.kaleHuur = d.kaleHuur; heeft('huur'); }
    }
  }
  if (calc === 'alles' && d.huurt) { uit.medebewoners = d.medebewoners || 0; uit.inkomenMedebewoners = d.medebewoners > 0 ? d.inkomenMedebewoners ?? null : null; heeft('mede'); }
  if (['kindgebondenBudget', 'kinderbijslag', 'alles'].includes(calc)) {
    uit.kinderen = (d.kinderen || []).filter((l) => l < 18);
    uit.aantal = uit.kinderen.length;
    heeft('aantal', 'leeftijden');
    if (!uit.aantal) heeft('opvang');
  }
  if (alleen) {
    // Met hoeveel personen, min jezelf: dat zijn kinderen. Hun leeftijd vraagt dit formulier niet.
    uit.aantal = Math.max(0, Math.round(d.personen || 1) - 1);
    heeft('aantal');
    if (!uit.aantal) heeft('leeftijden', 'opvang');
  }
  if (calc === 'kinderopvangtoeslag' || (calc === 'alles' && uit.aantal > 0)) {
    uit.opvang = calc === 'kinderopvangtoeslag' ? true : !!d.gebruiktOpvang;
    uit.opvangUren = uit.opvang ? d.opvang?.[0]?.uren || null : null;
    if (!uit.opvang || uit.opvangUren) heeft('opvang');
  }
  if (calc === 'alles') uit.speelt = [d.uitkering && 'uitkering', d.langdurigLaag && 'lang'].filter(Boolean);
  uit.weet = VRAGEN.filter((v) => weet.has(v));
  return uit;
}

/** Wat we al weten, in gewone woorden: zo zie je dat je antwoorden echt zijn meegekomen. */
export function weetAl(a, weet, eur) {
  const heeft = new Set(weet);
  const r = [];
  if (heeft.has('partner')) r.push(a.partner ? 'met een toeslagpartner' : 'geen toeslagpartner');
  if (heeft.has('leeftijd') && a.leeftijd) r.push(`${a.leeftijd} jaar`);
  if (heeft.has('wonen') && a.wonen === 'huur') r.push(heeft.has('huur') && a.kaleHuur ? `huurwoning van ${eur(a.kaleHuur)} per maand` : 'huurwoning');
  if (a.aangepast) r.push('aangepaste woning');
  if (heeft.has('aantal')) r.push(!a.aantal ? 'geen kinderen onder de 18' : a.aantal === 1 ? '1 kind' : `${a.aantal} kinderen`);
  if (heeft.has('inkomen') && a.inkomen !== null) r.push(`inkomen ${eur(a.inkomen)} per jaar`);
  if (heeft.has('spaargeld')) r.push({ laag: 'weinig of geen spaargeld', midden: 'spaargeld boven de grens voor huurtoeslag', hoog: 'spaargeld boven de grens' }[a.spaargeld]);
  return r;
}

const CALC = { zorgtoeslag: 'zorgtoeslag', huurtoeslag: 'huurtoeslag', kgb: 'kindgebondenBudget', opvang: 'kinderopvangtoeslag', kinderbijslag: 'kinderbijslag', alles: 'alles' };
/** Van de Radar naar een rekenhulp: [sleutel, velden] zoals app.js ze in dit tabblad onthoudt. */
export function naarRekenhulp(id, a) {
  const calc = CALC[id];
  if (!calc) return null;
  const v = [];
  const zet = (naam, w) => { if (w !== null && w !== undefined && w !== '') v.push([naam, String(w).replace('.', ',')]); };
  const metPartner = ['zorgtoeslag', 'kindgebondenBudget', 'alles'].includes(calc);
  const kinderen = a.kinderen || [];
  if (metPartner && a.partner !== null) zet('partner', a.partner ? 'ja' : 'nee');
  if (calc === 'huurtoeslag') {
    const volwassenen = 1 + (a.partner ? 1 : 0) + (a.medebewoners || 0);
    if (a.aangepast) v.push(['aangepasteWoning', 'ja']);
    zet('kaleHuur', a.kaleHuur); zet('volwassenen', volwassenen); zet('personen', volwassenen + kinderen.length);
    if (a.inkomen !== null) zet('inkomen', a.inkomen + (a.inkomenMedebewoners || 0));
  } else if (calc !== 'kinderbijslag') zet('inkomen', a.inkomen);
  if (['huurtoeslag', 'alles'].includes(calc)) { zet('leeftijd', a.leeftijd); if (a.leeftijd >= 67) v.push(['aow', 'ja']); }
  if (calc === 'alles') {
    if (a.wonen) zet('huurt', a.wonen === 'huur' ? 'ja' : 'nee');
    if (a.wonen === 'huur') { zet('kaleHuur', a.kaleHuur); zet('medebewoners', a.medebewoners || 0); zet('inkomenMedebewoners', a.inkomenMedebewoners); }
    if (a.speelt?.includes('uitkering')) v.push(['uitkering', 'ja']);
    if (a.speelt?.includes('lang')) v.push(['langdurigLaag', 'ja']);
  }
  if (['kindgebondenBudget', 'kinderbijslag', 'alles'].includes(calc) && kinderen.length) {
    zet('aantalKinderen', kinderen.length);
    kinderen.forEach((l, i) => zet(`kind${i + 1}`, l));
  }
  if (calc === 'kinderopvangtoeslag' || (calc === 'alles' && a.opvang)) { if (calc === 'alles') zet('gebruiktOpvang', 'ja'); zet('uren', a.opvangUren); }
  return [`tb-invoer-${calc}`, v];
}

/** Van de Kansencheck naar de Radar: de keuzes staan achter # en gaan dus niet naar een server. */
export function kansenNaarRadar(gekozen) {
  const h = new URLSearchParams();
  const speelt = gekozen.filter((k) => ['student', 'inkomen', 'energie', 'warmtenet', 'laadpaal', 'zon', 'verbouwen', 'zorgkosten', 'schulden', 'zzp'].includes(k));
  if (gekozen.includes('huur') !== gekozen.includes('koop')) h.set('wonen', gekozen.includes('huur') ? 'huur' : 'koop');
  if (gekozen.includes('opvang')) h.set('opvang', 'ja');
  if (speelt.length) h.set('speelt', speelt.join(','));
  const t = h.toString().replace(/%2C/g, ',');
  return `/toeslagenradar/${t ? `#${t}` : ''}`;
}

/** Welke vragen zijn al beantwoord? Leeg is leeg: wat we niet weten, blijft een vraag. */
export function weetUit(a) {
  const n = a.kinderen?.length || a.aantal || 0;
  const heeft = { partner: a.partner !== null, leeftijd: a.leeftijd !== null, wonen: !!a.wonen, huur: a.wonen ? a.wonen !== 'huur' || a.kaleHuur !== null : false, mede: !!a.wonen && a.wonen !== 'huur',
    aantal: n > 0 || a.aantal === 0, leeftijden: a.aantal === 0 || (a.kinderen?.length > 0 && !a.geschat?.length), opvang: a.opvang !== null || a.aantal === 0, inkomen: a.inkomen !== null, spaargeld: !!a.spaargeld, krijgt: Array.isArray(a.krijgt), plaats: !!a.gemeente };
  return VRAGEN.filter((v) => heeft[v]);
}

/** Nieuwe antwoorden aanvullen op wat er al stond. Wat een check niet vroeg, wist nooit iets uit je overzicht. */
export function vulAan(oud, nieuw) {
  const weet = new Set(nieuw.weet || []);
  const uit = { ...oud };
  for (const k of ['partner', 'leeftijd', 'wonen', 'kaleHuur', 'inkomenMedebewoners', 'opvang', 'opvangUren', 'inkomen', 'spaargeld', 'gemeente']) if (nieuw[k] !== null && nieuw[k] !== undefined) uit[k] = nieuw[k];
  if (nieuw.aangepast) uit.aangepast = true;
  if (weet.has('mede')) { uit.medebewoners = nieuw.medebewoners || 0; uit.inkomenMedebewoners = uit.medebewoners ? nieuw.inkomenMedebewoners ?? oud.inkomenMedebewoners ?? null : null; }
  const had = oud.kinderen?.length || oud.aantal || 0;
  if (nieuw.kinderen?.length) { uit.kinderen = nieuw.kinderen; uit.aantal = null; uit.geschat = nieuw.geschat || []; } else if (nieuw.aantal !== null && nieuw.aantal !== undefined && nieuw.aantal !== had) {
    // Alleen het aantal is anders: de leeftijden die we al hadden, houden we
    uit.kinderen = (oud.kinderen || []).slice(0, nieuw.aantal); uit.geschat = (oud.geschat || []).filter((i) => i < nieuw.aantal);
    while (uit.kinderen.length < nieuw.aantal) { uit.geschat.push(uit.kinderen.length); uit.kinderen.push(8); }
    uit.aantal = nieuw.aantal ? null : 0;
    if (!nieuw.aantal) { uit.opvang = null; uit.opvangUren = null; }
  }
  uit.speelt = [...new Set([...(oud.speelt || []), ...(nieuw.speelt || [])])];
  if (Array.isArray(nieuw.krijgt)) uit.krijgt = nieuw.krijgt;
  return uit;
}

/** Wat een andere pagina achter # meegeeft: /toeslagenradar/#gemeente=Zwolle&speelt=energie&partner=nee&kinderen=1 */
export function uitHash(hash) {
  const h = new URLSearchParams(String(hash || '').replace(/^#/, ''));
  if (!['gemeente', 'speelt', 'wonen', 'partner', 'kinderen', 'opvang'].some((k) => h.get(k))) return null;
  const jn = (x) => (x === 'ja' ? true : x === 'nee' ? false : null);
  const aantal = /^\d$/.test(h.get('kinderen') || '') ? Number(h.get('kinderen')) : null;
  return { partner: jn(h.get('partner')), wonen: ['huur', 'kamer', 'koop', 'anders'].includes(h.get('wonen')) ? h.get('wonen') : null, aantal, opvang: jn(h.get('opvang')), speelt: (h.get('speelt') || '').split(',').filter(Boolean), gemeente: (h.get('gemeente') || '').slice(0, 40) || null, weet: [] };
}

const ID_VAN = Object.fromEntries(Object.entries(CALC).map(([id, calc]) => [calc, id]));
/** Een rekenhulp die je los opent: dezelfde velden, ingevuld met je overzicht. */
export const veldenVoor = (calc, a) => (ID_VAN[calc] ? naarRekenhulp(ID_VAN[calc], a)?.[1] || null : null);

/** Van je overzicht naar de knoppen van de Kansencheck. */
export function kansenUit(a) {
  const n = a.kinderen?.length || a.aantal || 0;
  return [(a.wonen === 'huur' || a.wonen === 'kamer') && 'huur', a.wonen === 'koop' && 'koop', (a.speelt?.includes('uitkering') || a.speelt?.includes('lang')) && 'laag', n > 0 && 'kinderen', a.opvang === true && 'opvang', a.leeftijd >= 67 && 'aow',
    ...(a.speelt || []).filter((x) => !['uitkering', 'lang'].includes(x))].filter(Boolean);
}
