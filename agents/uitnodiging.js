// Wie vraagt er zelf om contact? Zonder toestemming vooraf mag alleen een bericht naar een adres
// of formulier dat een organisatie voor zulke berichten heeft bekendgemaakt (Telecommunicatiewet
// art. 11.7, tweede lid onder a). Een gewoon info@-adres is dat niet. Dit leest wat er letterlijk
// staat, bewaart het bewijs en herkent ook wie juist géén acquisitie wil.
import { domein } from './kern.js';
import { magLezen } from './taken/leads.js';

export const SOORTEN = {
  voorstel: /\b(heb|heeft) (je|jij|u|uw organisatie|jouw organisatie)\b[^.?!]{0,40}\b(voorstel|idee(ën)? voor (een )?samenwerking|product of dienst)|voorstel(len)? (voor samenwerking )?(kun|kunt|mag|mail|stuur)|commerci[eë]le (voorstellen|aanbiedingen|mail)[^.]{0,40}\b(naar|via)\b|\bacquisitie(mails?|voorstellen)?\b[^.]{0,30}\b(naar|via|kan|kunt|mag)\b/i,
  samenwerking: /\b(partner worden|word (onze |een )?(samenwerkings)?partner|samenwerken met ons|met ons samenwerken|interesse in (een )?samenwerking|samenwerking(sverzoek(en)?|saanvra(ag|gen))|wil(t)? (je|jij|u) (met ons )?samenwerken)\b/i,
  leverancier: /\b(leverancier worden|word leverancier|aanmelden als leverancier|leveranciers? (kunnen|kunt|kan) (zich|u|je)[^.]{0,40}(aanmelden|melden|mailen))\b/i,
  pers: /\bpersberichten?\b[^.]{0,60}\b(naar|via|sturen|insturen|mailen)\b|\b(stuur|mail)\b[^.]{0,40}\bpersbericht/i,
  'sociale-kaart': /\b(sociale kaart|wegwijzer|sociale gids)\b[^.]{0,120}\b(aanmelden|aanmeld|toevoegen|wijzigen|organisatie)\b|\b(organisatie|activiteit|aanbod|initiatief) (aanmelden|toevoegen)\b/i,
};
// Eerst kijken of ze het juist niet willen: dat gaat altijd voor
export const NIET = /\b(geen|niet)\b[^.!?]{0,60}\b(acquisitie|commerci[eë]le (mail|e-mail|doeleinden|berichten|aanbiedingen)|verkooppraatjes|reclame)|\b(acquisitie|commerci[eë]le (mails?|berichten|aanbiedingen))\b[^.!?]{0,60}\b(niet|geen) (op prijs|gewenst|toegestaan|nodig|behandeld|beantwoord|in behandeling)|\bacquisitie\b[^.!?]{0,50}\bniet\b/i;
// Alleen adressen van een functie of afdeling. Een adres met een naam van een mens bewaren we nooit.
const FUNCTIE = /^(samenwerk\w*|partner\w*|acquisitie|leverancier\w*|inkoop|voorstel\w*|commercie\w*|sales|marketing|pers|media|press|communicatie|persvoorlichting|voorlichting|redactie|socialekaart|sociale-kaart|wegwijzer|info|contact|zakelijk|business|innovatie|ideeen|projecten)([._-]?[a-z]{0,20})?@/i;

