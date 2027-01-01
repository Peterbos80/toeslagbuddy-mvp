// Verslag voor de eigenaar per mail: bezoekcijfers en verwacht naast werkelijk.
//   node agents/verslag.js             (agents.yml, invoer 'verslag')
//   node agents/verslag.js --opnieuw   vandaag nog een keer (invoer 'opnieuw'), als hij niet aankwam
// Gaat alleen naar het eigen adres van de site, hoogstens één keer per dag. De cijfers staan
// alleen in de mail: het log is openbaar en noemt alleen of het gelukt is.
import { readFileSync } from 'node:fs';
import { maakApi } from '../scripts/supabase-installeren.js';
import { aanmeldingen, maakBrevo } from '../scripts/brevo.js';
import { VRAAG } from './bezoek.js';
import { facebookStand } from './facebook.js';
import { VRAAG_RIJEN, gedragTekst } from './gedrag.js';
import { iso } from './kern.js';
import { maakVerstuurder } from './net.js';
import { maakOpslag } from './opslag.js';
import { economie } from './taken/economie.js';
import config from '../site.config.js';

export const ADRES = 'info@toeslagbuddy.nl';
// Dezelfde afzender als de berichten van het contactformulier, want die komen aantoonbaar aan
const VAN = 'ToeslagBuddy website';
const veilig = (t) => String(t ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]).replace(/€ /g, '€&nbsp;');
const n = (x) => (x === null || x === undefined ? '–' : Number(x).toLocaleString('nl-NL'));
const euro = (x, cent = 0) => (x === null || x === undefined ? '–' : `€ ${Number(x).toLocaleString('nl-NL', { minimumFractionDigits: cent, maximumFractionDigits: cent })}`);
const datum = (d, o) => new Date(`${d}T12:00:00Z`).toLocaleDateString('nl-NL', o);
const STAND = { 'op-koers': 'op koers', achter: 'achter', aanloop: 'aanloop', komt: 'komt nog', 'niet-gemeten': 'niet gemeten' };

/** Regels over de Facebook-pagina: wat staat er, wat ontbreekt, wat komt er. */
export function facebookRegels(f) {
  if (!f) return ['Nog niet gekoppeld.'];
  const dag = (d) => datum(d, { day: 'numeric', month: 'short' }), hierna = f.volgende ? [`Hierna, op ${dag(f.volgende.dag)}: ${f.volgende.tekst}`] : [];
  if (f.klaargezet) return [...(f.klaargezet.length ? f.klaargezet.map((b) => `Klaargezet op ${dag(b.dag)}, IFTTT plaatst het vanzelf: ${b.tekst}`) : ['De laatste 7 dagen stond er niets op de planning.']), ...hierna];
  return [
    ...(f.volgers === null ? [] : [`Volgers: ${n(f.volgers)}`]),
    ...(f.berichten.length ? f.berichten.map((b) => `Geplaatst op ${dag(b.dag)}: ${b.tekst}${b.openbaar ? '' : ' (niet openbaar)'}`) : ['Er staat nog geen bericht op de pagina.']),
    ...f.mist.map((b) => `Niet geplaatst, terwijl het wel klaarstond (${dag(b.dag)}): ${b.tekst}`),
    ...hierna,
  ];
}

