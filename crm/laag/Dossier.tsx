// Het dossier van een cliënt: budget, schulden, termijnen, post, gemeente, verantwoording en stukken.
// De rekenregels komen van de site (src/calc/dossier.js, afschrift.js en stukken.js).
import { useMemo, useState } from "react";
import { useCreate, useDataProvider, useGetIdentity, useNotify, useRecordContext, useRefresh, useUpdate } from "ra-core";
import { useSearchParams } from "react-router";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { nuDoen, termijnen, type Client, type Dossier as D } from "./dossier";
import { Geld, Schulden } from "./DossierGeld";
import { Post } from "./DossierPost";
import { Termijnen } from "./DossierTermijnen";
import { Gemeente } from "./DossierGemeente";
import { Verantwoording } from "./DossierAfschrift";
import { Stukken } from "./DossierStukken";
import { Klachten } from "./DossierKlachten";

export type Deel = { c: Client; d: D; bewaar: (nieuw: Partial<D>, melding?: string) => void; bezig: boolean; taak: (tekst: string, datum?: string, soort?: string) => void; taken: (lijst: [string, number][], nieuw: Partial<D>) => void; ga: (tab: string, vooraf?: Record<string, string>) => void; vooraf: Record<string, string> };
const TABS = [["geld", "Geld"], ["schulden", "Schulden"], ["termijnen", "Termijnen"], ["post", "Brieven"], ["gemeente", "Gemeente"], ["verantwoording", "Verantwoording"], ["stukken", "Stukken"], ["klachten", "Klachten"]] as const;

export const Dossier = () => {
  const c = useRecordContext<Client>(), [zoek] = useSearchParams(), gevraagd = zoek.get("d") || "";
  const [tab, setTab] = useState(TABS.some(([t]) => t === gevraagd) ? gevraagd : "geld"), [vooraf, setVooraf] = useState<Record<string, string>>({});
  const [zet, { isPending }] = useUpdate(), bron = useDataProvider(), [druk, setDruk] = useState(false), [maak] = useCreate(), meld = useNotify(), ververs = useRefresh(), { identity } = useGetIdentity();
  const d = c?.dossier || {}, dringend = useMemo(() => nuDoen(termijnen(c?.dossier || {})).length, [c]);
  if (!c) return null;
  const fout = (e: unknown) => meld((e as Error).message, { type: "error" });
  const deel: Deel = {
    c, d, bezig: isPending || druk, vooraf,
    bewaar: (nieuw, melding = "Opgeslagen.") => { zet("contacts", { id: c.id, data: { dossier: { ...d, ...nieuw }, company_id: c.company_id }, previousData: c }, { onSuccess: () => meld(melding, { type: "success" }), onError: fout }); },
    taak: (text, datum, type = "brief") => { maak("tasks", { data: { contact_id: c.id, type, text, due_date: `${datum || new Date().toISOString().slice(0, 10)}T09:00:00.000Z`, sales_id: identity?.id ?? c.sales_id } }, { onSuccess: () => { meld("Toegevoegd aan je taken.", { type: "success" }); ververs(); }, onError: fout }); },
    // Eén voor één: elke taak telt mee bij de cliënt
    taken: async (lijst, nieuw) => {
      setDruk(true);
      try {
        for (const [text, dagen] of lijst) await bron.create("tasks", { data: { contact_id: c.id, type: "overig", text, due_date: new Date(Date.now() + dagen * 86400000).toISOString(), sales_id: identity?.id ?? c.sales_id } });
        await bron.update("contacts", { id: c.id, data: { dossier: { ...d, ...nieuw }, company_id: c.company_id }, previousData: c });
        meld(`${lijst.length} taken toegevoegd.`, { type: "success" }); ververs();
      } catch (e) { fout(e); } finally { setDruk(false); }
    },
    ga: (t, v = {}) => { setVooraf(v); setTab(t); },
  };
  return (
    <Card className="mb-6 py-4" data-dossier={c.title}>
      <CardContent className="px-4">
        <h2 className="text-lg font-semibold mb-3">Dossier van {[c.first_name, c.last_name].filter(Boolean).join(" ") || c.title}</h2>
        <Tabs value={tab} onValueChange={(t: string) => deel.ga(t)}>
          <TabsList className="h-auto! w-full flex-wrap justify-start gap-1">
            {TABS.map(([t, naam]) => <TabsTrigger key={t} value={t} className="h-9 flex-none px-3 cursor-pointer">{naam}{t === "termijnen" && dringend ? <span className="ml-1 rounded-full bg-[#8c1c13] px-1.5 text-xs text-white" aria-label={`${dringend} nu te doen`}>{dringend}</span> : null}</TabsTrigger>)}
          </TabsList>
          <TabsContent value="geld" className="mt-4"><Geld {...deel} /></TabsContent>
          <TabsContent value="schulden" className="mt-4"><Schulden key={JSON.stringify(vooraf)} {...deel} /></TabsContent>
          <TabsContent value="termijnen" className="mt-4"><Termijnen {...deel} /></TabsContent>
          <TabsContent value="post" className="mt-4"><Post key={JSON.stringify(vooraf)} {...deel} /></TabsContent>
          <TabsContent value="gemeente" className="mt-4"><Gemeente {...deel} /></TabsContent>
          <TabsContent value="verantwoording" className="mt-4"><Verantwoording {...deel} /></TabsContent>
          <TabsContent value="stukken" className="mt-4"><Stukken {...deel} /></TabsContent>
          <TabsContent value="klachten" className="mt-4"><Klachten {...deel} /></TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
};