const tekst = (html) => html.replace(/<(script|style|noscript|svg)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<a\b[^>]*href="mailto:([^"?]+)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, ' $2 [$1] ')
  .replace(/<\/(p|li|h\d|div|td|section|br)>|<br\s*\/?>/gi, ' . ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/gi, ' ').replace(/&euml;/gi, 'ë').replace(/&amp;/gi, '&').replace(/\s+/g, ' ');

/** Uitnodigingen op één pagina: soort, letterlijk bewijs en de route die erbij staat. */
export function lees(html, url) {
  const t = tekst(html), eigen = domein(url).split('.').slice(-2).join('.');
  const niet = t.match(NIET);
  const uit = [];
  for (const [soort, re] of Object.entries(SOORTEN)) {
    const m = t.match(re);
    if (!m) continue;
    const vak = t.slice(Math.max(0, m.index - 120), m.index + m[0].length + 260);
    if (NIET.test(vak)) continue;
    const adres = (vak.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g) || []).map((a) => a.toLowerCase().replace(/\.$/, '')).find((a) => FUNCTIE.test(a) && a.endsWith(eigen));
    const formulier = /<form\b[^>]*>(?=[\s\S]*?<textarea)/i.test(html);
    if (!adres && !formulier) continue;
    uit.push({ soort, route: adres ? 'adres' : 'formulier', doel: adres || url, bewijs: t.slice(Math.max(0, m.index - 60), m.index + m[0].length + 140).trim().replace(/[\w.+-]+@[\w.-]+/g, (a) => (FUNCTIE.test(a) ? a : '[adres]')).slice(0, 300), bron: url });
  }
  return { niet: niet ? t.slice(Math.max(0, niet.index - 40), niet.index + niet[0].length + 40).trim().slice(0, 200) : null, uit };
}

const PAGINA = /samenwerk|partner|\bpers\b|persinformatie|\bmedia\b|leverancier|inkoop|sociale kaart|wegwijzer|organisatie aanmelden|^contact|over ons/i;
export function paginas(html, basis) {
  const eigen = domein(basis).split('.').slice(-2).join('.');
  const uit = new Map();
  for (const [, h, t] of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const naam = t.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (!PAGINA.test(naam) || naam.length > 60) continue;
    try { const u = new URL(h.replace(/&amp;/g, '&'), basis); if (/^https?:$/.test(u.protocol) && u.hostname.endsWith(eigen) && !/\.(pdf|docx?|jpe?g|png)$/i.test(u.pathname)) uit.set(u.origin + u.pathname, /contact|over ons/i.test(naam) ? 1 : 0); } catch { /* geen adres */ }
  }
  return [...uit].sort((a, b) => a[1] - b[1]).map(([u]) => u).slice(0, 4);
}

/** Eén website: robots.txt volgen, hoogstens vijf pagina's, na elkaar. */
export async function bekijk(website, haal) {
  const robots = await haal(new URL('/robots.txt', website).href, { ms: 8000, max: 2e5 });
  const regels = robots.status === 200 && !/<html/i.test(robots.tekst) ? robots.tekst : '';
  if (regels && !magLezen(regels)) return { stand: 'robots', niet: null, uit: [] };
  const start = await haal(website, { ms: 12000 });
  if (start.status !== 200) return { stand: 'onbereikbaar', niet: null, uit: [] };
  const alle = [[start.tekst, start.url || website]];
  for (const u of paginas(start.tekst, start.url || website)) {
    if (!magLezen(regels, new URL(u).pathname)) continue;
    const p = await haal(u, { ms: 12000 });
    if (p.status === 200) alle.push([p.tekst, p.url || u]);
  }
  const r = alle.map(([h, u]) => lees(h, u));
  const niet = r.find((x) => x.niet)?.niet || null;
  const uniek = new Map(r.flatMap((x) => x.uit).map((x) => [`${x.soort} ${x.doel}`, x]));
  // Wie ergens schrijft geen acquisitie te willen, benaderen we niet met een voorstel; de pers- of aanmeldroute blijft wat hij is
  return { stand: 'gelezen', niet, uit: [...uniek.values()].filter((x) => !niet || ['pers', 'sociale-kaart'].includes(x.soort)) };
}

// ── Redacties: vraagt een krant of omroep zelf om nieuws of tips? ─────────
const REDACTIE = /^(redactie|nieuws|nieuwsredactie|nieuwsdienst|nieuwstips?|tips?|tipderedactie|pers|persberichten|newsroom|info|studio)([._-]?[a-z0-9]{0,20})?@/;
const VRAAGT = /\b(nieuws ?tips?|tips?|tip ons|tippen|persberichten?|nieuws (door|insturen|melden|aanleveren|voor ons|te melden))\b/i;
const STUUR = /\b(mail(en)?|e-?mail|stuur|sturen|insturen|aanleveren|geef|meld(en)?|via|naar|laat (het )?(ons )?weten|neem contact|tip (ons|de redactie))\b/i;
const GEEN_PERS = /\bgeen (persberichten|ongevraagde)\b|\bpersberichten? (worden|wordt|nemen we|plaatsen we) niet\b/i;