/** Mails, organisaties en techniek: alleen aantallen. */
export const VRAAG_STAND = `select jsonb_build_object(
  'vandaag', (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and status = 'verstuurd' and (op at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date),
  'gisteren', (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and status = 'verstuurd' and (op at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date - 1),
  'totaal', (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and status = 'verstuurd') + (select count(*)::int from agents.mails where status = 'verstuurd'),
  'antwoorden', (select count(*)::int from agents.post where richting = 'in' and klasse not in ('onbestelbaar', 'automatisch')),
  'wacht', (select count(*)::int from agents.post where richting = 'in' and status = 'open'),
  'mis', (select count(*)::int from agents.post where klasse = 'onbestelbaar'),
  'aanbod', (select count(*)::int from agents.contacten c where c.status in ('klaar', 'benaderd', 'antwoord') and c.adres is not null and not exists (select 1 from agents.post o where o.contact = c.id and o.richting = 'uit' and o.klasse = 'nieuws')),
  'bekeken', (select count(*)::int from agents.contacten where bekeken is not null),
  'kantoren', (select count(*)::int from public.organisaties), 'leads', (select count(*)::int from agents.leads),
  'besluiten', (select count(*)::int from agents.besluiten where antwoord is null),
  'bevindingen', (select count(*)::int from private.bevindingen where opgelost is null),
  'mislukt', (select count(*)::int from agents.taken where status = 'mislukt' and afgerond > now() - interval '24 hours'),
  'klaar', (select count(*)::int from agents.taken where status = 'klaar' and afgerond > now() - interval '24 hours')) as stand`;
const een = (x, enkel, meer) => `${n(x)} ${x === 1 ? enkel : meer}`;

/** Zijn de mails gegaan, en zo niet, waarom? Altijd eerlijk over het doel per dag. */
export function mailRegels(s, { doel_per_dag: doel = 5, vanaf = '' } = {}, vandaag = '', zelf = null) {
  if (!s) return ['Niet op te halen.'];
  return [
    `Gisteren ${een(s.gisteren, 'mail', 'mails')}, vandaag tot nu toe ${n(s.vandaag)}. In totaal ${n(s.totaal)}. Doel: minstens ${n(doel)} per dag.`,
    vandaag && vandaag < vanaf ? `De eerste gaan uit op ${datum(vanaf, { weekday: 'long', day: 'numeric', month: 'long' })}.`
      : s.aanbod < doel ? `Het doel wordt nu niet gehaald: nog ${een(s.aanbod, 'redactie vraagt', 'redacties vragen')} op de eigen site om nieuws en ${s.aanbod === 1 ? 'kreeg' : 'kregen'} nog niets. Anderen mogen we van de wet niet ongevraagd mailen. We zoeken elke dag verder.`
        : `Er ${s.aanbod === 1 ? 'staat' : 'staan'} nog ${een(s.aanbod, 'redactie', 'redacties')} klaar die zelf om nieuws ${s.aanbod === 1 ? 'vraagt' : 'vragen'} (${n(s.bekeken)} bekeken).`,
    `Antwoorden: ${n(s.antwoorden)}${s.wacht ? `, waarvan ${n(s.wacht)} nog te beantwoorden` : ''}. Niet aangekomen: ${n(s.mis)}.`,
    ...(zelf ? [`Bezoekers die zelf om mail vroegen: ${zelf.map(([w, a]) => `${w.toLowerCase()} ${n(a)}`).join(', ')}. Zij krijgen onze herinneringen.`] : []),
    `Organisaties in de lijst: ${n(s.leads)}. Kantoren met een account: ${n(s.kantoren)}.`,
  ];
}
export const techniekRegels = (s) => (s ? [
  s.bevindingen || s.mislukt ? `Let op: ${een(s.bevindingen, 'open melding', 'open meldingen')} van de controleur en ${een(s.mislukt, 'mislukte taak', 'mislukte taken')} in 24 uur. Claude kijkt ernaar.` : `Alles werkt: ${een(s.klaar, 'taak', 'taken')} klaar in 24 uur, geen fouten en geen open meldingen.`,
  ...(s.besluiten ? [`Er ${s.besluiten === 1 ? 'wacht' : 'wachten'} ${een(s.besluiten, 'keuze', 'keuzes')} op jou in https://www.toeslagbuddy.nl/beheer/`] : []),
] : ['Niet op te halen.']);

