// Over alle cliënten heen: welke termijn komt eraan, wie komt geld tekort, welke schuld moet je nog opvragen?
import { useGetList, useNotify } from "ra-core";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useIsMobile } from "@/hooks/use-mobile";
import { budget, datumTekst, euro, nuDoen, schuldTotaal, teLaat, termijnen, type Client } from "./dossier";
import { agendaMelding, naarAgenda } from "./agenda";
import { useBinnen } from "./verzoek";

export const Aandacht = () => {
  const { data } = useGetList<Client>("contacts", { pagination: { page: 1, perPage: 5000 }, sort: { field: "id", order: "ASC" } }), mobiel = useIsMobile();
  const meld = useNotify(), binnen = useBinnen(), punten = (data || []).filter((c) => (c.dossier || c.verzoek) && c.status !== "archived").flatMap((c) => {
    const d = c.dossier || {}, naam = `${c.first_name || ""} ${c.last_name || ""}`.trim() || c.title, uit: { c: Client; naam: string; tekst: string; tab: string; rang: number; erg: boolean }[] = [], b = budget(d.budget), s = schuldTotaal(d.schulden);
    if (c.verzoek && binnen.has(c.verzoek.id)) uit.push({ c, naam, tab: "geld", erg: false, rang: -1, tekst: "Heeft de vragen ingevuld. Neem de antwoorden over" });
    for (const t of nuDoen(termijnen(d))) uit.push({ c, naam, tab: "termijnen", erg: teLaat(t), rang: t.vanaf ? 40 + Math.min(0, t.dagen) / 100 : t.dagen, tekst: `${t.titel}: ${t.vanaf && t.dagen <= 0 ? "kan nu" : `${teLaat(t) ? "was" : t.vanaf ? "kan vanaf" : "uiterlijk"} ${datumTekst(t.datum)}`}` });
    if (b.over < 0) uit.push({ c, naam, tab: "geld", erg: true, rang: 31, tekst: `Tekort van ${euro(-b.over)} per maand` });
    const klacht = (d.klachten || []).find((k) => !k.klaarOp); if (klacht) uit.push({ c, naam, tab: "klachten", erg: true, rang: 1, tekst: `Klacht van ${datumTekst(klacht.datum)} staat nog open` });
    if (s.opvragen) uit.push({ c, naam, tab: "schulden", erg: false, rang: 35, tekst: s.opvragen === 1 ? "1 schuld nog opvragen" : `${s.opvragen} schulden nog opvragen` });
    return uit;
  }).sort((a, b) => a.rang - b.rang);
  if (!punten.length) return null;
  return (
    <Card className="py-4" data-aandacht={punten.length}>
      <CardContent className="px-4"><div className="flex flex-wrap items-center justify-between gap-2"><h2 className="text-lg font-semibold">Vraagt aandacht</h2><Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={() => naarAgenda(data || []).then((n) => meld(agendaMelding(n), { type: n ? "success" : "info" }))}>Zet alle termijnen in mijn agenda</Button></div>
        <ul>{punten.slice(0, 8).map((p, i) => <li key={i} className="border-t first:border-0"><Link to={`/contacts/${p.c.id}/show?d=${p.tab}${mobiel ? "&tab=details" : ""}`} className="flex flex-wrap gap-x-3 py-2 hover:underline"><span className="font-semibold">{p.naam}</span><span className={p.erg ? "text-[#8c1c13] dark:text-red-300" : ""}>{p.tekst}</span></Link></li>)}</ul>
        {punten.length > 8 ? <p className="text-sm text-muted-foreground">En nog {punten.length - 8}. Ze staan er zodra je deze hebt gedaan.</p> : null}
      </CardContent>
    </Card>
  );
};
