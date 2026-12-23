// AbonnementenBuddy: wat kosten je abonnementen samen, en wanneer moet je
// opzeggen? Alles rekent en blijft in de browser.
// Regel: na de eerste contractperiode mag een consumentenabonnement alleen
// stilzwijgend verlengd worden voor onbepaalde tijd, met een opzegtermijn van
// hooguit 1 maand (Burgerlijk Wetboek, artikel 6:236, onder j).
const isoDatum = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? s : null);

export function getal(v) {
  if (typeof v === 'number') return v;
  const t = String(v ?? '').replace(/[€\s]/g, '');
  if (!t) return NaN;
  const nl = /,\d{1,2}$/.test(t) || /\.\d{3}(\D|$)/.test(t);
  return Number(nl ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''));
}

// Datum min een aantal maanden (31 maart min 1 maand = 28/29 februari)
export function minMaanden(iso, n) {
  const [j, m, d] = iso.split('-').map(Number);
  const doelMaand = m - 1 - n;
  const jaar = j + Math.floor(doelMaand / 12);
  const maand = ((doelMaand % 12) + 12) % 12;
  const laatste = new Date(Date.UTC(jaar, maand + 1, 0)).getUTCDate();
  return `${jaar}-${String(maand + 1).padStart(2, '0')}-${String(Math.min(d, laatste)).padStart(2, '0')}`;
}

export function schoon(a) {
  const bedrag = getal(a?.bedrag);
  const per = a?.per === 'jaar' ? 'jaar' : 'maand';
  const termijn = Math.max(0, Math.min(12, Math.round(Number(a?.termijn ?? 1)) || 0));
  return {
    id: String(a?.id || Math.random().toString(36).slice(2, 10)).slice(0, 20),
    naam: String(a?.naam || '').trim().slice(0, 60),
    bedrag: Number.isFinite(bedrag) && bedrag >= 0 ? Math.round(bedrag * 100) / 100 : NaN,
    per,
    tot: isoDatum(a?.tot),
    termijn,
  };
}

export function overzicht(lijst, vandaag = new Date().toISOString().slice(0, 10)) {
  const items = lijst.map(schoon).filter((a) => a.naam && Number.isFinite(a.bedrag)).map((a) => {
    const perMaand = a.per === 'jaar' ? a.bedrag / 12 : a.bedrag;
    const vast = a.tot && a.tot >= vandaag;
    const opzeggenVoor = vast ? minMaanden(a.tot, a.termijn) : null;
    return {
      ...a,
      perMaand: Math.round(perMaand * 100) / 100,
      perJaar: Math.round(perMaand * 12 * 100) / 100,
      vast,
      opzeggenVoor,
      opzegTeLaat: !!(opzeggenVoor && opzeggenVoor < vandaag),
      // Na de eerste periode mag de opzegtermijn hooguit 1 maand zijn
      termijnTeLang: !vast && a.termijn > 1,
    };
  });
  const perMaand = items.reduce((s, a) => s + a.perMaand, 0);
  return { items, perMaand: Math.round(perMaand * 100) / 100, perJaar: Math.round(perMaand * 12 * 100) / 100 };
}
