// Vaste momenten van bewind en curatele, met bron. En: heb je voor een uitgave toestemming nodig?
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { useNotify } from "ra-core";
import { agendaMelding, naarAgenda } from "./agenda";
import type { Deel } from "./Dossier";
import { datumTekst, getal, startlijst, MAATREGELEN, teLaat, termijnen, toestemming, type Termijn } from "./dossier";
import { Bron, formulier, Kies, Kop, Melding, Veld, Zacht } from "./onderdelen";

const wanneer = (t: Termijn) => (t.klaar ? "Klaar" : teLaat(t) ? `Was ${datumTekst(t.datum)}` : t.vanaf ? (t.dagen <= 0 ? "Kan nu" : `Kan vanaf ${datumTekst(t.datum)}`) : `Uiterlijk ${datumTekst(t.datum)}`);

export function Termijnen({ c, d, bewaar, bezig, taak, taken }: Deel) {
  const meld = useNotify(), alle = termijnen(d), lijst = [...alle.filter((t) => !t.klaar), ...alle.filter((t) => t.klaar)], [open, setOpen] = useState(!d.start), [vraag, setVraag] = useState({ bedrag: "", soort: "aankoop", wilsbekwaam: "nee" });
  const opslaan = (e: FormEvent<HTMLFormElement>) => { e.preventDefault(); bewaar(formulier(e.currentTarget), "Opgeslagen. De termijnen zijn bijgewerkt."); setOpen(false); };
  const antwoord = getal(vraag.bedrag) > 0 || vraag.soort !== "aankoop" ? toestemming({ bedrag: getal(vraag.bedrag), soort: vraag.soort, wilsbekwaam: vraag.wilsbekwaam === "ja" }) : null;
  return (
    <div className="space-y-5" data-termijnen={lijst.length}>
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-48"><strong>{MAATREGELEN[d.maatregel || "bewind"]}</strong>{d.start ? ` sinds ${datumTekst(d.start)}` : ""}{d.einde ? `, tot ${datumTekst(d.einde)}` : ""}{d.bm ? `. Nummer van de rechtbank: ${d.bm}` : ""}</p>
        <Button type="button" size="sm" variant="outline" className="cursor-pointer" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Sluiten" : "Aanpassen"}</Button>
        {alle.length ? <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => naarAgenda([c]).then((n) => meld(agendaMelding(n), { type: n ? "success" : "info" }))}>Zet in mijn agenda</Button> : null}
      </div>
      {open ? (
        <form onSubmit={opslaan} className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2">
          <Kies naam="maatregel" label="Soort hulp" waarde={d.maatregel || "bewind"} opties={Object.entries(MAATREGELEN)} />
          <Veld naam="start" label="Begonnen op" soort="datum" waarde={d.start} />
          <Veld naam="einde" label="Gestopt op (als het is gestopt)" soort="datum" waarde={d.einde} />
          <Veld naam="bm" label="Nummer van de rechtbank (mag leeg)" waarde={d.bm} />
          <Veld naam="leefgelddag" label="Leefgeld komt op (bijvoorbeeld vrijdag)" waarde={d.leefgelddag} />
          <Button type="submit" className="h-10 self-end cursor-pointer" disabled={bezig}>Opslaan</Button>
        </form>
      ) : null}
      {!d.klaar?.startlijst && d.start && !d.einde && Date.now() - Date.parse(d.start) < 125 * 86400000 ? <div className="flex flex-wrap items-center gap-3 rounded-xl bg-[#e3f1fd] p-4 text-[#12283c]"><p className="flex-1 min-w-48"><strong>Net begonnen?</strong> Zet de {startlijst(d).length} eerste stappen in één keer bij je taken, met een datum.</p><Button type="button" size="sm" className="cursor-pointer" disabled={bezig} onClick={() => taken(startlijst(d), { klaar: { ...d.klaar, startlijst: true } })}>Zet de startlijst klaar</Button></div> : null}
      {lijst.length ? <ul>{lijst.map((t) => (
        <li key={t.id} className="grid grid-cols-[auto_1fr] items-start gap-x-3 gap-y-2 border-t py-3 sm:grid-cols-[auto_1fr_auto]" data-termijn={t.id}>
          <Checkbox className="mt-0.5 size-5 cursor-pointer" aria-label={`Klaar: ${t.titel}`} checked={t.klaar} disabled={bezig} onCheckedChange={(v: boolean) => bewaar({ klaar: { ...d.klaar, [t.id]: v } }, v ? "Afgevinkt." : "Weer open.")} />
          <div className="min-w-0"><p className={`font-semibold ${t.klaar ? "line-through" : ""}`}>{t.titel}</p><p className={teLaat(t) ? "font-semibold text-[#8c1c13] dark:text-red-300" : ""}>{wanneer(t)}</p>{t.klaar ? null : <p className="text-muted-foreground">{t.tekst} <Bron bron={t.bron} /></p>}</div>
          {t.klaar ? null : <Button type="button" size="sm" variant="outline" className="col-start-2 justify-self-start cursor-pointer sm:col-start-3" aria-label={`Zet bij taken: ${t.titel}`} onClick={() => taak(t.titel, t.dagen > 0 ? t.datum : undefined, "termijn")}>Zet bij taken</Button>}
        </li>))}</ul>
        : <Zacht>{d.maatregel === "schuldhulp" ? "Bij schuldhulp en budgetbeheer gelden geen vaste termijnen van de rechtbank." : "Vul de datum in waarop het is begonnen. Dan staan alle termijnen er meteen."}</Zacht>}
      {d.maatregel === "schuldhulp" ? null : (
        <div className="space-y-3 rounded-xl bg-muted p-4">
          <Kop>Mag deze uitgave zonder toestemming?</Kop>
          <div className="grid gap-3 sm:grid-cols-3">
            <Veld naam="grens" label="Bedrag voor dit doel, dit jaar" soort="geld" waarde={vraag.bedrag} opVerander={(bedrag) => setVraag({ ...vraag, bedrag })} />
            <Kies naam="grenssoort" label="Waar gaat het om" waarde={vraag.soort} opties={[["aankoop", "Iets kopen of betalen"], ["schenking", "Een schenking, lening of schikking"], ["woning", "Een woning kopen, verkopen, huren of opzeggen"]]} opVerander={(soort) => setVraag({ ...vraag, soort })} />
            <Kies naam="grenswil" label="Kan de cliënt dit zelf beslissen, volgens de rechter" waarde={vraag.wilsbekwaam} opties={[["ja", "Ja"], ["nee", "Nee"]]} opVerander={(wilsbekwaam) => setVraag({ ...vraag, wilsbekwaam })} />
          </div>
          {antwoord ? <Melding soort={antwoord.nodig ? "let" : "goed"}>{antwoord.tekst}</Melding> : null}
        </div>
      )}
    </div>
  );
}
