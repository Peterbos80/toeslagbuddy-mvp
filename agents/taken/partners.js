// Partnership: welke onderwerpen hebben nog geen goedgekeurde partner, en wie kan ons bij zijn achterban brengen?
import { domein, leadscore } from '../kern.js';

export const ONDERWERPEN = { zorgverzekering: 10, energie: 9, internet: 7, mobiel: 6, verzekeringen: 5, laadpaal: 4, verduurzamen: 5, boekhouden: 4, verhuizen: 2, kinderopvang: 3, belastinghulp: 3 };

export async function dekking({ opslag, lees }) {
  const heeft = new Set();
  for (const n of ['daisycon', 'tradetracker', 'awin']) {
    const d = lees(`data/partners/${n}.json`);
    for (const k of [...Object.keys(d?.links || {}), ...Object.keys(d?.tools || {})]) heeft.add(k);
  }
  const mist = Object.entries(ONDERWERPEN).filter(([k]) => !heeft.has(k)).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  const oud = await opslag.geheugen('dekking', { heeft: [] });
  await opslag.onthoud('dekking', { heeft: [...heeft].sort(), mist });
  const erbij = [...heeft].filter((k) => !oud.heeft.includes(k)), weg = oud.heeft.filter((k) => !heeft.has(k));
  return {
    samenvatting: `Partner voor ${[...heeft].sort().join(', ') || 'nog niets'}. Nog zonder: ${mist.join(', ') || 'niets'}.${erbij.length ? ` Nieuw: ${erbij.join(', ')}.` : ''}${weg.length ? ` Verdwenen: ${weg.join(', ')}.` : ''}`,
    nieuw: erbij.length + weg.length,
    vervolg: weg.map((k) => ({ sleutel: `partner-weg:${k}`, soort: 'partners.dekking', agent: 'partners', uitvoerder: 'claude', invoer: { titel: `Partnerlink voor ${k} is verdwenen: controleer de pagina`, reden: 'campagne gestopt of afgekeurd' } })),
  };
}

export async function kansen({ opslag, lees }) {
  const { kansen: lijst } = lees('data/agents/partnerkansen.json');
  const leads = lijst.map((k) => ({
    sleutel: domein(k.website), soort: 'partner', organisatie: k.organisatie, website: k.website, segment: k.segment, behoefte: `${k.behoefte}. Model: ${k.model}.`, productfit: k.productfit,
    score: leadscore({ productfit: k.productfit, waarde: 1000, contactroute: k.website }), status: 'gekwalificeerd', bron: k.website, kanaal: 'onderzoek', vervolgactie: 'Bellen: vraag wie over hulpmiddelen voor leden gaat',
    voorstel: `BELBRIEFJE
1. "Goedemiddag, met Peter Bos van ToeslagBuddy, een gratis site over toeslagen. Wie gaat er bij ${k.organisatie} over hulpmiddelen voor jullie achterban?"
2. Waarom zij: ${k.behoefte.toLowerCase()}.
3. Voorstel: ${k.model.toLowerCase()}. Gratis, zonder verplichtingen.
4. "Mag ik u de link mailen?" Alleen mailen na een ja.`,
  }));
  return { samenvatting: `${leads.length} partnerkansen bijgehouden.`, leads, nieuw: null };
}
