// 'Lijst uit Excel inlezen': een kantoor heeft zijn cliënten al ergens staan. Overtypen hoeft dus niet.
// Eén keer kiezen, controleren wat we vonden, en alles staat erin, met de acties die daaruit volgen.
import { useEffect, useRef, useState } from "react";
import { useGetIdentity, useRefresh, type Identifier } from "ra-core";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { geheugen, nieuwNummer, zetVeel } from "./bewaar";
import { actieSoort, alsActie, controleer, doelen, leesLijst, samenvatting, VELDEN, zetOm, type Ingelezen, type Situatie } from "./controle";
import { linkLijst, maakLinks } from "./links";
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
  const [opties, setOpties] = useState<[string, string][]>([]), [links, setLinks] = useState<number | null>(null);
  const kies = useRef<HTMLInputElement>(null), ververs = useRefresh(), { identity } = useGetIdentity();
  const [lijst, setLijst] = useState<Ingelezen | null>(null), [bezig, setBezig] = useState(false), [fout, setFout] = useState("");
  const [klaar, setKlaar] = useState<{ nieuw: number; bij: number; clienten: Client[] } | null>(null), [acties, setActies] = useState<number | null>(null);
  useEffect(() => { if (lijst?.ruw && !opties.length) doelen().then(setOpties); }, [lijst]);
  if (resource && resource !== "contacts") return null;
  const dicht = () => { setLijst(null); setKlaar(null); setActies(null); setLinks(null); setFout(""); if (kies.current) kies.current.value = ""; };
  const doe = async (f: () => Promise<void>) => { setBezig(true); setFout(""); try { await f(); } catch (e) { setFout((e as Error).message); } setBezig(false); };
  const inlezen = () => doe(async () => {
    const nu = new Date().toISOString(), al = new Map((await alles<Client>("contacts")).map((c) => [c.title, c])), instanties = new Map((await alles<Instantie>("companies")).map((c) => [c.name.toLowerCase(), { ...c }]));
    const gewijzigd = new Set<Instantie>(), clienten: Client[] = [];
    let bij = 0;
    lijst!.rijen.forEach((r, i) => {
      const nummer = (r.clientnr || `Regel ${i + 2}`).slice(0, 60), oud = al.get(nummer), plaats = (r.gemeente || "").replace(/^gemeente\s+/i, "").trim();
      const toeslag = Object.fromEntries([...VELDEN.map((v) => v.naam as string), "aow"].filter((k) => r[k]).map((k) => [k, r[k]])) as Situatie & Record<string, string>;
      const post = r.x_post && /^\S+@\S+\.\S+$/.test(r.x_post) ? [{ email: r.x_post, type: "Other" }] : [], tel = r.x_tel ? [{ number: r.x_tel, type: "Other" }] : [];
      let g = plaats ? instanties.get(`gemeente ${plaats.toLowerCase()}`) : undefined;
      if (plaats && !g) { g = { id: nieuwNummer(), name: `Gemeente ${plaats}`, sector: "gemeente", city: plaats, country: "Nederland", created_at: nu, context_links: [], nb_contacts: 0, nb_deals: 0 } as Instantie; instanties.set(g.name.toLowerCase(), g); gewijzigd.add(g); }
      // Wat niet in de lijst staat, blijft zoals het was
      if (oud) { bij++; clienten.push({ ...oud, toeslag: { ...oud.toeslag, ...toeslag }, ...(post.length && !oud.email_jsonb?.length ? { email_jsonb: post } : {}), ...(tel.length && !oud.phone_jsonb?.length ? { phone_jsonb: tel } : {}), ...(r.x_start && !oud.dossier?.start ? { dossier: { ...oud.dossier, start: r.x_start } } : {}), last_seen: nu } as Client); return; }
      if (g) { g.nb_contacts = (g.nb_contacts || 0) + 1; gewijzigd.add(g); }
      const u = controleer(nummer, toeslag), [first_name, last_name] = naamUit(r, nummer), soort = u && samenvatting(u).soort;
      const c = { id: nieuwNummer(), first_name, last_name, gender: null, title: nummer, company_id: g?.id ?? null, company_name: g?.name, email_jsonb: post, phone_jsonb: tel, ...(r.x_start ? { dossier: { start: r.x_start } } : {}), background: "", first_seen: nu, last_seen: nu, has_newsletter: false,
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
  const zonder = (klaar?.clienten || []).filter((c) => !c.toeslag?.inkomen && !c.toeslag?.netto_maand && !c.verzoek);
  const zetLinks = () => doe(async () => { const met = await maakLinks(zonder); linkLijst(met); setLinks(met.length); ververs(); });
  const pas = (i: number, veld: string) => doe(async () => { const r = lijst!.ruw!; setLijst({ ...(await zetOm({ ...r, kolommen: r.kolommen.map((k) => (k.i === i ? { ...k, veld } : k.veld === veld && veld ? { ...k, veld: "" } : k)) })), vraag: lijst!.vraag }); });
  const n = lijst?.rijen.length || 0, zoveel = (k: number) => (k === 1 ? "1 cliënt" : `${k} cliënten`);
  return <>
    <input ref={kies} type="file" accept=".xlsx,.csv,text/csv" className="hidden" aria-label="Bestand met je cliënten" data-lijst onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setKlaar(null); setActies(null); setLijst(await leesLijst(f)); } }} />
    <Button variant="outline" className="flex items-center gap-2 cursor-pointer" onClick={() => kies.current?.click()}><FileSpreadsheet />Lijst uit Excel inlezen</Button>
    <Dialog open={!!lijst} onOpenChange={(o) => { if (!o && !bezig) dicht(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogTitle className="text-xl">{lijst?.fout ? "Dit lukt nog niet" : lijst?.vraag && !n ? "Welke kolom is wat?" : klaar ? "Je cliënten staan erin" : `${zoveel(n)} gevonden`}</DialogTitle>
        <DialogDescription className="text-base text-foreground">{lijst?.fout || (klaar ? [klaar.nieuw ? `${zoveel(klaar.nieuw)} toegevoegd.` : "", klaar.bij ? `${zoveel(klaar.bij)} bijgewerkt.` : ""].filter(Boolean).join(" ") : staat.kantoor ? "Het bestand wordt op dit apparaat gelezen en gaat versleuteld het CRM in." : "Dit is de demo: de lijst blijft in dit tabblad en is weg als je de pagina vernieuwt.")}</DialogDescription>
        {!klaar && lijst?.meldingen.length ? <ul className="list-disc pl-5 text-sm space-y-1">{lijst.meldingen.map((m) => <li key={m}>{m}</li>)}</ul> : null}
        {!klaar && lijst?.ruw ? (
          <details open={!!lijst.fout || lijst.vraag || undefined} className="rounded-xl border p-3" data-kolommen={lijst.ruw.kolommen.length}><summary className="cursor-pointer font-semibold">Zo lezen we de {lijst.ruw.kolommen.length} kolommen</summary>
            <ul className="mt-3 space-y-3">{lijst.ruw.kolommen.map((k) => (
              <li key={k.i} className="grid gap-1 sm:grid-cols-2 sm:items-center sm:gap-3">
                <label htmlFor={`kolom${k.i}`} className="min-w-0"><span className="font-semibold break-words">{k.kop}</span>{k.voorbeeld ? <span className="block truncate text-sm text-muted-foreground">bijvoorbeeld {k.voorbeeld}</span> : null}</label>
                {k.veld === "nooit" ? <span className="text-muted-foreground">Nemen we nooit over</span> : <select id={`kolom${k.i}`} value={k.veld} disabled={bezig} onChange={(e) => pas(k.i, e.target.value)} className="h-10 w-full min-w-0 rounded-md border bg-background px-3"><option value="">Niet overnemen</option>{opties.map(([v, t]) => <option key={v} value={v}>{t}</option>)}</select>}
              </li>))}</ul>
          </details>) : null}
        {klaar && acties === null && mist.length ? <p className="rounded-xl bg-[#fff5d9] text-[#4a3500] p-4" data-lijst-mist><strong>{zoveel(mist.length)} {mist.length === 1 ? "laat" : "laten"} geld liggen: samen {euro(mist.reduce((s, x) => s + x.u!.gemistPerJaar, 0))} per jaar.</strong> Zullen we voor elke toeslag een actie klaarzetten?</p> : null}
        {klaar && !mist.length && zonder.length < klaar.clienten.length ? <p className="rounded-xl bg-[#ddf5ea] text-[#075a45] p-4">We zien nergens een toeslag die ontbreekt.</p> : null}
        {acties !== null ? <p className="rounded-xl bg-[#ddf5ea] text-[#075a45] p-4" role="status">{acties ? `${acties} ${acties === 1 ? "actie staat" : "acties staan"} klaar bij Acties.` : "Alle acties stonden al klaar."}</p> : null}
        {klaar && zonder.length && links === null ? <div className="space-y-3 rounded-xl bg-[#e3f1fd] p-4 text-[#12283c]" data-lijst-zonder={zonder.length}><p><strong>Van {zoveel(zonder.length)} weten we het inkomen nog niet.</strong> Maak voor elk een link. De cliënt vult het zelf in, en het antwoord komt vanzelf in het dossier.</p><Button variant="outline" className="cursor-pointer" disabled={bezig} onClick={zetLinks}>{bezig ? "Bezig…" : zonder.length === 1 ? "Maak de link" : `Maak ${zonder.length} links`}</Button></div> : null}
        {links !== null ? <p className="rounded-xl bg-[#ddf5ea] p-4 text-[#075a45]" role="status">{links === 1 ? "De link staat" : `${links} links staan`} in het bestand dat je net kreeg. Gebruik het voor een mailing in Word of Outlook. Elke link hoort bij één cliënt en werkt 14 dagen.</p> : null}
        {fout ? <p role="alert" className="text-destructive">{fout}</p> : null}
        <div className="flex flex-wrap gap-3 justify-end">
          {lijst?.fout ? <Button className="cursor-pointer" onClick={() => { dicht(); kies.current?.click(); }}>Kies een ander bestand</Button>
            : !klaar && !n ? null : !klaar ? <Button className="cursor-pointer" disabled={bezig} onClick={inlezen}>{bezig ? "Bezig…" : `Zet ${n === 1 ? "deze cliënt" : `deze ${n} cliënten`} in het CRM`}</Button>
            : acties === null && mist.length ? <><Button variant="outline" className="cursor-pointer" disabled={bezig} onClick={dicht}>Nu niet</Button><Button className="cursor-pointer" disabled={bezig} onClick={zetActies}>{bezig ? "Bezig…" : "Zet de acties klaar"}</Button></>
            : <Button className="cursor-pointer" onClick={dicht}>Klaar</Button>}
        </div>
      </DialogContent>
    </Dialog>
  </>;
};
export { LijstKnop as DataImportButton };
