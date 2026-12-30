// Budget en schulden: wat komt erin, wat gaat eruit, en wie krijgt nog geld.
import { useRef, type FormEvent } from "react";
import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { controleer } from "./controle";
import { budget, budgetSignalen, euro, getal, INKOMSTEN, PER, postNaam, SCHULDSTATUS, schuldTotaal, SPAREN, UITGAVEN, vulAan, type Post } from "./dossier";
import { formulier, Kies, Kop, Melding, Veld, Zacht } from "./onderdelen";

const Weg = ({ wat, doe, uit }: { wat: string; doe: () => void; uit: boolean }) => <Button type="button" variant="ghost" size="icon" className="size-8 cursor-pointer" aria-label={`${wat} weghalen`} disabled={uit} onClick={doe}><Trash2 className="size-4" /></Button>;

export function Geld({ c, d, bewaar, bezig }: Deel) {
  const regels = d.budget || [], u = controleer(c.title || "", c.toeslag), b = budget(regels), form = useRef<HTMLFormElement>(null);
  const bekend = vulAan(regels, c.toeslag, u).slice(regels.length), hoog = Math.max(b.in, b.uit + b.sparen, 1);
  const erbij = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = formulier(e.currentTarget), bedrag = getal(f.bedrag);
    if (bedrag > 0) { bewaar({ budget: [...regels, { post: f.post, bedrag, per: f.per }] }, `${postNaam(f.post)} toegevoegd.`); form.current?.reset(); }
  };
  const groep = (titel: string, kies: (r: Post) => boolean) => regels.some(kies) ? (
    <div className="min-w-0"><Kop>{titel}</Kop><ul>{regels.map((r, i) => kies(r) ? (
      <li key={i} className="flex items-center gap-2 border-t py-1"><span className="flex-1 min-w-0">{postNaam(r.post)}</span><span className="text-right">{euro(r.bedrag)} <span className="text-muted-foreground">{(PER[r.per] || PER.maand)[0]}</span></span><Weg wat={postNaam(r.post)} uit={bezig} doe={() => bewaar({ budget: regels.filter((_, j) => j !== i) }, `${postNaam(r.post)} weggehaald.`)} /></li>) : null)}</ul></div>) : null;
  const is = new Set(INKOMSTEN.map(([id]) => id));
  return (
    <div className="space-y-5" data-budget={b.over}>
      {regels.length ? (
        <>
          <div className="space-y-2">
            {([["Komt binnen", b.in, "bg-[#0b7a5e]"], ["Gaat eruit", b.uit, "bg-[#5b7fa3]"], ["Opzij", b.sparen, "bg-[#d9a520]"]] as const).filter(([, n]) => n > 0).map(([t, n, kleur]) => (
              <div key={t} className="grid grid-cols-[6.5rem_1fr_5.5rem] items-center gap-2"><span>{t}</span><span className="h-3 rounded-full bg-muted" aria-hidden="true"><span className={`block h-3 rounded-full ${kleur}`} style={{ width: `${Math.max(2, (n / hoog) * 100)}%` }} /></span><span className="text-right font-semibold">{euro(n)}</span></div>))}
          </div>
          <Melding soort={b.over < 0 ? "fout" : "goed"}><strong>{b.over < 0 ? `Tekort: ${euro(-b.over)} per maand` : `Over: ${euro(b.over)} per maand`}</strong></Melding>
          {budgetSignalen(regels, u).filter((s) => s.soort !== "tekort").map((s) => <p key={s.tekst} className="border-l-4 border-[#d9a520] pl-3">{s.tekst}</p>)}
          <div className="grid gap-5 xl:grid-cols-2">{groep("Inkomsten", (r) => is.has(r.post))}{groep("Uitgaven", (r) => !is.has(r.post) && r.post !== SPAREN[0])}{groep("Opzij", (r) => r.post === SPAREN[0])}</div>
        </>
      ) : <Zacht>Nog geen budget. Voeg de inkomsten en uitgaven toe. De posten zijn gelijk aan die van de rechtbank, zodat je ze later niet opnieuw hoeft in te delen.</Zacht>}
      {bekend.length ? <Button type="button" variant="outline" size="sm" className="h-auto min-h-8 whitespace-normal py-1.5 text-left cursor-pointer" disabled={bezig} onClick={() => bewaar({ budget: [...regels, ...bekend] }, "Overgenomen uit de toeslagencontrole.")}>Neem over wat we al weten: {bekend.map((r) => postNaam(r.post).toLowerCase()).join(", ")}</Button> : null}
      <form ref={form} onSubmit={erbij} className="grid gap-3 border-t pt-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end">
        <Kies naam="post" label="Post" opties={[["Inkomsten", INKOMSTEN], ["Uitgaven", UITGAVEN], ["Sparen", [SPAREN]]]} />
        <Veld naam="bedrag" label="Bedrag" soort="geld" verplicht />
        <Kies naam="per" label="Hoe vaak" waarde="maand" opties={Object.entries(PER).map(([k, [t]]): [string, string] => [k, t])} />
        <Button type="submit" className="h-10 cursor-pointer" disabled={bezig}>Voeg toe</Button>
      </form>
    </div>
  );
}

