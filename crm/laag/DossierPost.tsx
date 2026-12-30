// Brieven: een ontvangen brief lezen (soort, termijn, wat te doen) en zelf een brief maken.
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { BRIEVEN, brief, datumTekst, type Stuk } from "./dossier";
import { formulier, Kies, Kop, Melding, metBedragen, Tekst, Veld, Zacht } from "./onderdelen";
import { useKantoor } from "./DossierStukken";

type Lezing = { leeg?: boolean; afzender: { naam: string; overheid: boolean } | null; soort: { naam: string; betekenis: string; doen: string[]; spoed: boolean } | null; termijnen: { label: string; datum: string; dagenOver: number }[]; dagtekening: string | null; bedragen: { bedrag: number; label: string }[]; kenmerken: unknown[]; twijfel: string[]; zoekBriefdatum: boolean };
const VELD: Record<string, [string, "tekst" | "geld" | "datum" | "lang"]> = { wie: ["Aan wie", "tekst"], kenmerk: ["Kenmerk", "tekst"], bedrag: ["Openstaand bedrag", "geld"], termijnbedrag: ["Bedrag per maand", "geld"], vanaf: ["Eerste betaling op", "datum"], tot: ["Pauze tot", "datum"], besluitdatum: ["Datum van het besluit", "datum"], reden: ["Waarom ben je het er niet mee eens", "lang"] };
const kenmerkVan = (k: unknown) => (typeof k === "string" ? k : (k as { waarde?: string })?.waarde || "");

export function Post({ c, vooraf, taak, ga }: Deel) {
  const [kantoor] = useKantoor(), [gelezen, setGelezen] = useState<(Lezing & { kop?: string }) | null>(null), [soort, setSoort] = useState(vooraf.soort || "bewind"), [klaar, setKlaar] = useState<{ stuk: Stuk; nr: number } | null>(null);
  const vak = useRef<HTMLFormElement>(null), [stand, setStand] = useState(""), [bezigMet, setBezigMet] = useState(false);
  // Foto of pdf: lezen op dit apparaat (dezelfde leeshulp als BriefBuddy) en de tekst in het vak zetten
  const kies = async (e: ChangeEvent<HTMLInputElement>) => {
    const invoer = e.currentTarget, bestanden = [...(invoer.files || [])]; if (!bestanden.length) return;
    setBezigMet(true); setGelezen(null);
    try {
      // @ts-expect-error gewone JavaScript van de site
      const { leesFotos } = await import("@calc/brief-foto.js"), { tekst, onscherp, uitFoto } = await leesFotos(bestanden, setStand);
      if (tekst) { (vak.current!.elements.namedItem("brief") as HTMLTextAreaElement).value = tekst; vak.current!.requestSubmit(); }
      setStand(!tekst ? "De brief is niet goed te lezen. We hebben niets overgenomen. Maak een scherpe foto, recht van boven." : `${onscherp.length ? `Bladzijde ${onscherp.join(" en ")} was niet goed te lezen. ` : ""}${uitFoto ? "Gelezen van een foto. Vergelijk de datum en de bedragen met de brief." : "De pdf is gelezen."}`);
    } catch (f) { setStand((f as { uitleg?: string }).uitleg || "Het lezen lukt niet op dit apparaat. Plak de tekst hieronder."); }
    setBezigMet(false); invoer.value = "";
  };
  const lees = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const t = formulier(e.currentTarget).brief;
    // @ts-expect-error gewone JavaScript van de site
    const { leesBrief } = await import("@calc/brieflezer.js"); setGelezen({ ...leesBrief(t), kop: t.split("\n").map((r) => r.trim()).find((r) => /[a-z]{3}/i.test(r) && !/^(aan|datum|betreft|postbus)\b/i.test(r))?.slice(0, 60) });
  };
  const maak = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); setKlaar({ stuk: brief(soort, metBedragen(e.currentTarget, VELD), c, kantoor), nr: (klaar?.nr || 0) + 1 }); };
  const g = gelezen, eerste = g?.termijnen?.[0], wie = (/^een /.test(g?.afzender?.naam || "een ") ? g?.kop : g?.afzender?.naam) || "", /* onbekend bureau: de naam bovenaan de brief */ open = g?.bedragen?.find((b) => b.label === "te betalen") || g?.bedragen?.[0];
  return (
    <div className="space-y-6">
      {vooraf.soort ? null : (
        <section className="space-y-3" data-lees={g?.soort?.naam || ""}>
          <Kop>Brief gekregen?</Kop>
          <div className="flex flex-wrap items-center gap-3">
            <label className={`${buttonVariants({ size: "sm" })} relative cursor-pointer has-focus-visible:ring-3 ${bezigMet ? "opacity-60" : ""}`}>Kies een foto of pdf<input type="file" accept="image/*,application/pdf,.pdf" multiple disabled={bezigMet} onChange={kies} className="absolute inset-0 cursor-pointer opacity-0" /></label>
            <p role="status" className="min-w-0 flex-1 text-muted-foreground" data-leesstand>{stand}</p>
          </div>
          <form ref={vak} onSubmit={lees} className="space-y-3">
            <Veld naam="brief" label="Of plak de tekst van de brief" soort="lang" verplicht hint="De brief blijft op dit apparaat. We bewaren hem niet." />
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
                {open && open.label !== "je krijgt" ? <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => ga("schulden", { schuld: "1", wie, kenmerk: kenmerkVan(g.kenmerken[0]), bedrag: String(open.bedrag).replace(".", ",") })}>Zet bij schulden</Button> : null}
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
