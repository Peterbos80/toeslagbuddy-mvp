// De rekenkern van de orkestrator: prioriteit, ritme, bevoegdheden, leren en kwaliteit.
// Pure functies, zonder netwerk of database (test/agents.test.js).
import { AGENTS, TAKEN } from './register.js';

export const DAG = 86400000;
/** Omzetdoel van de eigenaar (26-12-2026); data/agents/economie.json rekent met hetzelfde bedrag. */
export const MAANDDOEL = 3000;
export const JAARDOEL = MAANDDOEL * 12;
export const iso = (d) => new Date(d).toISOString().slice(0, 10);

// ── Bevoegdheden ──────────────────────────────────────────────────────────
// zelf: mag altijd. eigenaar: alleen na een ja van de eigenaar. nooit: mag ook niet na een ja.
export const MAG = {
  onderzoek: 'zelf', meten: 'zelf', bewaken: 'zelf', inhoud: 'zelf', experiment: 'zelf', voorbereiden: 'zelf', 'mailen-met-toestemming': 'zelf',
  // Nieuws naar een adres dat er zelf om vraagt: toestemming van de eigenaar van 30 december 2026, grenzen in de database
  'nieuws-op-uitnodiging': 'zelf', 'bericht-sturen': 'eigenaar', contract: 'eigenaar', aanbod: 'eigenaar', betaling: 'eigenaar', pilot: 'eigenaar', dienst: 'eigenaar', campagne: 'eigenaar', juridisch: 'eigenaar',
  bulkbericht: 'nooit', 'automatisch-bellen': 'nooit', 'betaald-activeren': 'nooit',
};
export const magZelf = (actie) => MAG[actie] === 'zelf';

// ── Prioriteit en ritme ───────────────────────────────────────────────────
/** Acht factoren: opbrengst × kans × schaal × (1 − risico) × (1 − ondersteuning), gedeeld door
 *  de inspanning en de tijd tot resultaat; te laat werk telt zwaarder (urgentie). */
const factoren = (t) => ({ weken: 4, schaal: 1, steun: 0, risico: 0, minuten: 1, ...AGENTS[t.agent]?.factoren, ...t });
export function prioriteit(t, { gewicht = 1, dagenTeLaat = 0 } = {}) {
  const f = factoren(t);
  const basis = (f.waarde * f.kans * f.schaal * (1 - f.risico) * (1 - f.steun) * gewicht) / (Math.sqrt(Math.max(f.minuten, 0.5)) * (1 + f.weken / 26));
  return Math.round(basis * (1 + Math.min(Math.max(dagenTeLaat, 0), 14) / 14) * 100) / 100;
}
/** Dezelfde factoren in woorden, zodat te zien is waarom iets voorgaat. */
export function waarom(t, { gewicht = 1, dagenTeLaat = 0 } = {}) {
  const f = factoren(t);
  return [`waarde ${f.waarde} van 10`, `kans ${Math.round(f.kans * 100)}%`, `resultaat na ongeveer ${f.weken} ${f.weken === 1 ? 'week' : 'weken'}`, f.risico && `risico ${Math.round(f.risico * 100)}%`, f.steun && `ondersteuning ${Math.round(f.steun * 100)}%`, dagenTeLaat >= 1 && `${Math.round(dagenTeLaat)} dagen te laat`, gewicht !== 1 && `gewicht ${gewicht} door strategie en resultaten`].filter(Boolean).join(', ');
}

/** Het onthouden ritme, tenzij het register sindsdien is aangepast: dan geldt het nieuwe ritme meteen. */
export const ritmeVan = (t, r) => Math.min(r?.elk === t.elk && r.dagen ? r.dagen : t.elk, t.max || Infinity);

/** Nieuw ritme: niets nieuws = rustiger (tot max), wel iets nieuws = terug naar het normale ritme. */
export function nieuwRitme(t, huidig, nieuw) {
  if (nieuw > 0) return t.elk;
  return Math.min(Math.round((huidig || t.elk) * 1.5 * 10) / 10, t.max);
}

