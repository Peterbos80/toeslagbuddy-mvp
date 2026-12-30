// De toeslagencontrole van /hulpverleners/, op één cliënt. Zelfde rekenmotor, dus dezelfde uitkomst.
// @ts-expect-error gewone JavaScript uit src/calc
import { MAX_BYTES, acties, checkClient, dossiernotitie, elfproef, importMeldingen, leesCsvVeilig, oordeel, rijenAlsCsv } from "@calc/pro.js";

export const JAAR = 2027;
export type Situatie = Partial<Record<(typeof VELDEN)[number]["naam"], string>>;
/** De vragen, in gewone woorden. 'jn' is ja of nee, 'geld' een bedrag. */
export const VELDEN = [
  { naam: "leeftijd", vraag: "Leeftijd", soort: "getal" },
  { naam: "partner", vraag: "Heeft een toeslagpartner", soort: "jn" },
  { naam: "inkomen", vraag: "Bruto inkomen per jaar (samen)", soort: "geld" },
  { naam: "netto_maand", vraag: "Of netto per maand, zonder toeslagen", soort: "geld" },
  { naam: "vermogen", vraag: "Spaargeld op 1 januari (samen)", soort: "geld" },
  { naam: "huurt", vraag: "Huurt een zelfstandige woning", soort: "jn" },
  { naam: "kale_huur", vraag: "Kale huur per maand", soort: "geld" },
  { naam: "personen", vraag: "Personen in huis", soort: "getal" },
  { naam: "volwassenen", vraag: "Volwassenen in huis", soort: "getal" },
  { naam: "inkomen_medebewoners", vraag: "Inkomen van huisgenoten per jaar", soort: "geld" },
  { naam: "kinderen", vraag: "Leeftijd van de kinderen (6, 9)", soort: "tekst" },
  { naam: "voorschot_zorgtoeslag", vraag: "Krijgt nu zorgtoeslag, per maand", soort: "geld" },
  { naam: "voorschot_huurtoeslag", vraag: "Krijgt nu huurtoeslag, per maand", soort: "geld" },
  { naam: "voorschot_kgb", vraag: "Krijgt nu kindgebonden budget, per maand", soort: "geld" },
  { naam: "langdurig_laag_inkomen", vraag: "Al 3 jaar of langer een laag inkomen", soort: "jn" },
  { naam: "gemeente", vraag: "Gemeente", soort: "tekst" },
] as const;

type Recht = { recht: boolean; perMaand: number; perJaar: number } | null;
export type Uitkomst = {
  recht: { zorgtoeslag: Recht; huurtoeslag: Recht; kindgebondenBudget: Recht };
  voorschot: { zorgtoeslag: number; huurtoeslag: number; kindgebondenBudget: number };
  signalen: { soort: string; prioriteit: number; toeslag: string; bedragJaar: number; tekst: string; doen?: string }[];
  gemistPerJaar: number;
  risicoPerJaar: number;
};

export const controleer = (dossier: string, s?: Situatie | null): Uitkomst | null => (s?.leeftijd && (s.inkomen || s.netto_maand) ? checkClient({ clientnr: dossier, ...s }, { jaar: JAAR }) : null);
export const samenvatting = (u: Uitkomst): { soort: string; kop: string; tekst: string } => oordeel(u);
export const wat = (u: Uitkomst): { soort: string; doen: string; redenen: string[] }[] => acties(u);
export const notitie = (dossier: string, s: Situatie, u: Uitkomst): string => dossiernotitie({ clientnr: dossier, ...s }, u);

const SOORT = (t: string) => (/zorg/i.test(t) ? "zorgtoeslag" : /huur/i.test(t) ? "huurtoeslag" : /kindgebonden/i.test(t) ? "kindgebonden" : /gemeente/i.test(t) ? "gemeente" : "overig");
export const actieSoort = SOORT;
/** Eén signaal van de controle als actie op het bord. */
export const alsActie = (s: Uitkomst["signalen"][number], c: { id: unknown; company_id?: unknown; sales_id?: unknown }, dienst: unknown) => ({
  name: s.soort === "gemist" ? `${s.toeslag} aanvragen` : s.soort === "gemeente" ? "Regeling van de gemeente aanvragen" : `${s.toeslag} nakijken`, company_id: s.soort === "gemeente" ? c.company_id : dienst ?? c.company_id, contact_ids: [c.id],
  categories: [SOORT(s.toeslag)], stage: "opportunity", description: [s.tekst, s.doen].filter(Boolean).join(" "), amount: Math.round(s.bedragJaar || 0), sales_id: c.sales_id, index: 0,
  expected_closing_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
});

export type Ingelezen = { fout: string | null; rijen: Record<string, string>[]; meldingen: string[] };
/** Een lijst uit Excel of CSV, op dit apparaat gelezen. Een kolom met burgerservicenummers gaat er meteen uit. */
export async function leesLijst(bestand: File): Promise<Ingelezen> {
  try {
    if (bestand.size > MAX_BYTES) return { fout: "Dit bestand is groter dan 5 MB. Splits de lijst in kleinere bestanden.", rijen: [], meldingen: [] };
    let tekst = "";
    if (/\.xlsx$/i.test(bestand.name)) {
      // @ts-expect-error gewone JavaScript van de site
      const { leesXlsx } = await import("@calc/xlsx.js");
      tekst = rijenAlsCsv(await leesXlsx(await bestand.arrayBuffer()));
    } else tekst = await bestand.text();
    const r = leesCsvVeilig(tekst, { namen: true });
    return { fout: r.fout || (r.rijen.length ? null : "We vinden geen cliënten in dit bestand."), rijen: r.rijen, meldingen: r.fout ? [] : importMeldingen(r) };
  } catch { return { fout: "Dit bestand kunnen we niet lezen. Sla het in Excel op als .xlsx of als CSV en probeer het opnieuw.", rijen: [], meldingen: [] }; }
}

/** Staat er een burgerservicenummer in? Dan slaan we het niet op. */
export function heeftBsn(waarde: unknown): boolean {
  if (typeof waarde === "string") return (waarde.match(/\d(?:[ .-]?\d){8,}/g) || []).some((x) => elfproef(x.replace(/\D/g, ""))) /* elfproef keurt alleen precies 9 cijfers goed */;
  if (Array.isArray(waarde)) return waarde.some(heeftBsn);
  if (waarde && typeof waarde === "object") return Object.entries(waarde).some(([k, v]) => !/phone|number|_at$|date/.test(k) && heeftBsn(v));
  return false;
}
