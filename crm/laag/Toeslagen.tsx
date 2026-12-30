// De toeslagencontrole op de cliëntkaart: wat krijgt iemand, waar heeft die recht op, en wat moet er gebeuren.
// Dit is van ons; al het andere in het CRM is Atomic CRM.
import { useMemo, useState, type FormEvent } from "react";
import { useCreate, useGetList, useNotify, useRecordContext, useRefresh, useUpdate } from "ra-core";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Contact } from "@/components/atomic-crm/types";
import { controleer, JAAR, notitie, samenvatting, VELDEN, wat, type Situatie } from "./controle";

export type Client = Contact & { toeslag?: Situatie };
const euro = (n: number) => `€ ${Math.round(n).toLocaleString("nl-NL")}`;
const KLEUR: Record<string, string> = { mist: "bg-[#fff5d9] text-[#6f4e00]", klopt: "bg-[#ddf5ea] text-[#075a45]", risico: "bg-[#fde8e6] text-[#8c1c13]" };
const TOESLAGEN = [["zorgtoeslag", "Zorgtoeslag"], ["huurtoeslag", "Huurtoeslag"], ["kindgebondenBudget", "Kindgebonden budget"]] as const;
const SOORT = (t: string) => (/zorg/i.test(t) ? "zorgtoeslag" : /huur/i.test(t) ? "huurtoeslag" : /kindgebonden/i.test(t) ? "kindgebonden" : /gemeente/i.test(t) ? "gemeente" : "overig");

export const Toeslagen = () => {
  const c = useRecordContext<Client>();
  const [open, setOpen] = useState(false);
  const [bewaar, { isPending }] = useUpdate(), [maak] = useCreate();
  const meld = useNotify(), ververs = useRefresh(), mobiel = useIsMobile();
  const { data: dienst } = useGetList("companies", { filter: { name: "Dienst Toeslagen" }, pagination: { page: 1, perPage: 1 } });
  const { data: lopend } = useGetList("deals", { filter: { "contact_ids@cs": `{${c?.id}}` }, pagination: { page: 1, perPage: 50 } }, { enabled: c?.id != null });
  const u = useMemo(() => controleer(c?.title || "", c?.toeslag), [c]);
  if (!c) return null;
  const fout = (e: unknown) => meld((e as Error).message, { type: "error" });
  const opslaan = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const toeslag = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, v]) => [k, String(v).trim()]));
    bewaar("contacts", { id: c.id, data: { ...c, toeslag }, previousData: c }, { onSuccess: () => { setOpen(false); meld("Opgeslagen. De controle is opnieuw gedaan.", { type: "success" }); }, onError: fout });
  };
  const o = u && samenvatting(u);
  const actie = (s: NonNullable<typeof u>["signalen"][number]) => maak("deals", { data: {
    name: s.soort === "gemist" ? `${s.toeslag} aanvragen` : s.soort === "gemeente" ? "Regeling van de gemeente aanvragen" : `${s.toeslag} nakijken`, company_id: s.soort === "gemeente" ? c.company_id : dienst?.[0]?.id ?? c.company_id, contact_ids: [c.id],
    categories: [SOORT(s.toeslag)], stage: "opportunity", description: [s.tekst, s.doen].filter(Boolean).join(" "), amount: Math.round(s.bedragJaar || 0), sales_id: c.sales_id, index: 0,
    expected_closing_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), created_at: new Date().toISOString(), updated_at: new Date().toISOString() } },
  { onSuccess: () => { meld(mobiel ? "Toegevoegd. Je ziet je acties op een groter scherm." : "Toegevoegd bij Acties.", { type: "success" }); ververs(); }, onError: fout });
  const schrijf = () => u && maak("contact_notes", { data: { contact_id: c.id, text: notitie(c.title, c.toeslag!, u), date: new Date().toISOString(), sales_id: c.sales_id, status: c.status, attachments: [] } },
    { onSuccess: () => { meld("De notitie staat in het dossier.", { type: "success" }); ververs(); }, onError: fout });
  const alActie = (t: string) => (lopend || []).some((d) => !["won", "lost"].includes(d.stage) && !d.archived_at && d.categories?.includes(SOORT(t)));

  return (
    <Card className="mb-6 py-4" data-toeslagen={o?.soort || "leeg"}>
      <CardContent className="px-4 space-y-4 text-sm">
        <h2 className="text-lg font-semibold">Toeslagen {JAAR}</h2>
        {!u || !o ? <p>Vul de leeftijd en het inkomen in. Dan zie je direct op welke toeslagen deze cliënt recht heeft.</p> : (
          <>
            <div className={`rounded-xl p-3 ${KLEUR[o.soort] || "bg-[#e3f1fd] text-[#12283c]"}`}><p className="font-semibold">{o.kop}</p><p>{o.tekst}</p></div>
            <table className="w-full">
              <thead><tr className="text-left text-muted-foreground"><th className="font-normal pb-1">Per maand</th><th className="font-normal pb-1 text-right">Krijgt nu</th><th className="font-normal pb-1 text-right">Recht op</th></tr></thead>
              <tbody>{TOESLAGEN.filter(([k]) => u.recht[k] || u.voorschot[k]).map(([k, naam]) => (
                <tr key={k} className="border-t"><th scope="row" className="font-normal text-left py-1.5">{naam}</th><td className="text-right">{euro(u.voorschot[k])}</td><td className="text-right font-semibold">{euro(u.recht[k]?.recht ? u.recht[k]!.perMaand : 0)}</td></tr>
              ))}</tbody>
            </table>
            {u.signalen.length ? <ul className="space-y-3">{u.signalen.map((s, i) => (
              <li key={i} className="border-t pt-3"><p>{s.tekst}{s.doen ? ` ${s.doen}` : ""}</p>
                {s.soort === "gemist" && alActie(s.toeslag) ? <p className="mt-1 text-[#075a45] dark:text-emerald-300">Staat al bij je acties.</p> : <Button type="button" variant="outline" size="sm" className="mt-2 cursor-pointer" onClick={() => actie(s)} aria-label={`Maak een actie: ${s.toeslag}`}>Maak een actie</Button>}
              </li>))}</ul> : null}
            <p className="text-muted-foreground">Dit is een indicatie. Dienst Toeslagen beslist.</p>
          </>
        )}
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" className="cursor-pointer" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Sluiten" : u ? "Gegevens aanpassen" : "Gegevens invullen"}</Button>
          {u ? <Button type="button" size="sm" variant="outline" className="cursor-pointer" onClick={schrijf}>Zet in het dossier</Button> : null}
        </div>
        {open ? (
          <form onSubmit={opslaan} className="space-y-3 border-t pt-4">
            {VELDEN.map((v) => {
              const id = `tb-${v.naam}`, waarde = c.toeslag?.[v.naam] ?? "";
              return (
                <div key={v.naam} className="space-y-1">
                  <Label htmlFor={id}>{v.vraag}</Label>
                  {v.soort === "jn" ? <select id={id} name={v.naam} defaultValue={waarde || "nee"} className="h-10 w-full rounded-md border bg-background px-3"><option value="ja">Ja</option><option value="nee">Nee</option></select>
                    : <Input id={id} name={v.naam} defaultValue={waarde} inputMode={v.soort === "tekst" ? "text" : "decimal"} className="h-10" />}
                </div>
              );
            })}
            <Button type="submit" className="w-full cursor-pointer" disabled={isPending}>Opslaan en controleren</Button>
          </form>
        ) : null}
      </CardContent>
    </Card>
  );
};
