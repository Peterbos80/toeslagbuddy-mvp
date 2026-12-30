// Veel cliënten tegelijk laten invullen: voor elk een eigen link, in één bestand voor een mailing.
// @ts-expect-error gewone JavaScript van de site
import { celCsv } from "@calc/pro.js";
import { zetVeel } from "./bewaar";
import type { Client } from "./dossier";
import { maakVerzoek, verzoekLink, type Verzoek } from "./verzoek";

export async function maakLinks(clienten: Client[]): Promise<Client[]> {
  const met: Client[] = [];
  for (const c of clienten) met.push({ ...c, verzoek: await maakVerzoek() });
  await zetVeel("contacts", met as never);
  return met;
}
export function linkLijst(clienten: Client[]) {
  const rijen = [["Nummer", "Voornaam", "Achternaam", "E-mailadres", "Link", "Werkt tot en met"], ...clienten.map((c) => [c.title, c.first_name, c.last_name, c.email_jsonb?.[0]?.email || "", verzoekLink(c.verzoek as Verzoek), (c.verzoek as Verzoek).tot.slice(0, 10)])];
  download("links-voor-clienten.csv", "\ufeff" + rijen.map((r) => r.map(celCsv).join(";")).join("\r\n"), "text/csv");
}
export function download(naam: string, tekst: string, type: string) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([tekst], { type })); a.download = naam; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
