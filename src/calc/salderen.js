// Einde salderen (1 januari 2027): wat kost het je, en wat levert zelf meer
// stroom gebruiken op (bijvoorbeeld met een thuisbatterij)?
// Alle bedragen vult de gebruiker zelf in (jaarafrekening en contract); er
// staan hier bewust geen "gemiddelde" tarieven in. Regels: rijksoverheid.nl,
// Salderingsregeling (gecontroleerd op 23 december 2026).

export const EINDE_SALDEREN = '2027-01-01';
// Tot 2030 is de terugleververgoeding minimaal 50% van het kale leveringstarief
export const MINIMALE_VERGOEDING_TOT_2030 = 0.5;

// "0,25" of "1.234,5" of "1234.5" → getal
export function getal(v) {
  if (typeof v === 'number') return Number.isFinite(v) ? v : NaN;
  let s = String(v ?? '').trim().replace(/[€\s]/g, '');
  if (!s) return NaN;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
}

const rond = (x) => Math.round(x * 100) / 100;

// i: { terug, afname, prijs, vergoeding, kosten, extra?, batterij? }
// terug/afname/extra in kWh per jaar; prijs/vergoeding/kosten in euro per kWh; batterij in euro
export function salderen(i) {
  const terug = getal(i.terug);
  const afname = getal(i.afname);
  const prijs = getal(i.prijs);
  const vergoeding = getal(i.vergoeding);
  const kosten = Number.isNaN(getal(i.kosten)) ? 0 : getal(i.kosten);
  const fouten = [];
  if (!(terug >= 0 && terug <= 100000)) fouten.push('terug');
  if (!(afname >= 0 && afname <= 100000)) fouten.push('afname');
  if (!(prijs > 0 && prijs < 3)) fouten.push('prijs');
  if (!(vergoeding >= 0 && vergoeding < 3)) fouten.push('vergoeding');
  if (!(kosten >= 0 && kosten < 3)) fouten.push('kosten');
  if (fouten.length) return { fouten };

  const netto = vergoeding - kosten; // wat één teruggeleverde kWh vanaf 2027 oplevert (kan negatief zijn)
  // Tot en met 2026: wegstrepen tegen verbruik; over een overschot krijg je een vergoeding
  const gesaldeerd = Math.min(terug, afname);
  const overschot = Math.max(0, terug - afname);
  const waardeOud = gesaldeerd * prijs + overschot * netto;
  // Vanaf 2027: alles wat je teruglevert tegen de netto vergoeding
  const waardeNieuw = terug * netto;
  const verschil = waardeOud - waardeNieuw;

  // Zelf meer gebruiken (batterij, of overdag wassen en laden): elke kWh die je niet
  // teruglevert maar zelf gebruikt, scheelt je de stroomprijs in plaats van de netto vergoeding
  const extraRuw = getal(i.extra);
  const extra = extraRuw > 0 ? Math.min(extraRuw, terug) : 0;
  const perExtraKwh = prijs - netto;
  const besparingExtra = extra * perExtraKwh;
  const batterij = getal(i.batterij);
  const terugverdienjaren = batterij > 0 && besparingExtra > 0 ? Math.round((batterij / besparingExtra) * 10) / 10 : null;

  return {
    fouten: [],
    netto: rond(netto),
    nettoNegatief: netto < 0,
    gesaldeerd,
    overschot,
    waardeOud: rond(waardeOud),
    waardeNieuw: rond(waardeNieuw),
    verschilPerJaar: rond(verschil),
    verschilPerMaand: rond(verschil / 12),
    extra,
    perExtraKwh: rond(perExtraKwh),
    besparingExtra: rond(besparingExtra),
    terugverdienjaren,
  };
}