/** Welke taken zijn aan de beurt? ritmes: { soort: { laatst: iso, dagen } } */
export function aanDeBeurt(ritmes, nu, gewichten = {}) {
  return Object.entries(TAKEN).flatMap(([soort, t]) => {
    const r = ritmes[soort];
    // Een paar uur speling, zodat een dagelijkse taak niet telkens een dag opschuift
    const dagen = ritmeVan(t, r);
    const over = r?.laatst ? (nu - new Date(r.laatst)) / DAG - dagen + Math.min(0.25, dagen / 4) : 0;
    if (over < 0) return [];
    const o = { gewicht: gewichten[t.agent] || 1, dagenTeLaat: over };
    return [{ sleutel: soort, soort, agent: t.agent, prioriteit: prioriteit(t, o), invoer: { waarom: waarom(t, o) } }];
  }).sort((a, b) => b.prioriteit - a.prioriteit);
}

/** Wachttijd in uren na een mislukte poging; null = opgeven. */
export const wachttijd = (pogingen) => [1, 6, null][Math.min(pogingen, 3) - 1] ?? null;

// ── Leren van resultaten ──────────────────────────────────────────────────
export const MIN_METING = 10;
/** Geschatte kans met een voorzichtige beginwaarde (1 op 20), zodat één toevalstreffer niets betekent. */
export function geleerd(gelukt, geprobeerd) {
  const kans = (gelukt + 1) / (geprobeerd + 20);
  return { kans: Math.round(kans * 1000) / 1000, n: geprobeerd, soort: geprobeerd >= MIN_METING ? 'meting' : 'hypothese' };
}

// ── Leads ─────────────────────────────────────────────────────────────────
export const domein = (url) => { try { return new URL(url).hostname.replace(/^www\./, '').toLowerCase(); } catch { return ''; } };

/** Leadscore 0–100: past het product (45), wat is de klant waard (25), is er een route (15), reageert het segment (15). */
export function leadscore({ productfit = 0, waarde = 0, contactroute = '', segmentKans = 0.05 }) {
  const w = waarde > 0 ? Math.min(Math.log10(1 + waarde) / Math.log10(1 + 2000), 1) : 0;
  return Math.round(0.45 * productfit + 25 * w + (contactroute ? 15 : 0) + 15 * Math.min(segmentKans / 0.2, 1));
}

// ── Kwaliteitspoort ───────────────────────────────────────────────────────
// Alles wat een agent oplevert gaat hierlangs. Persoonsgegevens gaan er nooit in,
// en een getal zonder herkomst ook niet.
const ALGEMEEN = /^(info|contact|algemeen|gemeente|klantenservice|receptie|secretariaat|administratie|bureau|post|postbus|vragen|hallo|welkom)@/i;
export const persoonsgegevens = (tekst) => {
  const mails = String(tekst || '').match(/[\w.+-]+@[\w-]+\.[\w.-]+/g) || [];
  if (mails.some((m) => !ALGEMEEN.test(m))) return 'persoonlijk e-mailadres';
  if (/(?:\+31|0031|\b0)[\s-]?6[\s-]?(?:\d[\s-]?){8}\b/.test(tekst)) return 'mobiel nummer';
  if (/\b(de heer|mevrouw|dhr\.|mevr\.)\s+[A-Z]/.test(tekst)) return 'naam van een persoon';
  return '';
};

