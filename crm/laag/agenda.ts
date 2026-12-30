// Termijnen naar de eigen agenda (Outlook, Google, Apple). In de agenda staat alleen het dossiernummer, geen naam.
import { termijnen, type Client } from "./dossier";
import { download } from "./links";

export async function naarAgenda(clienten: Client[]): Promise<number> {
  const punten = clienten.filter((c) => c.status !== "archived").flatMap((c) => termijnen(c.dossier || {}).filter((t) => !t.klaar && t.dagen >= 0 && t.dagen <= 400).map((t) => ({ id: `${c.id}-${t.id}`, datum: t.datum, titel: `${c.title}: ${t.titel}`, tekst: t.tekst, url: `${location.pathname}#/contacts/${c.id}/show?d=termijnen` })));
  if (!punten.length) return 0;
  // @ts-expect-error gewone JavaScript van de site
  const { ics } = await import("@calc/buddy.js");
  download(clienten.length === 1 ? `termijnen-${clienten[0].title}.ics` : "termijnen.ics", ics(punten, { naam: "ToeslagBuddy CRM", basis: location.origin }), "text/calendar");
  return punten.length;
}
export const agendaMelding = (n: number) => (n ? `${n === 1 ? "1 termijn staat" : `${n} termijnen staan`} in het bestand. Open het, dan gaan ze naar je agenda.` : "Er zijn geen komende termijnen.");
