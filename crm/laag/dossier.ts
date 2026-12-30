// Types bij de rekenregels van het dossier (src/calc/dossier.js, stukken.js en afschrift.js van de site).
// @ts-expect-error gewone JavaScript van de site
import * as D from "@calc/dossier.js";
// @ts-expect-error gewone JavaScript van de site
import * as S from "@calc/stukken.js";
// @ts-expect-error gewone JavaScript van de site
import * as A from "@calc/afschrift.js";
import type { Contact } from "@/components/atomic-crm/types";
import type { Situatie, Uitkomst } from "./controle";
import type { Verzoek } from "./verzoek";

export type Post = { post: string; bedrag: number; per: string };
export type Schuld = { wie: string; kenmerk?: string; bedrag?: number; aflossing?: number; status: string };
export type Jaar = { jaar: number; van: string; tot: string; in: Record<string, number>; uit: Record<string, number>; totaalIn: number; totaalUit: number; eigen: number; begin: number | null; eind: number | null; klopt: boolean | null; aantal: number };
export type Klacht = { datum: string; wat: string; wie?: string; klaarOp?: string; uitkomst?: string };
export type Dossier = { maatregel?: string; bm?: string; start?: string; einde?: string; leefgelddag?: string; bezit?: string; budget?: Post[]; schulden?: Schuld[]; klaar?: Record<string, boolean>; jaren?: Record<string, Jaar>; klachten?: Klacht[]; keuzes?: Record<string, string> };
export type Client = Contact & { toeslag?: Situatie; dossier?: Dossier; verzoek?: Verzoek | null };
export type Termijn = { id: string; titel: string; datum: string; tekst: string; bron: [string, string]; vanaf: boolean; klaar: boolean; dagen: number };
export type Signaal = { soort: string; tekst: string };
type Keuze = [string, string][];

export const INKOMSTEN: Keuze = D.INKOMSTEN, UITGAVEN: Keuze = D.UITGAVEN, SPAREN: [string, string] = D.SPAREN, EIGEN: [string, string] = D.EIGEN;
export const PER: Record<string, [string, number]> = D.PER, SCHULDSTATUS: Record<string, string> = D.SCHULDSTATUS, MAATREGELEN: Record<string, string> = D.MAATREGELEN;
export const euro: (n: number) => string = D.euro, datumTekst: (s: string) => string = D.datumTekst, postNaam: (id: string) => string = D.postNaam;
export const budget: (r?: Post[]) => { in: number; uit: number; sparen: number; over: number } = D.budget;
export const vulAan: (r: Post[] | undefined, s: Situatie | undefined, u: Uitkomst | null) => Post[] = D.vulAan;
export const budgetSignalen: (r: Post[] | undefined, u: Uitkomst | null) => Signaal[] = D.budgetSignalen;
export const schuldTotaal: (s?: Schuld[]) => { aantal: number; bedrag: number; aflossing: number; opvragen: number; onbekend: number } = D.schuldTotaal;
export const termijnen: (d: Dossier) => Termijn[] = D.termijnen;
export const nuDoen: (l: Termijn[], dagen?: number) => Termijn[] = D.nuDoen, teLaat: (t: Termijn) => boolean = D.teLaat;
export const startlijst: (d: Dossier) => [string, number][] = D.startlijst, klachtenlijst: (c: Client[], jaar: string) => { titel: string; tekst: string } = D.klachtenlijst;
export const toestemming: (o: { bedrag: number; soort: string; wilsbekwaam: boolean }) => { nodig: boolean; tekst: string } = D.toestemming;

export type Kantoorgegevens = { naam?: string; adres?: string; plaats?: string; telefoon?: string };
export type Stuk = { titel: string; tekst: string; bron?: [string, string] };
export const BRIEVEN: Record<string, { titel: string; uitleg: string; velden: string[] }> = S.BRIEVEN;
export const STUKKEN: Record<string, { titel: string; uitleg: string; velden?: string[] }> = S.STUKKEN;
export const brief: (soort: string, g: Record<string, string>, c: Client, k: Kantoorgegevens) => Stuk = S.brief;
export const stuk: (soort: string, c: Client, g: Record<string, string>, extra: Record<string, unknown>) => Stuk = S.stuk;

export type Rekening = { rekening: string; rijen: { datum: string; bedrag: number }[] };
export type Open = { sleutel: string; naam: string; bij: boolean; aantal: number; bedrag: number; tekst: string };
export const leesAfschrift: (t: string) => { fout: string | null; lijst: Rekening[] } = A.leesAfschrift;
export const voegSamen: (l: Rekening[][]) => Rekening[] = A.voegSamen;
export const verantwoording: (r: Rekening[], jaar: number, keuzes: Record<string, string>) => Jaar & { open: Open[] } = A.verantwoording;
/** Een bedrag zoals iemand het typt: 1.250,50 of 1250.5 */
export const getal = (s: unknown): number => { const t = String(s ?? "").replace(/[€\s]/g, ""); return Number(/,\d{0,2}$/.test(t) ? t.replace(/\./g, "").replace(",", ".") : t.replace(/\.(?=\d{3}(\D|$))/g, "")) || 0; };
