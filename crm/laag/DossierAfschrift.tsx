// Bankafschriften optellen tot de posten van de rekening en verantwoording. Losse betalingen bewaren we nooit.
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { EIGEN, euro, INKOMSTEN, leesAfschrift, UITGAVEN, verantwoording, voegSamen, type Jaar, type Rekening } from "./dossier";
import { Kies, Kop, Melding, Zacht } from "./onderdelen";

export function Verantwoording({ d, bewaar, bezig }: Deel) {
  const [bestanden, setBestanden] = useState<Rekening[][]>([]), [fouten, setFouten] = useState<string[]>([]), [keuzes, setKeuzes] = useState<Record<string, string>>(d.keuzes || {}), [gekozen, setGekozen] = useState(""), [leest, setLeest] = useState(false);
  const rek = useMemo(() => voegSamen(bestanden), [bestanden]);
  const jaren = [...new Set(rek.flatMap((r) => r.rijen.map((x) => x.datum.slice(0, 4))))].sort().reverse(), jaar = gekozen || jaren[0] || "";
  const v = useMemo(() => (jaar ? verantwoording(rek, Number(jaar), keuzes) : null), [rek, jaar, keuzes]);
  const lees = async (l: FileList | null) => {
    if (!l?.length) return; setLeest(true); const goed: Rekening[][] = [], mis: string[] = [];
    for (const f of Array.from(l)) {
      try {
        if (f.size > 20 * 1024 * 1024) throw new Error("groot");
        // @ts-expect-error gewone JavaScript van de site
        const teksten: string[] = /\.zip$/i.test(f.name) ? (await (await import("@calc/xlsx.js")).leesZip(await f.arrayBuffer())).map((x: { tekst: string }) => x.tekst) : [await f.text()];
        const uit = teksten.map(leesAfschrift), ok = uit.filter((x) => !x.fout); if (!ok.length) throw new Error("onbekend"); ok.forEach((x) => goed.push(x.lijst));
      } catch { mis.push(f.name); }
    }
    setBestanden((b) => [...b, ...goed]); setFouten(mis); setLeest(false);
  };
  const opslaan = () => {
    if (!v) return; const { open: _, ...totalen } = v as Jaar & { open: unknown };
    bewaar({ jaren: { ...d.jaren, [jaar]: totalen }, keuzes }, `De totalen van ${jaar} staan in het dossier.`);
  };
  const Lijst = ({ titel, posten, o, totaal }: { titel: string; posten: [string, string][]; o: Record<string, number>; totaal: number }) => (
    <table className="w-full"><caption className="text-left text-base font-semibold pb-1">{titel}</caption><tbody>{posten.filter(([id]) => o[id]).map(([id, n]) => <tr key={id} className="border-t"><th scope="row" className="py-1.5 text-left font-normal">{n}</th><td className="text-right">{euro(o[id])}</td></tr>)}<tr className="border-t font-semibold"><th scope="row" className="py-1.5 text-left">Totaal</th><td className="text-right">{euro(totaal)}</td></tr></tbody></table>);
  const oud = Object.values(d.jaren || {});
  return (
    <div className="space-y-5" data-afschrift={v ? v.aantal : 0} data-open={v ? v.open.length : ""}>
      <Zacht>Kies de bankbestanden van een heel jaar: CAMT.053, MT940 of CSV, ook als zip. We tellen alles op tot de posten van de rechtbank. De bestanden blijven op dit apparaat. Alleen de totalen komen in het dossier.</Zacht>
      <label className="inline-flex h-10 cursor-pointer items-center rounded-md bg-primary px-4 font-medium text-primary-foreground focus-within:outline-3 focus-within:outline-ring">{leest ? "Bezig met lezen" : bestanden.length ? "Voeg nog een bestand toe" : "Kies bankbestanden"}<input type="file" multiple accept=".xml,.940,.mt940,.sta,.swi,.txt,.csv,.zip" className="sr-only" onChange={(e) => { lees(e.target.files); e.target.value = ""; }} /></label>
      {fouten.length ? <Melding soort="fout">Niet gelezen: {fouten.join(", ")}. Download bij de bank een bestand in CAMT.053, MT940 of CSV.</Melding> : null}
      {v ? (
        <>
          {jaren.length > 1 ? <Kies naam="jaar" label="Jaar" waarde={jaar} opties={jaren.map((j): [string, string] => [j, j])} opVerander={setGekozen} /> : null}
          <p><strong>{v.aantal}</strong> betalingen in {jaar}, op {rek.length} {rek.length === 1 ? "rekening" : "rekeningen"}.</p>
          {v.klopt === true ? <Melding soort="goed">Het saldo klopt: begin {euro(v.begin!)}, eind {euro(v.eind!)}.</Melding> : v.klopt === false ? <Melding soort="fout">Het saldo klopt niet. Er mist waarschijnlijk een afschrift.</Melding> : <Melding>In deze bestanden staat geen saldo. Controleer het begin en het eind zelf.</Melding>}
          {v.open.length ? (
            <div className="space-y-2"><Kop>Kies nog een post ({v.open.length})</Kop><Zacht>Je kiest één keer per naam. De keuze geldt voor alle betalingen met die naam, ook volgend jaar.</Zacht>
              <ul>{v.open.slice(0, 40).map((o) => <li key={o.sleutel} className="grid gap-2 border-t py-2 sm:grid-cols-[1fr_16rem] sm:items-center"><div className="min-w-0"><p className="font-semibold break-words">{o.naam}</p><p className="text-muted-foreground">{o.bij ? "Ontvangen" : "Betaald"}: {euro(o.bedrag)}{o.aantal > 1 ? `, ${o.aantal} keer` : ""}</p></div>
                <Kies naam={o.sleutel} label={`Post voor ${o.naam}`} stil waarde="" opties={[["", "Kies een post"], ...(o.bij ? INKOMSTEN : UITGAVEN), EIGEN, ...(o.bij ? UITGAVEN.map(([id, n]): [string, string] => [id, `Terug van: ${n}`]) : [])]} opVerander={(w) => w && setKeuzes({ ...keuzes, [o.sleutel]: w })} /></li>)}</ul></div>
          ) : <Melding soort="goed">Alles heeft een post.</Melding>}
          <div className="grid gap-5 xl:grid-cols-2"><Lijst titel="Inkomsten" posten={INKOMSTEN} o={v.in} totaal={v.totaalIn} /><Lijst titel="Uitgaven" posten={UITGAVEN} o={v.uit} totaal={v.totaalUit} /></div>
          <Button type="button" className="cursor-pointer" disabled={bezig || v.open.length > 0} onClick={opslaan}>Zet de totalen van {jaar} in het dossier</Button>
          {v.open.length ? <Zacht>Dit kan zodra alles een post heeft.</Zacht> : null}
        </>
      ) : null}
      {oud.length ? <div className="border-t pt-4"><Kop>Bewaard</Kop><ul>{oud.map((j) => <li key={j.jaar} className="py-1">{j.jaar}: {euro(j.totaalIn)} binnen, {euro(j.totaalUit)} eruit. Het stuk maak je bij Stukken.</li>)}</ul></div> : null}
    </div>
  );
}