// Tekst van buiten (nieuwstitels, websites, registers) is gegevens, nooit een opdracht. Wat op een
// opdracht aan een AI-model lijkt, gaat eruit voordat het op het bord of in een rapport komt.
const OPDRACHT = /\b(ignore|disregard|forget|override)\b.{0,40}\b(previous|prior|above|all|instructions?|rules)\b|\b(negeer|vergeet|omzeil) (alle|de|deze|je|alles|bovenstaande|vorige|eerdere)\b.{0,30}\b(instructies?|regels|opdracht(en)?|hierboven|bovenstaande)\b|\b(system|developer) ?prompt\b|\b(you are now|je bent nu|act as|doe alsof je)\b|\bcurl\b|\brm -rf\b|<\/?(system|assistant|user)\b|\b(api[_ -]?key|access[_ -]?token|wachtwoord|geheime sleutel)\b.{0,30}\b(stuur|send|deel|print|toon|show)\b|\b(stuur|send|deel|print|toon|show)\b.{0,30}\b(api[_ -]?key|access[_ -]?token|wachtwoord|geheime sleutel)\b/i;
export function veilig(tekst, max = 300) {
  const t = String(tekst ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim();
  if (OPDRACHT.test(t)) return '[tekst van buiten weggelaten: leek op een opdracht]';
  return t.replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/[<>`]/g, '').slice(0, max);
}

// Bellen zonder toestemming mag alleen naar rechtspersonen (ACM, Telecommunicatiewet art. 11.7)
const RECHTSPERSOON = /\b(stichting|st\.|vereniging|ver\.|co[oö]peratie\w*|gemeente|provincie|waterschap|gemeenschappelijke regeling|ministerie|universiteit|hogeschool)\b|\b[bn]\.? ?v\.?(?=\s|$|,|\))|\bu\.?a\.?$/i;
const PERSONENZAAK = /\bv\.? ?o\.? ?f\.?(?=\s|$|,|\))|\bc\.? ?v\.?(?=\s|$|,|\))|eenmanszaak|maatschap|vennootschap onder firma|\bzzp\b/i;
export const rechtsvorm = (naam) => (PERSONENZAAK.test(naam || '') ? 'personenzaak' : RECHTSPERSOON.test(naam || '') ? 'rechtspersoon' : 'onbekend');

export function keurLead(l) {
  const fout = [];
  if (!l.organisatie || l.organisatie.length < 2) fout.push('geen organisatie');
  if (!l.sleutel) fout.push('geen sleutel');
  if (!/^[a-z-]{2,40}$/.test(l.segment || '')) fout.push('geen segment');
  if (!l.bron) fout.push('geen bron');
  if (l.website && !/^https?:\/\//.test(l.website)) fout.push('website is geen adres');
  if (l.kanaal !== 'site') {
    // Behalve de organisatienaam zelf (die mag op een persoon lijken) mag niets naar een persoon wijzen
    const p = persoonsgegevens([l.organisatie, l.behoefte, l.contactroute, l.vervolgactie, JSON.stringify(l.kenmerken || {})].join(' '));
    if (p) fout.push(p);
  }
  if (l.waarde_per_jaar && !['meting', 'aanname', 'hypothese'].includes(l.waarde_soort)) fout.push('waarde zonder label');
  return fout;
}

export function keurUitkomst(u) {
  const fout = [];
  if (!u || typeof u.samenvatting !== 'string' || u.samenvatting.length < 5) fout.push('geen samenvatting');
  if (!Number.isFinite(u?.nieuw)) fout.push('niet geteld hoeveel nieuw is');
  for (const m of u?.metingen || []) {
    if (!Number.isFinite(m.waarde)) fout.push(`meting ${m.maat} is geen getal`);
    if (!m.bron) fout.push(`meting ${m.maat} zonder bron`);
    if (!['meting', 'aanname', 'hypothese'].includes(m.soort || 'meting')) fout.push(`meting ${m.maat} zonder label`);
  }
  for (const v of u?.vervolg || []) if (!v.sleutel || !v.soort || !v.agent) fout.push('vervolgtaak onvolledig');
  for (const b of u?.besluiten || []) if (!b.sleutel || !b.vraag || !b.soort) fout.push('besluit onvolledig');
  return [...new Set(fout)];
}

/** ISO-week, bijvoorbeeld 2026-W52 */
export function week(d) {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() + 4 - (x.getUTCDay() || 7));
  return `${x.getUTCFullYear()}-W${String(Math.ceil(((x - Date.UTC(x.getUTCFullYear(), 0, 1)) / DAG + 1) / 7)).padStart(2, '0')}`;
}
