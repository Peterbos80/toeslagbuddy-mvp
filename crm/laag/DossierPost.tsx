// Brieven: een ontvangen brief lezen (soort, termijn, wat te doen) en zelf een brief maken.
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { BRIEVEN, brief, datumTekst, type Stuk } from "./dossier";
import { formulier, Kies, Kop, Melding, metBedragen, Tekst, Veld, Zacht } from "./onderdelen";
import { useKantoor } from "./DossierStukken";

type Lezing = { leeg?: boolean; afzender: { naam: string; overheid: boolean } | null; soort: { naam: string; betekenis: string; doen: string[]; spoed: boolean } | null; termijnen: { label: string; datum: string; dagenOver: number }[]; dagtekening: string | null; bedragen: unknown[]; kenmerken: unknown[]; twijfel: string[]; zoekBriefdatum: boolean };
const VELD: Record<string, [string, "tekst" | "geld" | "datum" | "lang"]> = { wie: ["Aan wie", "tekst"], kenmerk: ["Kenmerk", "tekst"], bedrag: ["Openstaand bedrag", "geld"], termijnbedrag: ["Bedrag per maand", "geld"], vanaf: ["Eerste betaling op", "datum"], tot: ["Pauze tot", "datum"], besluitdatum: ["Datum van het besluit", "datum"], reden: ["Waarom ben je het er niet mee eens", "lang"] };
const kenmerkVan = (k: unknown) => (typeof k === "string" ? k : (k as { waarde?: string })?.waarde || "");

export function Post({ c, vooraf, taak, ga }: Deel) {
  const [kantoor] = useKantoor(), [gelezen, setGelezen] = useState<Lezing | null>(null), [soort, setSoort] = useState(vooraf.soort || "bewind"), [klaar, setKlaar] = useState<{ stuk: Stuk; nr: number } | null>(null);
  const lees = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const t = formulier(e.currentTarget).brief;
    // @ts-expect-error gewone JavaScript van de site
    const { leesBrief } = await import("@calc/brieflezer.js"); setGelezen(leesBrief(t));
  };
  const maak = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setKlaar({ stuk: brief(soort, metBedragen(e.currentTarget, VELD), c, kantoor), nr: (klaar?.nr || 0) + 1 }); };
  const g = gelezen, eerste = g?.termijnen?.[0], wie = g?.afzender?.naam || "";
  return (
    <div className="space-y-6">
      {vooraf.soort ? null : (
        <section className="space-y-3" data-lees={g?.soort?.naam || ""}>
          <Kop>Brief gekregen?</Kop>
          <form onSubmit={lees} className="space-y-3">
            <Veld naam="brief" label="Plak de tekst van de brief" soort="lang" verplicht hint="De tekst blijft op dit apparaat. We bewaren hem niet." />
            <Button type="submit" size="sm" className="cursor-pointer">Lees de brief</Button>
          </form>
          {g?.leeg ? <Melding>Plak iets meer tekst. Dan kunnen we de brief herkennen.</Melding> : g ? (
            <div className="space-y-3 rounded-xl border p-4">
              <p className="font-semibold">{g.soort ? g.soort.naam : g.afzender ? `Brief van ${wie}` : "We herkennen deze brief niet"}</p>
              {g.soort ? <><p>{g.soort.betekenis}</p><ul className="list-disc pl-5">{g.soort.doen.map((r) => <li key={r}>{r}</li>)}</ul></> : <p>Lees de brief zelf na. Kijk vooral naar een datum en een bedrag.</p>}
              {g.termijnen.map((t) => <Melding key={t.label} soort={t.dagenOver < 7 ? "fout" : "let"}>{t.label} <strong>{datumTekst(t.datum)}</strong>{t.dagenOver < 0 ? ". Die datum is voorbij." : ""}</Melding>)}
              {g.zoekBriefdatum ? <p>Zoek de datum bovenaan de brief. Vanaf die datum telt de termijn.</p> : null}
              {g.twijfel.length ? <p>Controleer deze brief goed: niet alles is duidelijk.</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button type="button" size="sm" className="cursor-pointer" onClick={() => taak(`${g.soort?.naam || "Brief"}${wie && !g.soort?.naam.includes(wie) ? ` van ${wie}` : ""}: ${eerste ? eerste.label.toLowerCase() : "nakijken"}`, eerste && eerste.dagenOver > 0 ? eerste.datum : undefined)}>Zet bij taken</Button>
                <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => ga("post", { soort: g.afzender?.overheid ? "bezwaar" : "saldo", wie, kenmerk: kenmerkVan(g.kenmerken[0]), besluitdatum: g.dagtekening || "" })}>Schrijf terug</Button>
              </div>
            </div>
          ) : null}
        </section>
      )}
      <section className="space-y-3" data-brief={soort}>
        <Kop>Brief maken</Kop>
        <Kies naam="soort" label="Wat wil je schrijven" waarde={soort} opties={Object.entries(BRIEVEN).map(([k, b]): [string, string] => [k, b.titel])} opVerander={(s) => { setSoort(s); setKlaar(null); }} />
        <Zacht>{BRIEVEN[soort].uitleg}</Zacht>
        <form onSubmit={maak} className="grid gap-3 sm:grid-cols-2" key={soort}>
          {BRIEVEN[soort].velden.map((v) => <div key={v} className={VELD[v][1] === "lang" ? "sm:col-span-2" : "min-w-0"}><Veld naam={v} label={VELD[v][0]} soort={VELD[v][1]} waarde={vooraf[v]} verplicht={v === "wie"} /></div>)}
          <Button type="submit" className="cursor-pointer sm:justify-self-start">Maak de brief</Button>
        </form>
        {kantoor.naam ? null : <p className="text-muted-foreground">De naam en het adres van je kantoor vul je één keer in bij Stukken. Daarna staan ze in elke brief.</p>}
        {klaar ? <Tekst key={klaar.nr} stuk={klaar.stuk} naam={`brief-${soort}-${c.title}`} /> : null}
      </section>
    </div>
  );
}