export function Schulden({ d, bewaar, bezig, ga, vooraf }: Deel) {
  const lijst = d.schulden || [], t = schuldTotaal(lijst), form = useRef<HTMLFormElement>(null);
  const erbij = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault(); const f = formulier(e.currentTarget);
    bewaar({ schulden: [...lijst, { wie: f.wie, kenmerk: f.kenmerk, bedrag: getal(f.bedrag), aflossing: getal(f.aflossing), status: getal(f.bedrag) > 0 ? "bekend" : "nieuw" }] }, `${f.wie} toegevoegd.`); if (vooraf.schuld) ga("schulden"); else form.current?.reset();
  };
  const pas = (i: number, nieuw: object) => bewaar({ schulden: lijst.map((s, j) => (j === i ? { ...s, ...nieuw } : s)) });
  return (
    <div className="space-y-5" data-schuld={t.bedrag}>
      {lijst.length ? (
        <>
          <p><strong className="text-lg">{euro(t.bedrag)}</strong> open bij {t.aantal} {t.aantal === 1 ? "schuldeiser" : "schuldeisers"}{t.aflossing ? `, ${euro(t.aflossing)} aflossing per maand` : ""}{t.onbekend ? `. Van ${t.onbekend} is het bedrag nog niet bekend` : ""}.</p>
          <ul>{lijst.map((s, i) => (
            <li key={i} className="grid gap-2 border-t py-3 sm:grid-cols-[1fr_12rem_auto] sm:items-center">
              <div className="min-w-0"><p className="font-semibold">{s.wie}</p><p className="text-muted-foreground">{s.bedrag ? euro(s.bedrag) : "Bedrag nog niet bekend"}{s.aflossing ? `, ${euro(s.aflossing)} per maand` : ""}{s.kenmerk ? `, kenmerk ${s.kenmerk}` : ""}</p></div>
              <Kies naam={`status${i}`} label={`Status van ${s.wie}`} stil waarde={s.status} opties={Object.entries(SCHULDSTATUS)} opVerander={(status) => pas(i, { status })} />
              <div className="flex gap-1"><Button type="button" size="sm" variant="outline" className="cursor-pointer" aria-label={`Maak een brief aan ${s.wie}`} onClick={() => ga("post", { soort: s.bedrag ? "regeling" : "saldo", wie: s.wie, kenmerk: s.kenmerk || "", bedrag: s.bedrag ? String(s.bedrag).replace(".", ",") : "" })}>Maak een brief</Button><Weg wat={s.wie} uit={bezig} doe={() => bewaar({ schulden: lijst.filter((_, j) => j !== i) }, `${s.wie} weggehaald.`)} /></div>
            </li>))}</ul>
        </>
      ) : <Zacht>Nog geen schulden. Weet je het bedrag nog niet? Vul dan alleen de naam in. Je kunt daarna meteen een brief maken om het op te vragen.</Zacht>}
      <form ref={form} onSubmit={erbij} className="grid gap-3 border-t pt-4 sm:grid-cols-2">
        {vooraf.schuld ? <p className="sm:col-span-2" data-uit-brief><strong>Uit de brief overgenomen.</strong> Controleer het en klik op Voeg schuld toe.</p> : null}
        <Veld naam="wie" label="Schuldeiser" waarde={vooraf.schuld && vooraf.wie} verplicht /><Veld naam="kenmerk" label="Kenmerk (mag leeg)" waarde={vooraf.schuld && vooraf.kenmerk} />
        <Veld naam="bedrag" label="Bedrag (mag leeg)" soort="geld" waarde={vooraf.schuld && vooraf.bedrag} /><Veld naam="aflossing" label="Aflossing per maand (mag leeg)" soort="geld" />
        <Button type="submit" className="h-10 cursor-pointer sm:justify-self-start" disabled={bezig}>Voeg schuld toe</Button>
      </form>
    </div>
  );
}
