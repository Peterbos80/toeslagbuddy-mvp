// Pure hulpfuncties voor herinnering-aanmelden (los getest in
// test/herinnering-aanmelden.test.js). Geen netwerk, geen opslag.

export const ONDERWERPEN = ['toeslagen', 'zorg', 'vastelasten', 'vak'];
export const HERKOMST = ['https://www.toeslagbuddy.nl', 'https://toeslagbuddy.nl'];
const EMAIL = /^[^@\s<>"',;]+@[^@\s<>"',;]+\.[^@\s<>"',;]{2,}$/;

export type Uitkomst =
  | { fout: 'email' | 'onderwerpen' | 'te_snel' }
  | { stil: true }
  | { email: string; onderwerpen: string[] };

// Controleert wat het formulier stuurt. `website` is een verborgen veld dat
// alleen robots invullen: dan doen we alsof het gelukt is (stil).
export function controleer(body: unknown, nu = Date.now()): Uitkomst {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  if (String(b.website ?? '').trim() !== '') return { stil: true };
  const email = String(b.email ?? '').trim().toLowerCase();
  if (email.length > 254 || !EMAIL.test(email)) return { fout: 'email' };
  const gekozen = Array.isArray(b.onderwerpen) ? b.onderwerpen.map(String) : [];
  const onderwerpen = ONDERWERPEN.filter((o) => gekozen.includes(o));
  if (!onderwerpen.length) return { fout: 'onderwerpen' };
  // Minstens 3 seconden tussen het openen van het formulier en versturen.
  // Een klok die voorloopt (tijd in de toekomst) is geen robotsignaal.
  const gestart = Number(b.gestart_op);
  if (!Number.isFinite(gestart) || (gestart <= nu && nu - gestart < 3000)) return { fout: 'te_snel' };
  return { email, onderwerpen };
}

// Het verzoek aan Brevo voor de bevestigingsmail (dubbele opt-in). Brevo zet
// het adres pas op de lijsten nadat de ontvanger op de link heeft geklikt.
export function brevoVerzoek(email: string, onderwerpen: string[], lijsten: Record<string, number>, sjabloon: number, terug: string) {
  const ids = onderwerpen.map((o) => Number(lijsten[o])).filter((n) => Number.isInteger(n) && n > 0);
  if (!ids.length || !Number.isInteger(sjabloon) || sjabloon <= 0) return null;
  return { email, includeListIds: ids, templateId: sjabloon, redirectionUrl: terug };
}

export function leesLijsten(json: string): Record<string, number> {
  try {
    const d = JSON.parse(json || '{}');
    return Object.fromEntries(ONDERWERPEN.filter((o) => Number.isInteger(d[o]) && d[o] > 0).map((o) => [o, d[o]]));
  } catch {
    return {};
  }
}

export function corsKoppen(herkomst: string | null): Record<string, string> {
  const k: Record<string, string> = { Vary: 'Origin' };
  if (herkomst && HERKOMST.includes(herkomst)) {
    k['Access-Control-Allow-Origin'] = herkomst;
    k['Access-Control-Allow-Methods'] = 'POST, OPTIONS';
    k['Access-Control-Allow-Headers'] = 'content-type';
    k['Access-Control-Max-Age'] = '86400';
  }
  return k;
}

// Eerste IP uit x-forwarded-for (alleen voor de limiet; wordt als hash geteld)
export const ipVan = (kop: string | null) => String(kop ?? '').split(',')[0].trim().slice(0, 64);
