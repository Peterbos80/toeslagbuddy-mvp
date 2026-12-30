// Wat regelt de gemeente van deze cliënt? Uit de officiële verordeningen, dezelfde lijst als op de site.
import { useEffect, useState } from "react";
import { useCreate, useGetList, useGetOne, useNotify, useRefresh } from "ra-core";
import { Button } from "@/components/ui/button";
import type { Deel } from "./Dossier";
import { Melding, Veld, Zacht } from "./onderdelen";

type Thema = { id: string; naam: string; uitleg: string; voor?: string; altijd: boolean; regels: { titel: string; url: string; sinds?: string }[] };
let lijst: Promise<{ data: unknown; L: { voorGemeente: (d: unknown, g: string) => Thema[] | null; vindGemeente: (n: string[], v: string) => string | null } }> | null = null;
// @ts-expect-error gewone JavaScript van de site
const haal = () => (lijst ??= Promise.all([fetch("/js/lokaal.json").then((r) => r.json()), import("@calc/lokaal.js")]).then(([data, L]) => ({ data, L })).catch((e) => { lijst = null; throw e; }));

export function Gemeente({ c }: Deel) {
  const { data: org } = useGetOne("companies", { id: c.company_id! }, { enabled: c.company_id != null });
  const begin = c.toeslag?.gemeente || (org?.sector === "gemeente" ? org.city : "") || "", [zoek, setZoek] = useState<string | null>(null), [uit, setUit] = useState<{ naam: string | null; themas: Thema[] } | null>(null), [fout, setFout] = useState(false);
  const [maak] = useCreate(), meld = useNotify(), ververs = useRefresh();
  const { data: acties } = useGetList("deals", { filter: { "contact_ids@cs": `{${c.id}}` }, pagination: { page: 1, perPage: 50 } });
  const naam = zoek ?? begin;
  useEffect(() => {
    let af = false;
    haal().then(({ data, L }) => { const g = L.vindGemeente(Object.keys((data as { gemeenten: object }).gemeenten), naam); if (!af) setUit({ naam: g, themas: (g && L.voorGemeente(data, g)) || [] }); }, () => !af && setFout(true));
    return () => { af = true; };
  }, [naam]);
  const actie = (t: Thema) => maak("deals", { data: { name: `${t.naam} aanvragen`, company_id: c.company_id, contact_ids: [c.id], categories: ["gemeente"], stage: "opportunity", description: t.uitleg, amount: 0, sales_id: c.sales_id, index: 0, expected_closing_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10), created_at: new Date().toISOString(), updated_at: new Date().toISOString() } },
    { onSuccess: () => { meld("Toegevoegd bij Acties.", { type: "success" }); ververs(); }, onError: (e) => meld((e as Error).message, { type: "error" }) });
  const loopt = (t: Thema) => (acties || []).some((a) => a.name === `${t.naam} aanvragen` && !a.archived_at);
  const themas = (uit?.themas || []).filter((t) => t.regels.length || t.altijd);
  return (
    <div className="space-y-4" data-gemeente={uit?.naam || ""}>
      <Veld naam="gemeente" label="Naam van de gemeente" waarde={naam} opVerander={setZoek} />
      {fout ? <Melding>De lijst laadt niet. Controleer je internet en open dit dossier opnieuw.</Melding> : !uit ? <Zacht>De lijst wordt geladen.</Zacht> : !uit.naam ? <Zacht>Typ de naam van de gemeente. Dan zie je welke regelingen er zijn.</Zacht> : (
        <>
          <ul>{themas.map((t) => (
            <li key={t.id} className="border-t py-3 sm:flex sm:items-start sm:gap-3">
              <div className="flex-1 min-w-0"><p className="font-semibold">{t.naam}</p><p>{t.uitleg}</p>{t.voor ? <p className="text-muted-foreground">{t.voor}</p> : null}
                {t.regels.slice(0, 2).map((r) => <p key={r.url}><a className="underline" href={r.url} target="_blank" rel="noopener noreferrer">{r.titel}</a></p>)}</div>
              {loopt(t) ? <p className="mt-2 text-[#075a45] dark:text-emerald-300 sm:mt-0">Staat bij je acties.</p> : <Button type="button" size="sm" variant="outline" className="mt-2 cursor-pointer sm:mt-0" aria-label={`Maak een actie: ${t.naam}`} onClick={() => actie(t)}>Maak een actie</Button>}
            </li>))}</ul>
          <Zacht>Uit de officiële verordeningen op overheid.nl. De gemeente beslist en kent de actuele bedragen.</Zacht>
        </>
      )}
    </div>
  );
}
