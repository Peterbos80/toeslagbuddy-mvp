// Stukken voor de cliënt, de rechtbank of een collega: opgebouwd uit wat al in het dossier staat.
import { useState, type FormEvent } from "react";
import { useGetList, useGetOne, useNotify, useUpdate } from "ra-core";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { controleer, wat } from "./controle";
import { STUKKEN, stuk, type Kantoorgegevens, type Stuk } from "./dossier";
import { formulier, Kies, Kop, metBedragen, Tekst, Veld, Zacht } from "./onderdelen";

/** Naam en adres van het kantoor, één keer ingevuld voor iedereen. Staat bij de instellingen van het CRM. */
export function useKantoor(): [Kantoorgegevens, (k: Kantoorgegevens) => void] {
  const { data } = useGetOne("configuration", { id: 1 }), [zet] = useUpdate(), meld = useNotify();
  return [data?.kantoor || {}, (kantoor) => data && zet("configuration", { id: 1, data: { ...data, kantoor }, previousData: data }, { onSuccess: () => meld("Opgeslagen voor je hele kantoor.", { type: "success" }), onError: (e) => meld((e as Error).message, { type: "error" }) })];
}
const VELD: Record<string, [string, "tekst" | "geld" | "lang"]> = { doel: ["Waarvoor is het", "tekst"], bedrag: ["Bedrag", "geld"], waarom: ["Waarom is het nodig", "lang"], jaar: ["Jaar", "tekst"] };

export function Stukken({ c, d }: Deel) {
  const [soort, setSoort] = useState("client"), [klaar, setKlaar] = useState<{ stuk: Stuk; nr: number } | null>(null), [kantoor, zetKantoor] = useKantoor(), [open, setOpen] = useState(false);
  const { data: acties } = useGetList("deals", { filter: { "contact_ids@cs": `{${c.id}}` }, pagination: { page: 1, perPage: 50 } });
  const { data: taken } = useGetList("tasks", { filter: { contact_id: c.id }, pagination: { page: 1, perPage: 100 } });
  const maak = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const u = controleer(c.title || "", c.toeslag);
    const extra = { acties: (acties || []).filter((a) => !["won", "lost"].includes(a.stage) && !a.archived_at).map((a) => a.name), taken: (taken || []).filter((t) => !t.done_date).map((t) => t.text), toeslagen: u ? wat(u).map((a) => a.doen).join(" ") : "" };
    setKlaar({ stuk: stuk(soort, c, metBedragen(e.currentTarget, VELD), extra), nr: (klaar?.nr || 0) + 1 });
  };
  const jaren = Object.keys(d.jaren || {});
  return (
    <div className="space-y-5" data-stukken={soort}>
      <Kies naam="stuk" label="Welk stuk heb je nodig" waarde={soort} opties={Object.entries(STUKKEN).map(([k, s]): [string, string] => [k, s.titel])} opVerander={(s) => { setSoort(s); setKlaar(null); }} />
      <Zacht>{STUKKEN[soort].uitleg}</Zacht>
      <form key={soort} onSubmit={maak} className="grid gap-3 sm:grid-cols-2">
        {(STUKKEN[soort].velden || []).map((v) => <div key={v} className={VELD[v][1] === "lang" ? "sm:col-span-2" : "min-w-0"}><Veld naam={v} label={VELD[v][0]} soort={VELD[v][1]} waarde={v === "jaar" ? jaren[jaren.length - 1] || new Date().getFullYear() : ""} /></div>)}
        <Button type="submit" className="cursor-pointer sm:justify-self-start">Maak het stuk</Button>
      </form>
      {klaar ? <Tekst key={klaar.nr} stuk={klaar.stuk} naam={`${soort}-${c.title}`} /> : null}
      <div className="border-t pt-4 space-y-3">
        <div className="flex flex-wrap items-center gap-3"><div className="flex-1"><Kop>Afzender in je brieven</Kop><p>{kantoor.naam ? [kantoor.naam, kantoor.adres, kantoor.plaats].filter(Boolean).join(", ") : "Nog niet ingevuld."}</p></div><Button type="button" size="sm" variant="outline" className="cursor-pointer" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Sluiten" : "Aanpassen"}</Button></div>
        {open ? (
          <form onSubmit={(e) => { e.preventDefault(); zetKantoor(formulier(e.currentTarget)); setOpen(false); }} className="grid gap-3 sm:grid-cols-2">
            <Veld naam="naam" label="Naam van het kantoor" waarde={kantoor.naam} /><Veld naam="adres" label="Straat en nummer, of postbus" waarde={kantoor.adres} />
            <Veld naam="plaats" label="Postcode en plaats" waarde={kantoor.plaats} /><Veld naam="telefoon" label="Telefoon (mag leeg)" waarde={kantoor.telefoon} />
            <Button type="submit" className="cursor-pointer sm:justify-self-start">Opslaan</Button>
          </form>
        ) : null}
      </div>
    </div>
  );
}
