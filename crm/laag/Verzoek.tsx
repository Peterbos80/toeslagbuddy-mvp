// Op de cliëntkaart: laat de cliënt het zelf invullen, en neem de antwoorden met één klik over.
import { useEffect, useState } from "react";
import { useNotify, useUpdate } from "ra-core";
import { Button, buttonVariants } from "@/components/ui/button";
import type { Client } from "./dossier";
import { VELDEN, type Situatie } from "./controle";
import { isDemo, leesAntwoord, maakVerzoek, useBinnen, verzoekLink, verzoekWeg, type Antwoord } from "./verzoek";

const KNOP = buttonVariants({ variant: "outline", size: "sm" });
const dag = (s: string) => new Date(s).toLocaleDateString("nl-NL", { day: "numeric", month: "long" });
export function Invulverzoek({ c }: { c: Client }) {
  const [zet, { isPending }] = useUpdate(), meld = useNotify(), binnen = useBinnen(), v = c.verzoek, dicht = v && binnen.get(v.id), [a, setA] = useState<Antwoord | null>(null), [mis, setMis] = useState(false);
  useEffect(() => { let af = false; setA(null); setMis(false); if (v && dicht) leesAntwoord(v, dicht).then((x) => !af && setA(x), () => !af && setMis(true)); return () => { af = true; }; }, [v?.id, dicht]);
  const fout = (e: unknown) => meld((e as Error).message, { type: "error" });
  const bewaar = (nieuw: Partial<Client>, tekst: string, na?: () => void) => zet("contacts", { id: c.id, data: { ...nieuw, company_id: c.company_id }, previousData: c }, { onSuccess: () => { meld(tekst, { type: "success" }); na?.(); }, onError: fout });
  const maak = async () => { try { bewaar({ verzoek: await maakVerzoek() }, "De link is klaar. Stuur hem naar je cliënt."); } catch (e) { fout(e); } };
  const stop = (tekst: string) => { const id = v!.id; bewaar({ verzoek: null }, tekst, () => verzoekWeg(id).catch(() => {})); };
  const naam = c.first_name || "Je cliënt";

  if (v && mis) return <div className="rounded-xl bg-[#fde8e6] p-3 text-[#8c1c13] space-y-2"><p>De antwoorden van {naam} gaan niet open. Maak een nieuwe link.</p><Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => stop("De oude link is weg.")}>Oude link weghalen</Button></div>;
  if (v && a) {
    const oud = c.toeslag || {}, anders = VELDEN.filter((x) => a.situatie[x.naam] !== undefined && a.situatie[x.naam] !== (oud[x.naam] ?? "")), netto = a.situatie.netto_maand && !a.situatie.inkomen, leeg = VELDEN.filter((x) => ["leeftijd", "inkomen", "vermogen", "gemeente"].includes(x.naam) && !a.situatie[x.naam] && !(x.naam === "inkomen" && netto));
    const neemOver = () => { const id = v.id, situatie: Situatie = { ...oud, ...a.situatie }; if (netto) delete situatie.inkomen; bewaar({ toeslag: situatie, verzoek: null }, "Overgenomen. De controle is opnieuw gedaan.", () => verzoekWeg(id).catch(() => {})); };
    return (
      <div className="rounded-xl bg-[#e3f1fd] p-3 text-[#12283c] space-y-3" data-ingevuld={anders.length}>
        <p className="font-semibold">{naam} heeft de vragen ingevuld</p>
        {anders.length ? <table className="w-full"><caption className="sr-only">Wat er verandert</caption><thead><tr className="text-left"><th className="font-normal">Vraag</th><th className="pl-3 font-normal text-right">Was</th><th className="pl-3 font-normal text-right">Wordt</th></tr></thead><tbody>{netto && oud.inkomen ? <tr className="border-t border-[#b9d4ea]"><th scope="row" className="py-1 text-left font-normal">Bruto inkomen per jaar</th><td className="pl-3 text-right">{oud.inkomen}</td><td className="pl-3 text-right font-semibold">vervalt</td></tr> : null}{anders.map((x) => <tr key={x.naam} className="border-t border-[#b9d4ea]"><th scope="row" className="py-1 text-left font-normal">{x.naam === "netto_maand" ? "Netto per maand" : x.vraag.replace(/ \(.*/, "")}</th><td className="pl-3 text-right">{oud[x.naam] || "–"}</td><td className="pl-3 text-right font-semibold">{a.situatie[x.naam]}</td></tr>)}</tbody></table> : <p>Er is niets veranderd.</p>}
        {a.opmerking ? <p><strong>Opmerking:</strong> {a.opmerking}</p> : null}
        {leeg.length ? <p><strong>Nog navragen:</strong> {leeg.map((x) => x.vraag.toLowerCase()).join(", ")}.</p> : null}
        <div className="flex flex-wrap gap-2"><Button type="button" size="sm" className="cursor-pointer" disabled={isPending} onClick={neemOver}>Neem over</Button><Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={isPending} onClick={() => stop("Niet overgenomen.")}>Niet overnemen</Button></div>
      </div>
    );
  }
  if (v && new Date(v.tot) > new Date()) {
    const link = verzoekLink(v), tekst = `Beste ${c.first_name || "cliënt"},\n\nWil je deze vragen invullen? Dan kan ik nakijken of je alle toeslagen krijgt. Het duurt ongeveer vijf minuten. Je BSN is niet nodig.\n\n${link}\n\nDe link werkt tot en met ${dag(v.tot)}. Lukt het niet? Laat het me weten.`, email = c.email_jsonb?.[0]?.email;
    return (
      <div className="rounded-xl border p-3 space-y-3" data-verzoek={v.id}>
        <p><strong>De link is klaar.</strong> {naam} kan hem gebruiken tot en met {dag(v.tot)}. De antwoorden komen hier binnen.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" className="cursor-pointer" onClick={() => navigator.clipboard.writeText(tekst).then(() => meld("Het bericht met de link is gekopieerd.", { type: "success" }), () => meld("Kopiëren lukt niet. Gebruik de mailknop.", { type: "error" }))}>Kopieer bericht</Button>
          <a className={KNOP} href={`mailto:${email ? encodeURIComponent(email) : ""}?subject=${encodeURIComponent("Wil je dit invullen?")}&body=${encodeURIComponent(tekst)}`}>Mail</a>
          <a className={KNOP} href={`https://wa.me/?text=${encodeURIComponent(tekst)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>
          {isDemo() ? <a className={KNOP} href={link} target="_blank" rel="noopener">Vul zelf in als cliënt</a> : null}
          <Button type="button" size="sm" variant="ghost" className="cursor-pointer" disabled={isPending} onClick={() => stop("De link werkt niet meer.")}>Trek de link in</Button>
        </div>
      </div>
    );
  }
  return <Button type="button" size="sm" variant="outline" className="cursor-pointer" disabled={isPending} onClick={maak}>Laat {c.first_name || "de cliënt"} het invullen</Button>;
}
