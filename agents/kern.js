// De rekenkern van de orkestrator: prioriteit, ritme, bevoegdheden, leren en kwaliteit.
// Pure functies, zonder netwerk of database (test/agents.test.js).
import { TAKEN } from './register.js';

export const DAG = 86400000;
export const iso = (d) => new Date(d).toISOString().slice(0, 10);

// ── Bevoegdheden ──────────────────────────────────────────────────────────
// zelf: mag altijd. eigenaar: alleen na een ja van de eigenaar. nooit: mag ook niet na een ja.
export const MAG = {
  onderzoek: 'zelf', meten: 'zelf', bewaken: 'zelf', inhoud: 'zelf', experiment: 'zelf', voorbereiden: 'zelf', 'mailen-met-toestemming': 'zelf',
  'bericht-sturen': 'eigenaar', contract: 'eigenaar', aanbod: 'eigenaar', betaling: 'eigenaar', pilot: 'eigenaar', dienst: 'eigenaar', campagne: 'eigenaar', juridisch: 'eigenaar',
  bulkbericht: 'nooit', 'automatisch-bellen': 'nooit', 'betaald-activeren': 'nooit',
};
export const magZelf = (actie) => MAG[actie] === 'zelf';

// ── Prioriteit en ritme ───────────────────────────────────────────────────
/** Commerciële waarde × kans × (1 − risico), gedeeld door de tijd; te laat werk telt zwaarder. */
export function prioriteit(t, { gewicht = 1, dagenTeLaat = 0 } = {}) {
  const basis = (t.waarde * t.kans * (1 - (t.risico || 0)) * gewicht) / Math.sqrt(Math.max(t.minuten || 1, 0.5));
  return Math.round(basis * (1 + Math.min(Math.max(dagenTeLaat, 0), 14) / 14) * 100) / 100;
}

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
    const dagen = r?.dagen || t.elk;
    const over = r?.laatst ? (nu - new Date(r.laatst)) / DAG - dagen + Math.min(0.25, dagen / 4) : 0;
    if (over < 0) return [];
    return [{ sleutel: soort, soort, agent: t.agent, prioriteit: prioriteit(t, { gewicht: gewichten[t.agent] || 1, dagenTeLaat: over }) }];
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