export function maakVerslag({ bezoek, maanden, maanddoel, per1000, zelf = [], facebook = null, gedrag = null, stand = null, mailplan = {}, aanmeld = null }) {
  const dag = datum(bezoek.op.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }), nu = maanden.find((m) => m.loopt);
  const komt = maanden.find((m) => m.stand === 'komt'), richt = nu?.bezoekVerwacht != null ? nu : komt;
  const bezoeken = [['Vandaag', bezoek.weergaven.vandaag, bezoek.bezoeken.vandaag], ['Gisteren', bezoek.weergaven.gisteren, bezoek.bezoeken.gisteren], ['Laatste 7 dagen', bezoek.weergaven.week, bezoek.bezoeken.week]];
  const maand = (m) => datum(`${m}-15`, { month: 'long', year: 'numeric' });
  const rijen = maanden.map((m) => [maand(m.maand), euro(m.verwacht), m.stand === 'komt' ? '–' : m.omzet === null ? 'niet gemeten' : euro(m.omzet, 2), n(m.bezoekVerwacht), n(m.bezoek), `${STAND[m.stand] || m.stand}${m.loopt ? ' (loopt)' : ''}`]);
  const uitleg = [
    `Verwacht is een plan om naar ${euro(maanddoel)} per maand te groeien. Het is geen voorspelling.`,
    'Werkelijk is alleen commissie die een partnernetwerk heeft goedgekeurd. AdSense zit er nog niet in.',
    `Bezoeken nodig is gerekend met ${euro(per1000, 2)} per 1.000 bezoeken.`,
    ...(bezoek.sinds <= '2026-12-25' && bezoek.op < '2027-01-02' ? ['Tot en met 25 december telden robots mee. Die dagen zijn dus te hoog.'] : []),
  ];
  const via = bezoek.per_post || [];
  const fb = [...facebookRegels(facebook), via.length ? `Bezoek per bericht (28 dagen): ${via.slice(0, 5).map(([b, a]) => `${b} ${n(a)}`).join(', ')}.` : 'Nog geen bezoek via een bericht (28 dagen).'];
  const rijtje = (l) => l.map(([k, a]) => `${k} ${n(a)}`).join(', ');
  const doen = gedrag ? [...gedrag.weg.map(([w, t]) => `${w}: ${t}`), ...(gedrag.bronnen.length ? [`Kwamen via: ${rijtje(gedrag.bronnen)}.`] : []), ...(gedrag.paginas.length ? [`Meest bekeken: ${rijtje(gedrag.paginas)}.`] : []),
    `Partnerlinks: ${n(gedrag.partner.gezien)} keer in beeld, ${n(gedrag.partner.kliks)} keer aangeklikt.`] : [];
  const beter = gedrag ? [`Waar mensen het meest afhaken (28 dagen): ${gedrag.zwak}`, ...gedrag.bezig.map((b) => `Aangepast. ${b}`)] : [];
  const mails = stand ? mailRegels(stand, mailplan, bezoek.op.slice(0, 10), aanmeld) : [], techniek = stand ? techniekRegels(stand) : [];
  const kern = `Vandaag (tot ${bezoek.op.slice(11)}): ${n(bezoek.weergaven.vandaag)} views van ${n(bezoek.bezoeken.vandaag)} ${bezoek.bezoeken.vandaag === 1 ? 'bezoek' : 'bezoeken'}.${richt ? ` Voor ${maand(richt.maand)} zijn ${n(richt.bezoekVerwacht)} bezoeken nodig.` : ''}`;
  const blok = (kop, l) => (l.length ? [kop.toUpperCase(), ...l, ''] : []);
  const tekst = [`Verslag van ${dag}`, '', kern, '', 'BEZOEKERS', ...bezoeken.map(([w, v, b]) => `${w}: ${n(v)} views, ${n(b)} bezoeken`), '',
    ...blok('Wat bezoekers doen (laatste 7 dagen)', doen), ...blok('Waar ze afhaken en wat we eraan doen', beter), ...blok('Mails en organisaties', mails), ...blok('Werkt alles?', techniek), `VERWACHT EN WERKELIJK, OP WEG NAAR ${euro(maanddoel)} PER MAAND`,
    ...rijen.map(([m, v, w, bn, b, s]) => `${m}: verwacht ${v}, werkelijk ${w}, bezoeken nodig ${bn}, bezoeken ${b}, ${s}`), '', ...uitleg, '', 'FACEBOOK-PAGINA', ...fb,
    ...(zelf.length ? ['', 'DIT KUN ALLEEN JIJ DOEN', ...zelf.map((z) => `- ${z.wat}. ${z.hoe} ${z.waar}`)] : []), '', 'Alles staat ook in https://www.toeslagbuddy.nl/beheer/'].join('\n');
  const cel = 'padding:8px 6px;border-bottom:1px solid #d9e4ee;text-align:left;vertical-align:top';
  const tabel = (kop, r) => `<table style="border-collapse:collapse;width:100%;font-size:14px"><thead><tr>${kop.map((k) => `<th scope="col" style="${cel};background:#eff7fe">${veilig(k)}</th>`).join('')}</tr></thead><tbody>${r.map((x) => `<tr>${x.map((c) => `<td style="${cel}">${veilig(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  const h2 = (t) => `<h2 style="font-size:18px;margin:28px 0 10px">${veilig(t)}</h2>`;
  const lijst = (l) => `<ul style="margin:0;padding-left:20px">${l.map((x) => `<li style="margin:0 0 6px">${veilig(x)}</li>`).join('')}</ul>`;
  const html = `<!doctype html><html lang="nl"><body style="margin:0;padding:20px;font-family:Arial,sans-serif;color:#10283b;line-height:1.5"><div style="max-width:680px;margin:0 auto"><h1 style="font-size:22px;margin:0 0 10px">Verslag van ${veilig(dag)}</h1><p>${veilig(kern)}</p>${h2('Bezoekers')}${tabel(['Periode', 'Views', 'Bezoeken'], bezoeken.map(([w, v, b]) => [w, n(v), n(b)]))}${[['Wat bezoekers doen (laatste 7 dagen)', doen], ['Waar ze afhaken en wat we eraan doen', beter], ['Mails en organisaties', mails], ['Werkt alles?', techniek]].filter(([, l]) => l.length).map(([k, l]) => h2(k) + lijst(l)).join('')}${h2(`Verwacht en werkelijk, op weg naar ${euro(maanddoel)} per maand`)}${tabel(['Maand', 'Omzet verwacht', 'Omzet echt', 'Bezoek nodig', 'Bezoek echt'], rijen.map(([, ...r], i) => [`${datum(`${maanden[i].maand}-15`, { month: 'short', year: 'numeric' })}${maanden[i].loopt ? ' (loopt)' : ''}`, ...r.slice(0, 4)]))}<ul style="padding-left:20px">${uitleg.map((u) => `<li>${veilig(u)}</li>`).join('')}</ul>${h2('Facebook-pagina')}<ul style="padding-left:20px">${fb.map((u) => `<li>${veilig(u)}</li>`).join('')}</ul>${zelf.length ? `${h2('Dit kun alleen jij doen')}<ul style="padding-left:20px">${zelf.map((z) => `<li>${/^https:\/\//.test(z.waar) ? `<a href="${veilig(z.waar)}">${veilig(z.wat)}</a>` : veilig(z.wat)}. ${veilig(z.hoe)}</li>`).join('')}</ul>` : ''}<p>Alles staat ook in <a href="https://www.toeslagbuddy.nl/beheer/">je beheerscherm</a>.</p></div></body></html>`;
  return { onderwerp: `[ToeslagBuddy] Verslag van ${dag}`, tekst, html };
}

/** Eén keer per dag; bij twijfel of de mail wegging sturen we niet nog eens. */
export async function stuurVerslag({ opslag, lees, verstuur, nu, opnieuw = false, facebook = null, aanmeld = null }) {
  if (!verstuur) return 'geen mailsleutel';
  if (!opnieuw && (await opslag.geheugen('verslag', {})).dag === iso(nu)) return 'vandaag al gestuurd';
  await economie({ opslag, lees, nu });
  const e = await opslag.geheugen('economie'), bezoek = (await opslag.sql(VRAAG))[0];
  // Lukt een van deze twee niet, dan gaat het verslag gewoon door zonder dat deel
  const rijen = await opslag.sql(VRAAG_RIJEN).catch(() => null), stand = (await opslag.sql(VRAAG_STAND).catch(() => []))[0]?.stand || null;
  const verslag = maakVerslag({ bezoek, maanden: e.maanden, maanddoel: e.maanddoel, per1000: e.scenarios[1].per1000, zelf: (await opslag.geheugen('bereik', {})).zelf, facebook, aanmeld, stand, mailplan: lees('data/agents/post.json'),
    gedrag: rijen && gedragTekst(lees('data/agents/reizen.json').reizen, rijen, bezoek.op.slice(0, 10)) });
  const uit = await verstuur({ adres: ADRES, ...verslag, van: VAN, tags: ['verslag'] });
  if (uit !== 'geweigerd') await opslag.onthoud('verslag', { dag: iso(nu) });
  return uit === 'ok' ? 'verstuurd' : uit;
}

const STAP = { requests: 'aangenomen', delivered: 'bezorgd', opened: 'geopend', loadedByProxy: 'geopend', deferred: 'uitgesteld', softBounces: 'tijdelijk geweigerd', hardBounces: 'geweigerd', blocked: 'geblokkeerd', invalid: 'ongeldig adres', spam: 'als spam gemeld', error: 'fout' };
/** Wat gebeurde er na het versturen? Alleen soorten en een reden zonder adressen: het log is openbaar. */
export async function bezorging(sleutel, { haalFn = fetch, wacht = (ms) => new Promise((r) => setTimeout(r, ms)), pogingen = 6 } = {}) {
  let rij = [];
  for (let i = 0; i < pogingen; i++) {
    if (i) await wacht(10000);
    try {
      const r = await haalFn('https://api.brevo.com/v3/smtp/statistics/events?limit=50&days=1&tags=verslag', { headers: { 'api-key': sleutel, accept: 'application/json' }, signal: AbortSignal.timeout(15000) });
      if (!r.ok) return `niet op te vragen (HTTP ${r.status})`;
      rij = (await r.json()).events || [];
    } catch { continue; }
    // Klaar zodra elke verstuurde mail een uitkomst heeft, ook als er vandaag al eerder een ging
    const aantal = (s) => rij.filter((e) => s.includes(e.event)).length;
    if (rij.length && aantal(['delivered', 'hardBounces', 'softBounces', 'blocked', 'invalid', 'error']) >= aantal(['requests'])) break;
  }
  if (!rij.length) return 'nog niets bekend';
  const tijd = (d) => new Date(d).toLocaleTimeString('nl-NL', { timeZone: 'Europe/Amsterdam', hour: '2-digit', minute: '2-digit' });
  const reden = (t) => (t ? ` – ${String(t).replace(/\S*@\S*/g, '[adres]').replace(/\s+/g, ' ').slice(0, 160)}` : '');
  return rij.slice().reverse().map((e) => `${STAP[e.event] || 'onbekend'} ${tijd(e.date)}${reden(e.reason)}`).join(', ');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
    const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
    const uit = await stuurVerslag({ opslag, lees: (p) => JSON.parse(readFileSync(new URL(`../${p}`, import.meta.url), 'utf8')), verstuur: maakVerstuurder(process.env.BREVO_API_KEY), nu: new Date(), opnieuw: process.argv.includes('--opnieuw'), facebook: await facebookStand({ start: config.instagram.startDatum, url: config.url }), aanmeld: process.env.BREVO_API_KEY ? await aanmeldingen(maakBrevo({ sleutel: process.env.BREVO_API_KEY })).catch(() => null) : null });
    console.log(`Verslag aan de eigenaar: ${uit}`);
    if (process.env.BREVO_API_KEY) console.log(`Bezorging: ${await bezorging(process.env.BREVO_API_KEY)}`);
    if (!['verstuurd', 'vandaag al gestuurd'].includes(uit)) process.exit(1);
  } catch { console.log('Verslag aan de eigenaar: mislukt'); process.exit(1); } // geen foutmelding: die kan cijfers bevatten
}
