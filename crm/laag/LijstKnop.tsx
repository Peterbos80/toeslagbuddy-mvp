// 'Lijst uit Excel inlezen': een kantoor heeft zijn cliënten al ergens staan. Overtypen hoeft dus niet.
// Eén keer kiezen, controleren wat we vonden, en alles staat erin, met de acties die daaruit volgen.
import { useRef, useState } from "react";
import { useGetIdentity, useRefresh, type Identifier } from "ra-core";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { geheugen, nieuwNummer, zetVeel } from "./bewaar";
import { actieSoort, alsActie, controleer, leesLijst, samenvatting, VELDEN, type Ingelezen, type Situatie } from "./controle";
import { staat } from "./staat";
import type { Client } from "./Toeslagen";

const alles = async <T,>(soort: string) => (await geheugen.getList(soort, { filter: {}, pagination: { page: 1, perPage: 100000 }, sort: { field: "id", order: "ASC" } })).data as T[];
const euro = (n: number) => `€ ${Math.round(n).toLocaleString("nl-NL")}`;
type Instantie = { id: Identifier; name: string; nb_contacts?: number; nb_deals?: number };

/** De naam zoals hij in de lijst staat. Staat er geen naam in, dan is het nummer de naam. */
export function naamUit(r: Record<string, string>, nummer: string): [string, string] {
  const heel = r.naam || r.naam_client || r.client_naam || r.clientnaam || "";
  if (r.achternaam) return [r.voornaam || "", [r.tussenvoegsel, r.achternaam].filter(Boolean).join(" ")];
  if (/,/.test(heel)) { const [a, v] = heel.split(","); return [v.trim(), a.trim()]; }
  const [v, ...a] = heel.trim().split(/\s+/);
  return a.length ? [v, a.join(" ")] : ["Cliënt", heel.trim() || nummer];
}

