// Wat is er anders in deze gemeente? Leest uit de officiële regel van de individuele
// inkomenstoeslag de voorwaarden die per gemeente verschillen, steeds met de zin waarop
// het steunt. Niets gevonden betekent: wij schrijven er niets over.
import { artikelen } from './verordening-lib.js';

const nr = (a) => a.kop.match(/\d+[a-z]?/i)[0];
const netjes = (z) => z.replace(/^[\s•–—-]+/, '').replace(/\s+([,.;:])/g, '$1').trim();
/** De hele zin rond een vindplaats. Begint hij midden in een opsomming of is hij te lang, dan staat er '…'. */
export function zinRond(t, plek, max = 420) {
  let van = 0;
  for (const m of t.matchAll(/[.;:]\s+/g)) { if (m.index + m[0].length > plek) break; van = m.index + m[0].length; }
  let knip = false;
  if (plek - van > max * 0.6) { van = t.indexOf(' ', plek - Math.round(max * 0.6)) + 1; knip = true; }
  const na = t.slice(plek).search(/[.;](?:\s|$)/);
  let z = netjes(t.slice(van, na < 0 ? t.length : plek + na)).replace(/^(?:[a-z]|\d+)[.)]\s+/i, '');
  if (z.length > max) z = `${z.slice(0, max).replace(/\s+\S*$/, '')} …`;
  return `${knip || /^[a-zà-ÿ]/.test(z) ? '… ' : ''}${z}`;
}
const BEGRIP = /begrip|definitie|citeertitel|inwerking|intrekk|slotbep/i;

export function leesDetails(html) {
  const alle = artikelen(String(html).replace(/\r?\n/g, ' ')); // een regeleinde in de broncode is geen nieuwe regel
  const a = alle.filter((x) => !BEGRIP.test(x.kop));
  const uit = {};
  const zet = (sleutel, art, zin) => { if (!uit[sleutel]) uit[sleutel] = [Number.parseInt(nr(art), 10) <= alle.length + 3 ? nr(art) : '', zin]; };
  for (const x of a) {
    const t = x.tekst.replace(/\s+/g, ' ');
    // Studeren: alleen als het artikel zelf zegt dat iemand dan geen recht of wél uitzicht heeft
    const st = t.match(/[^.;]{0,160}(?:studiefinanciering|\bWSF\b|\bWTOS\b|tegemoetkoming onderwijsbijdrage|student(?:en)?\b|(?:een )?opleiding volgt|studie volgt)[^.;]{0,160}/i);
    if (st && /geen recht|niet in aanmerking|uitgesloten|geen aanspraak|uitzicht op|zicht op|geen individuele inkomenstoeslag|niet (?:verleend|toegekend)/i.test(`${x.kop} ${t}`)) zet('student', x, zinRond(t, t.search(/studiefinanciering|\bWSF\b|\bWTOS\b|tegemoetkoming onderwijsbijdrage|student(?:en)?\b|(?:een )?opleiding volgt|studie volgt/i)));
    // Een verlaging van de uitkering (maatregel) in de periode ervoor
    const mt = t.match(/[^.;]{0,200}(?:maatregel|verlaging|verwijtbaar|niet (?:is |zijn )?nagekomen|schending)[^.;]{0,200}/i);
    if (mt && /geen recht|niet in aanmerking|uitgesloten|geen aanspraak|geen individuele inkomenstoeslag|geweigerd|uitzicht op/i.test(`${x.kop} ${t}`) && !/hoogte/i.test(x.kop)) zet('maatregel', x, zinRond(t, t.search(/maatregel|verlaging|verwijtbaar|niet (?:is |zijn )?nagekomen|schending/i)));
    // Vanzelf: het college mag of zal de toeslag zonder aanvraag geven
    const av = t.match(/[^.;]{0,200}\bambtshalve\b[^.;]{0,200}/i);
    if (av && !/terugvorder|herzie|intrek|inwerk|niet ambtshalve/i.test(av[0])) zet('vanzelf', x, zinRond(t, t.search(/\bambtshalve\b/i)));
    const on = t.match(/[^.;]{0,160}(?:onderbreking|incidente|tijdelijk|overschrijd)[^.;]{0,200}/i);
    if (on && /inkomen|hoogte/i.test(x.kop)) zet(/verminderd met/i.test(t) ? 'aflopend' : 'uitschieter', x, zinRond(t, t.search(/onderbreking|incidente|tijdelijk|overschrijd/i)));
    if (/hardheid/i.test(x.kop)) zet('uitzondering', x, netjes(t).slice(0, 420));
    const fo = t.match(/[^.;]{0,120}formulier[^.;]{0,120}/i);
    if (fo && /verzoek|aanvra/i.test(`${x.kop} ${t}`)) zet('formulier', x, zinRond(t, t.search(/formulier/i)));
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
