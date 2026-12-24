// Sales, deel 2: wie gebruikt de rekenhulp op zijn eigen website? Dat is het sterkste teken van
// interesse dat er is, en het kost niemand een telefoontje. We kennen alleen de domeinnaam van de
// website en hoe vaak de rekenhulp daar is geopend en gebruikt; niets over de bezoekers.
import { iso } from '../kern.js';

// Zeker genoeg om 'doet mee' te noemen: op drie verschillende dagen en minstens tien keer geopend
export const DOET_MEE = { dagen: 3, geopend: 10 };
const NIET = /(^|\.)(toeslagbuddy\.nl|github\.io|googleusercontent\.com|translate\.goog|web\.archive\.org|localhost)$/;

export function beoordeel(rijen) {
  const per = {};
  for (const r of rijen) {
    const host = String(r.naam).replace(/^www\./, '');
    if (NIET.test(host)) continue;
    const x = (per[host] ||= { host, geopend: 0, vorig: 0, berekend: 0, dagen: 0, soorten: [] });
    if (/\/berekend\/$/.test(r.pagina)) { x.berekend += r.nu; continue; }
    x.geopend += r.nu; x.vorig += r.vorig; x.dagen = Math.max(x.dagen, r.dagen);
    const s = r.pagina.split('/')[2];
    if (r.nu && !x.soorten.includes(s)) x.soorten.push(s);
  }
  return Object.values(per).map((x) => ({
    ...x, meedoen: Math.max(x.geopend, x.vorig) >= DOET_MEE.geopend && (x.dagen >= DOET_MEE.dagen || x.vorig >= DOET_MEE.geopend),
    stand: !x.geopend && x.vorig ? 'gestopt' : x.vorig >= DOET_MEE.geopend && x.geopend >= x.vorig * 1.5 ? 'groeit' : x.geopend ? 'actief' : 'stil',
  })).sort((a, b) => b.geopend - a.geopend);
}

const ACTIE = {
  gestopt: 'De rekenhulp wordt daar niet meer gebruikt. Vraag wat er misging (alleen als mailen of bellen mag)',
  groeit: 'Gebruik groeit. Vraag of ze een versie in eigen kleuren willen, en wat die waard is',
  actief: 'Gebruikt de rekenhulp. Vraag wat er beter kan',
};

export async function gebruik({ opslag, nu }) {
  const lijst = beoordeel(await opslag.sql(`select naam, pagina, coalesce(sum(aantal) filter (where dag > current_date - 28), 0)::int as nu, coalesce(sum(aantal) filter (where dag <= current_date - 28), 0)::int as vorig,
    count(distinct dag) filter (where dag > current_date - 28)::int as dagen from agents.teller where soort = 'gebruik' and naam <> 'overig' and dag > current_date - 56 group by naam, pagina`));
  const vorige = await opslag.geheugen('gebruik', { sites: [] });
  const doet = lijst.filter((x) => x.meedoen);
  const bekend = Object.fromEntries((await opslag.sql(`select sleutel, organisatie, segment, status from agents.leads where soort = 'klant'`)).map((l) => [l.sleutel, l]));
  // Een subdomein (ouders.zonnetje.nl) hoort bij dezelfde organisatie
  const bij = (host) => bekend[host] || bekend[host.split('.').slice(-2).join('.')];
  // Een website die we niet kennen, kan ook een grap zijn: hoogstens tien nieuwe per keer
  let onbekend = 0;
  const leads = doet.filter((x) => bij(x.host) || onbekend++ < 10).slice(0, 40).map((x) => {
    const l = bij(x.host);
    return {
      sleutel: l?.sleutel || x.host, organisatie: l?.organisatie || x.host, website: `https://${x.host}/`, segment: l?.segment || (x.soorten.includes('kinderopvang') ? 'kinderopvang' : 'organisaties'),
      status: x.stand === 'gestopt' ? 'nieuw' : 'pilot', koopintentie: 80, score: 90, productfit: 95, kanaal: 'rekenhulp', bron: 'Rekenhulp op hun eigen website (eigen telling)', vervolgactie: ACTIE[x.stand] || ACTIE.actief,
      kenmerken: { gebruik: { geopend: x.geopend, berekend: x.berekend, vorige_periode: x.vorig, stand: x.stand, op: iso(nu) } },
    };
  });
  await opslag.onthoud('gebruik', { op: iso(nu), sites: lijst.slice(0, 100), actief: doet.filter((x) => x.geopend).length, gestopt: doet.filter((x) => x.stand === 'gestopt').length, groeit: doet.filter((x) => x.stand === 'groeit').length });
  const was = new Set(vorige.sites.filter((x) => x.meedoen).map((x) => `${x.host}:${x.stand}`));
  const nieuw = doet.filter((x) => !was.has(`${x.host}:${x.stand}`)).length;
  return {
    samenvatting: lijst.length ? `De rekenhulp staat op ${lijst.length} andere websites; ${doet.filter((x) => x.geopend).length} gebruiken hem echt${doet.some((x) => x.stand === 'gestopt') ? `, ${doet.filter((x) => x.stand === 'gestopt').length} gestopt` : ''}.` : 'Nog geen andere website gebruikt de rekenhulp.',
    leads, nieuw,
  };
}
