// De link waarmee een cliënt zelf invult. Het kantoor maakt hem; het antwoord komt onleesbaar binnen en gaat hier open.
// Deze koppeling heeft twee uitvoeringen: de server van het kantoor, en in de demo een tweede tabblad.
import { useSyncExternalStore } from "react";
// @ts-expect-error gewone JavaScript van de site
import { afdrukVan, linkVoor, nieuwVerzoek, openAntwoord } from "@calc/invullen.js";
import type { Situatie } from "./controle";
import type { Rpc } from "./kantoorOpslag";

/** Staat in het dossier, dus versleuteld. 'geheim' is de enige sleutel waarmee het antwoord opengaat. */
export type Verzoek = { id: string; code: string; pub: string; geheim: string; tot: string };
export type Antwoord = { situatie: Situatie; opmerking?: string };
type Dicht = { v: number; pub: string; iv: string; data: string };
type Weg = { maken: (id: string, afdruk: string) => Promise<string>; binnen: () => Promise<{ id: string; inhoud: Dicht }[]>; weg: (id: string) => Promise<unknown> };

let weg: Weg, demo = false, binnen = new Map<string, Dicht>();
const luisteraars = new Set<() => void>(), meld = (nieuw: Map<string, Dicht>) => { binnen = nieuw; luisteraars.forEach((f) => f()); };

export function viaServer(rpc: Rpc) {
  weg = { maken: (p_id, p_afdruk) => rpc("crm_formulier_maken", { p_id, p_afdruk }), binnen: () => rpc("crm_formulieren_binnen"), weg: (p_id) => rpc("crm_formulier_weg", { p_id }) };
}
export function viaTabblad() {
  demo = true;
  const post = new Map<string, Dicht>(), kanaal = new BroadcastChannel("tb-invullen");
  kanaal.onmessage = (e) => { if (e.data?.id && e.data.inhoud) { post.set(e.data.id, e.data.inhoud); haalBinnen(); } };
  weg = { maken: async () => new Date(Date.now() + 14 * 86400000).toISOString(), binnen: async () => [...post].map(([id, inhoud]) => ({ id, inhoud })), weg: async (id) => post.delete(id) };
}
export async function haalBinnen() {
  const nieuw = new Map((await weg.binnen()).map((r) => [r.id, r.inhoud] as const));
  if (nieuw.size !== binnen.size || [...nieuw.keys()].some((id) => !binnen.has(id))) meld(nieuw);
}
export async function maakVerzoek(): Promise<Verzoek> { const v = await nieuwVerzoek(); return { ...v, tot: await weg.maken(v.id, await afdrukVan(v.code)) }; }
export const verzoekWeg = async (id: string) => { await weg.weg(id); const over = new Map(binnen); over.delete(id); meld(over); };
export const verzoekLink = (v: Verzoek): string => linkVoor(v, location.origin, demo);
export const leesAntwoord = (v: Verzoek, r: Dicht): Promise<Antwoord> => openAntwoord(v, r);
/** Alles wat binnen is, voor elk scherm hetzelfde. */
export const useBinnen = () => useSyncExternalStore((f) => { luisteraars.add(f); return () => { luisteraars.delete(f); }; }, () => binnen);
export const isDemo = () => demo;
