// Wat is er anders in deze gemeente? Leest uit de officiële regel van de individuele
// inkomenstoeslag de voorwaarden die per gemeente verschillen, steeds met de zin waarop
// het steunt. Niets gevonden betekent: wij schrijven er niets over.
import { artikelen } from './verordening-lib.js';

const nr = (a) => a.kop.match(/\d+[a-z]?/i)[0];
const netjes = (z) => z.replace(/^[\s•–—-]+/, '').replace(/\s+([,.;:])/g, '$1').trim();
const BEGRIP = /begrip|definitie|citeertitel|inwerking|intrekk|slotbep/i;

export function leesDetails(html) {
  const alle = artikelen(html);
  const a = alle.filter((x) => !BEGRIP.test(x.kop));
  const uit = {};
  const zet = (sleutel, art, zin) => { if (!uit[sleutel]) uit[sleutel] = [Number.parseInt(nr(art), 10) <= alle.length + 3 ? nr(art) : '', netjes(zin).slice(0, 420)]; };
  for (const x of a) {
    const t = x.tekst.replace(/\s+/g, ' ');
    // Studeren: alleen als het artikel zelf zegt dat iemand dan geen recht of wél uitzicht heeft
    const st = t.match(/[^.;]{0,160}(?:studiefinanciering|\bWSF\b|\bWTOS\b|tegemoetkoming onderwijsbijdrage|student(?:en)?\b|(?:een )?opleiding volgt|studie volgt)[^.;]{0,160}/i);
    if (st && /geen recht|niet in aanmerking|uitgesloten|geen aanspraak|uitzicht op|zicht op|geen individuele inkomenstoeslag|niet (?:verleend|toegekend)/i.test(`${x.kop} ${t}`)) zet('student', x, st[0].trim());
    // Een verlaging van de uitkering (maatregel) in de periode ervoor
    const mt = t.match(/[^.;]{0,200}(?:maatregel|verlaging|verwijtbaar|niet (?:is |zijn )?nagekomen|schending)[^.;]{0,200}/i);
    if (mt && /geen recht|niet in aanmerking|uitgesloten|geen aanspraak|geen individuele inkomenstoeslag|geweigerd|uitzicht op/i.test(`${x.kop} ${t}`) && !/hoogte/i.test(x.kop)) zet('maatregel', x, mt[0].trim());
    // Vanzelf: het college mag of zal de toeslag zonder aanvraag geven
    const av = t.match(/[^.;]{0,200}\bambtshalve\b[^.;]{0,200}/i);
    if (av && !/terugvorder|herzie|intrek|inwerk|niet ambtshalve/i.test(av[0])) zet('vanzelf', x, av[0].trim());
    const on = t.match(/[^.;]{0,160}(?:onderbreking|incidente|tijdelijk|overschrijd)[^.;]{0,200}/i);
    if (on && /inkomen|hoogte/i.test(x.kop)) zet(/verminderd met/i.test(t) ? 'aflopend' : 'uitschieter', x, on[0].trim());
    if (/hardheid/i.test(x.kop)) zet('uitzondering', x, t.trim());
    const fo = t.match(/[^.;]{0,120}formulier[^.;]{0,120}/i);
    if (fo && /verzoek|aanvra/i.test(`${x.kop} ${t}`)) zet('formulier', x, fo[0].trim());
  }
  const h = alle.find((x) => /hoogte/i.test(x.kop)) || alle.find((x) => /inkomenstoeslag bedraagt/i.test(x.tekst));
  if (h) {
    const tekst = h.tekst.replace(/\s+/g, ' ').trim();
    const eind = tekst.search(/\s2\.\s/);
    const lid = netjes((eind > 60 ? tekst.slice(0, eind) : tekst).replace(/^1\.\s*/, ''));
    if (/€|%|procent|euro/i.test(lid) && lid.length <= 700) uit.hoogte = [nr(h), lid];
  }
  return uit;
}
