// De toeslagencontrole van /hulpverleners/, op één cliënt. Zelfde rekenmotor, dus dezelfde uitkomst.
// @ts-expect-error gewone JavaScript uit src/calc
import { acties, checkClient, dossiernotitie, elfproef, oordeel } from "@calc/pro.js";

export const JAAR = 2027;
export type Situatie = Partial<Record<(typeof VELDEN)[number]["naam"], string>>;
/** De vragen, in gewone woorden. 'jn' is ja of nee, 'geld' een bedrag. */
export const VELDEN = [
  { naam: "leeftijd", vraag: "Leeftijd", soort: "getal" },
  { naam: "partner", vraag: "Heeft een toeslagpartner", soort: "jn" },
  { naam: "inkomen", vraag: "Bruto inkomen per jaar (samen)", soort: "geld" },
  { naam: "vermogen", vraag: "Spaargeld op 1 januari (samen)", soort: "geld" },
  { naam: "huurt", vraag: "Huurt een zelfstandige woning", soort: "jn" },
  { naam: "kale_huur", vraag: "Kale huur per maand", soort: "geld" },
  { naam: "personen", vraag: "Personen in huis", soort: "getal" },
  { naam: "volwassenen", vraag: "Volwassenen in huis", soort: "getal" },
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

export const controleer = (dossier: string, s?: Situatie | null): Uitkomst | null => (s?.leeftijd && s?.inkomen ? checkClient({ clientnr: dossier, ...s }, { jaar: JAAR }) : null);
export const samenvatting = (u: Uitkomst): { soort: string; kop: string; tekst: string } => oordeel(u);
export const wat = (u: Uitkomst): { soort: string; doen: string; redenen: string[] }[] => acties(u);
export const notitie = (dossier: string, s: Situatie, u: Uitkomst): string => dossiernotitie({ clientnr: dossier, ...s }, u);

/** Staat er een burgerservicenummer in? Dan slaan we het niet op. */
export function heeftBsn(waarde: unknown): boolean {
  if (typeof waarde === "string") return (waarde.match(/\d(?:[ .-]?\d){8,}/g) || []).some((x) => elfproef(x.replace(/\D/g, ""))) /* elfproef keurt alleen precies 9 cijfers goed */;
  if (Array.isArray(waarde)) return waarde.some(heeftBsn);
  if (waarde && typeof waarde === "object") return Object.entries(waarde).some(([k, v]) => !/phone|number|_at$|date/.test(k) && heeftBsn(v));
  return false;
}