const NIET_HIER = /\b(niet|geen|nooit)\b[^.!?:]{0,40}\b(pers|nieuws|tips?\b|redacti|insturen)/i;

/** Adres met de letterlijke uitnodiging eromheen, of null. Een algemeen adres zonder die uitnodiging telt niet. */
export function leesRedactie(html, url) {
  const t = tekst(html), eigen = domein(url).split('.').slice(-2).join('.');
  if (GEEN_PERS.test(t)) return null;
  let best = null;
  for (const m of t.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
    const adres = m[0].toLowerCase().replace(/\.$/, '');
    if (!REDACTIE.test(adres) || !adres.endsWith(eigen)) continue;
    // Alleen de tekst die bij dít adres hoort: een uitnodiging die bij een ander adres staat, telt niet mee
    let voor = t.slice(Math.max(0, m.index - 170), m.index);
    for (const a of voor.matchAll(/[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g)) {
      const rest = voor.slice(voor.lastIndexOf(a[0]) + a[0].length);
      if (a[0].toLowerCase() !== adres && !/^[\s\])]*(of|en|\/|,)?\s*$/i.test(rest)) voor = rest; // 'mail a@… of b@…' hoort wel bij elkaar
    }
    const na = t.slice(m.index + m[0].length, m.index + m[0].length + 90);
    const vak = voor + m[0] + na;
    if (NIET_HIER.test(voor.slice(-110)) || NIET_HIER.test(na.slice(0, 50))) continue; // 'Directie (niet voor persberichten): info@…'
    if (!VRAAGT.test(vak) || !STUUR.test(vak)) continue;
    // Een redactie- of tipadres gaat voor het algemene adres
    const punten = /^(info|studio)/.test(adres) ? 1 : 2;
    if (!best || punten > best.punten) best = { adres, punten, url, bewijs: vak.trim().replace(/[\w.+-]+@[\w.-]+/g, (a) => (REDACTIE.test(a.toLowerCase()) ? a : '[adres]')).slice(0, 380) };
  }
  return best;
}
const REDACTIE_PAGINA = /\btip|redactie|contact|nieuws (insturen|melden|aanleveren)|persbericht|colofon|over ons/i;
export async function zoekRedactie(website, haal) {
  const robots = await haal(new URL('/robots.txt', website).href, { ms: 8000, max: 2e5 });
  const regels = robots.status === 200 && !/<html/i.test(robots.tekst) ? robots.tekst : '';
  if (regels && !magLezen(regels)) return { stand: 'robots' };
  const start = await haal(website, { ms: 15000 });
  if (start.status !== 200) return { stand: 'onbereikbaar' };
  let best = leesRedactie(start.tekst, start.url || website);
  const basis = start.url || website, eigen = domein(basis).split('.').slice(-2).join('.'), adressen = new Map();
  for (const [, h, naam] of start.tekst.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const n = naam.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    if (n.length > 50 || !(REDACTIE_PAGINA.test(n) || /\/(contact|tip|redactie|colofon)[^/]*\/?$/i.test(h))) continue;
    try { const u = new URL(h.replace(/&amp;/g, '&'), basis); if (/^https?:$/.test(u.protocol) && u.hostname.endsWith(eigen) && !/\.(pdf|docx?|jpe?g|png)$/i.test(u.pathname)) adressen.set(u.origin + u.pathname, /tip|redactie|insturen|persbericht/i.test(n + h) ? 0 : 1); } catch { /* geen geldig adres */ }
  }
  for (const [u] of [...adressen].sort((a, b) => a[1] - b[1]).slice(0, 5)) {
    if (best?.punten === 2) break;
    if (!magLezen(regels, new URL(u).pathname)) continue;
    const p = await haal(u, { ms: 12000 });
    const r = p.status === 200 ? leesRedactie(p.tekst, p.url || u) : null;
    if (r && (!best || r.punten > best.punten)) best = r;
  }
  return best ? { stand: 'gevonden', adres: best.adres, bewijs: best.bewijs, bewijs_url: best.url } : { stand: 'geen' };
}