export const LijstKnop = ({ resource }: { resource?: string }) => {
  const kies = useRef<HTMLInputElement>(null), ververs = useRefresh(), { identity } = useGetIdentity();
  const [lijst, setLijst] = useState<Ingelezen | null>(null), [bezig, setBezig] = useState(false), [fout, setFout] = useState("");
  const [klaar, setKlaar] = useState<{ nieuw: number; bij: number; clienten: Client[] } | null>(null), [acties, setActies] = useState<number | null>(null);
  if (resource && resource !== "contacts") return null;
  const dicht = () => { setLijst(null); setKlaar(null); setActies(null); setFout(""); if (kies.current) kies.current.value = ""; };
  const doe = async (f: () => Promise<void>) => { setBezig(true); setFout(""); try { await f(); } catch (e) { setFout((e as Error).message); } setBezig(false); };
  const inlezen = () => doe(async () => {
    const nu = new Date().toISOString(), al = new Map((await alles<Client>("contacts")).map((c) => [c.title, c])), instanties = new Map((await alles<Instantie>("companies")).map((c) => [c.name.toLowerCase(), { ...c }]));
    const gewijzigd = new Set<Instantie>(), clienten: Client[] = [];
    let bij = 0;
    lijst!.rijen.forEach((r, i) => {
      const nummer = (r.clientnr || `Regel ${i + 2}`).slice(0, 60), oud = al.get(nummer), plaats = (r.gemeente || "").replace(/^gemeente\s+/i, "").trim();
      const toeslag = Object.fromEntries(VELDEN.map((v) => [v.naam, r[v.naam] ?? ""])) as Situatie & Record<string, string>;
      for (const k of ["netto_maand", "aow", "inkomen_medebewoners"]) if (r[k]) toeslag[k] = r[k];
      let g = plaats ? instanties.get(`gemeente ${plaats.toLowerCase()}`) : undefined;
      if (plaats && !g) { g = { id: nieuwNummer(), name: `Gemeente ${plaats}`, sector: "gemeente", city: plaats, country: "Nederland", created_at: nu, context_links: [], nb_contacts: 0, nb_deals: 0 } as Instantie; instanties.set(g.name.toLowerCase(), g); gewijzigd.add(g); }
      if (oud) { bij++; clienten.push({ ...oud, toeslag, last_seen: nu }); return; }
      if (g) { g.nb_contacts = (g.nb_contacts || 0) + 1; gewijzigd.add(g); }
      const u = controleer(nummer, toeslag), [first_name, last_name] = naamUit(r, nummer), soort = u && samenvatting(u).soort;
      const c = { id: nieuwNummer(), first_name, last_name, gender: null, title: nummer, company_id: g?.id ?? null, company_name: g?.name, email_jsonb: [], phone_jsonb: [], background: "", first_seen: nu, last_seen: nu, has_newsletter: false,
        status: soort === "mist" ? "hot" : soort === "klopt" ? "in-contract" : "warm", tags: [], sales_id: identity?.id, nb_tasks: 0, linkedin_url: null, toeslag } as unknown as Client;
      al.set(nummer, c); clienten.push(c);
    });
    await zetVeel("companies", [...gewijzigd] as never); await zetVeel("contacts", clienten as never);
    setKlaar({ nieuw: clienten.length - bij, bij, clienten }); ververs();
  });
  const mist = (klaar?.clienten || []).map((c) => ({ c, u: controleer(c.title, c.toeslag) })).filter((x) => (x.u?.gemistPerJaar || 0) > 0);
  const zetActies = () => doe(async () => {
    const dienst = (await alles<Instantie>("companies")).find((c) => c.name === "Dienst Toeslagen"), lopend = await alles<{ contact_ids: Identifier[]; categories?: string[]; stage: string; archived_at?: string }>("deals");
    const nieuw = mist.flatMap(({ c, u }) => u!.signalen.filter((s) => s.soort === "gemist" && !lopend.some((d) => d.contact_ids?.includes(c.id) && !["won", "lost"].includes(d.stage) && !d.archived_at && d.categories?.includes(actieSoort(s.toeslag)))).map((s) => ({ id: nieuwNummer(), ...alsActie(s, c, dienst?.id) })));
    await zetVeel("deals", nieuw as never);
    if (dienst && nieuw.length) await zetVeel("companies", [{ ...dienst, nb_deals: (dienst.nb_deals || 0) + nieuw.length }] as never);
    setActies(nieuw.length); ververs();
  });
  const n = lijst?.rijen.length || 0, zoveel = (k: number) => (k === 1 ? "1 cliënt" : `${k} cliënten`);
  return <>
    <input ref={kies} type="file" accept=".xlsx,.csv,text/csv" className="hidden" aria-label="Bestand met je cliënten" data-lijst onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setKlaar(null); setActies(null); setLijst(await leesLijst(f)); } }} />
    <Button variant="outline" className="flex items-center gap-2 cursor-pointer" onClick={() => kies.current?.click()}><FileSpreadsheet />Lijst uit Excel inlezen</Button>
    <Dialog open={!!lijst} onOpenChange={(o) => { if (!o && !bezig) dicht(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle className="text-xl">{lijst?.fout ? "Dit lukt nog niet" : klaar ? "Je cliënten staan erin" : `${zoveel(n)} gevonden`}</DialogTitle>
        <DialogDescription className="text-base text-foreground">{lijst?.fout || (klaar ? [klaar.nieuw ? `${zoveel(klaar.nieuw)} toegevoegd.` : "", klaar.bij ? `${zoveel(klaar.bij)} bijgewerkt.` : ""].filter(Boolean).join(" ") : staat.kantoor ? "Het bestand wordt op dit apparaat gelezen en gaat versleuteld het CRM in." : "Dit is de demo: de lijst blijft in dit tabblad en is weg als je de pagina vernieuwt.")}</DialogDescription>
        {!klaar && lijst?.meldingen.length ? <ul className="list-disc pl-5 text-sm space-y-1">{lijst.meldingen.map((m) => <li key={m}>{m}</li>)}</ul> : null}
        {klaar && acties === null && mist.length ? <p className="rounded-xl bg-[#fff5d9] text-[#4a3500] p-4" data-lijst-mist><strong>{zoveel(mist.length)} {mist.length === 1 ? "laat" : "laten"} geld liggen: samen {euro(mist.reduce((s, x) => s + x.u!.gemistPerJaar, 0))} per jaar.</strong> Zullen we voor elke toeslag een actie klaarzetten?</p> : null}
        {klaar && !mist.length ? <p className="rounded-xl bg-[#ddf5ea] text-[#075a45] p-4">We zien nergens een toeslag die ontbreekt.</p> : null}
        {acties !== null ? <p className="rounded-xl bg-[#ddf5ea] text-[#075a45] p-4" role="status">{acties ? `${acties} ${acties === 1 ? "actie staat" : "acties staan"} klaar bij Acties.` : "Alle acties stonden al klaar."}</p> : null}
        {fout ? <p role="alert" className="text-destructive">{fout}</p> : null}
        <div className="flex flex-wrap gap-3 justify-end">
          {lijst?.fout ? <Button className="cursor-pointer" onClick={() => { dicht(); kies.current?.click(); }}>Kies een ander bestand</Button>
            : !klaar ? <Button className="cursor-pointer" disabled={bezig} onClick={inlezen}>{bezig ? "Bezig…" : `Zet ${n === 1 ? "deze cliënt" : `deze ${n} cliënten`} in het CRM`}</Button>
            : acties === null && mist.length ? <><Button variant="outline" className="cursor-pointer" disabled={bezig} onClick={dicht}>Nu niet</Button><Button className="cursor-pointer" disabled={bezig} onClick={zetActies}>{bezig ? "Bezig…" : "Zet de acties klaar"}</Button></>
            : <Button className="cursor-pointer" onClick={dicht}>Klaar</Button>}
        </div>
      </DialogContent>
    </Dialog>
  </>;
};
export { LijstKnop as DataImportButton };
