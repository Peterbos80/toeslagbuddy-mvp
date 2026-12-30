// Klachten: wat is er gemeld, wie pakt het op, en wat is de uitkomst? Plus het register van het hele kantoor.
import { useRef, useState, type FormEvent } from "react";
import { useDataProvider } from "ra-core";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { datumTekst, klachtenlijst, type Client, type Stuk } from "./dossier";
import { formulier, Kop, Tekst, Veld, Zacht } from "./onderdelen";

const vandaag = () => new Date().toLocaleDateString("sv-SE");
export function Klachten({ d, bewaar, bezig }: Deel) {
  const lijst = d.klachten || [], form = useRef<HTMLFormElement>(null), bron = useDataProvider(), [sluit, setSluit] = useState<number | null>(null), [register, setRegister] = useState<{ stuk: Stuk; nr: number } | null>(null);
  const erbij = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); const f = formulier(e.currentTarget); bewaar({ klachten: [...lijst, { datum: f.datum, wat: f.wat, wie: f.wie }] }, "De klacht staat in het register."); form.current?.reset(); };
  const klaar = (e: FormEvent<HTMLFormElement>, i: number) => { e.preventDefault(); const f = formulier(e.currentTarget); bewaar({ klachten: lijst.map((k, j) => (j === i ? { ...k, klaarOp: f.klaarOp, uitkomst: f.uitkomst } : k)) }, "De klacht is afgehandeld."); setSluit(null); };
  const maak = async (jaar: string) => { const { data } = await bron.getList<Client>("contacts", { filter: {}, pagination: { page: 1, perPage: 5000 }, sort: { field: "id", order: "ASC" } }); setRegister({ stuk: klachtenlijst(data, jaar), nr: (register?.nr || 0) + 1 }); };
  const jaar = String(new Date().getFullYear());
  return (
    <div className="space-y-5" data-klachten={lijst.length}>
      <Zacht>Schrijf elke klacht op, ook een kleine. Nodig de cliënt snel uit voor een gesprek. Laat een collega de klacht behandelen als hij over jou gaat.</Zacht>
      {lijst.length ? <ul>{lijst.map((k, i) => (
        <li key={i} className="space-y-2 border-t py-3"><p><strong>{k.wat}</strong></p><p className="text-muted-foreground">Ontvangen op {datumTekst(k.datum)}{k.wie ? `, behandeld door ${k.wie}` : ""}</p>
          {k.klaarOp ? <p className="text-[#075a45] dark:text-emerald-300">Afgehandeld op {datumTekst(k.klaarOp)}: {k.uitkomst}</p> : sluit === i ? (
            <form onSubmit={(e) => klaar(e, i)} className="grid gap-3 sm:grid-cols-2"><div className="sm:col-span-2"><Veld naam="uitkomst" label="Wat is er afgesproken" soort="lang" verplicht /></div><Veld naam="klaarOp" label="Afgehandeld op" soort="datum" waarde={vandaag()} verplicht /><Button type="submit" className="self-end cursor-pointer" disabled={bezig}>Opslaan</Button></form>
          ) : <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => setSluit(i)}>Handel af</Button>}</li>))}</ul> : null}
      <form ref={form} onSubmit={erbij} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Veld naam="wat" label="Waar gaat de klacht over" soort="lang" verplicht /></div>
        <Veld naam="datum" label="Ontvangen op" soort="datum" waarde={vandaag()} verplicht /><Veld naam="wie" label="Wie behandelt de klacht" />
        <Button type="submit" className="cursor-pointer sm:justify-self-start" disabled={bezig}>Voeg klacht toe</Button>
      </form>
      <div className="space-y-3 border-t pt-4"><Kop>Register van je kantoor</Kop><p>Alle klachten van een jaar op een rij, met alleen dossiernummers.</p>
        <div className="flex flex-wrap gap-2">{[jaar, String(Number(jaar) - 1)].map((j) => <Button key={j} type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => maak(j)}>Maak het register van {j}</Button>)}</div>
        {register ? <Tekst key={register.nr} stuk={register.stuk} naam={register.stuk.titel.toLowerCase().replace(/ /g, "-")} /> : null}</div>
    </div>
  );
}
