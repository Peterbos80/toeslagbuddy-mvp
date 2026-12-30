// De voordeur van het CRM voor een echt kantoor: code per e-mail, tweede stap, kantoor, kantoorwachtwoord.
// Pas daarna laadt het CRM. De sleutel blijft in het geheugen van dit tabblad en gaat nooit naar de server.
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
// @ts-expect-error gewone JavaScript van de site
import { nieuwKantoor, nieuwWachtwoord, openKantoor } from "@calc/kantoor.js";
// @ts-expect-error gewone JavaScript van de site
import { DELEN, TITEL, VERSIE, afdruk, alsBestand } from "@calc/overeenkomst.js";
// @ts-expect-error gewone JavaScript van de site
import { foutTekst } from "@calc/pro-server.js";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { KantoorOpslag, type Rpc, type Vroeger } from "./kantoorOpslag";
import { staat } from "./staat";
// @ts-expect-error gewone JavaScript, dezelfde prijs als op de website
import { PRIJS } from "/tb/prijzen.js";

export type Server = {
  sessie(): Promise<{ id: string; email: string } | null>; codeSturen(e: string, o: object): Promise<unknown>; codeControleren(e: string, c: string): Promise<unknown>;
  aal(): Promise<{ huidig: string; volgend: string }>; inschrijven(): Promise<{ factorId: string; qr: string | null; geheim: string }>; factorId(): Promise<string | null>;
  verifieren(f: string, c: string): Promise<void>; uitloggen(): Promise<void>; rpc: Rpc;
};
type Omgeving = { gebruiker: { id: string; email: string }; rol: string; organisatie: { id: string; naam: string } | null; leden: { user_id: string; email: string; naam: string | null; rol: string }[]; uitnodigingen: { id: string; email: string }[] };
export const EIGEN: Record<string, string> = {
  tweede_stap_nodig: "Vul eerst de code uit je app in.", al_ingericht: "Een collega heeft het kantoor net ingericht. Vernieuw de pagina.",
  al_getekend: "De overeenkomst is al getekend. Vernieuw de pagina.", overeenkomst_niet_klaar: "Tekenen kan nu even niet. Probeer het morgen opnieuw.", overeenkomst_gewijzigd: "De overeenkomst is net vernieuwd. Vernieuw de pagina en lees de nieuwe tekst.",
  uitnodiging_ongeldig: "Deze uitnodiging is verlopen. Vraag je collega om een nieuwe.",
  geen_toegang: "De gratis maand is voorbij. Mail info@toeslagbuddy.nl als je verder wilt.", geen_overeenkomst: "De overeenkomst is nog niet getekend.",
  beheerder_geen_organisatie: "Met het beheerdersaccount kun je geen kantoor openen. Gebruik een ander e-mailadres.", max_leden: "Je kunt nu nog geen collega’s toevoegen. Dat kan zodra de overeenkomst is getekend.",
};
export const zeg = (e: any): string => EIGEN[e?.code] || foutTekst(e);
/** Een kort wachtwoord is te raden; deze eis hoort bij de versleuteling, niet bij het inloggen. */
export const zwak = (w: string): string => (w.length < 14 ? "Neem minstens 14 tekens. Vier losse woorden is prima." : new Set(w.toLowerCase()).size < 6 ? "Dit is te makkelijk te raden. Neem vier losse woorden." : "");

const VELD = "h-11 text-base";
export const Veld = ({ id, label, uitleg, ...p }: { id: string; label: string; uitleg?: string } & React.ComponentProps<typeof Input>) => (
  <div className="space-y-2"><Label htmlFor={id}>{label}</Label><Input id={id} name={id} required className={VELD} aria-describedby={uitleg ? `${id}-uitleg` : undefined} {...p} />{uitleg ? <p id={`${id}-uitleg`} className="text-sm text-muted-foreground">{uitleg}</p> : null}</div>
);
const Scherm = ({ kop, breed, children }: { kop: string; breed?: boolean; children: ReactNode }) => (
  <main className="min-h-screen flex items-center justify-center p-4 bg-[#e3f1fd] dark:bg-background">
    <div className={`w-full ${breed ? "max-w-2xl" : "max-w-md"} rounded-[20px] bg-card p-6 sm:p-10 shadow-lg`} data-stap={kop}>
      <img src="/crm/logo.svg" alt="" className="size-12 mb-4" />
      <h1 className="text-2xl font-bold tracking-tight" tabIndex={-1} ref={(e) => { e?.focus(); }}>{kop}</h1>
      {children}
      <p className="mt-6 text-sm"><a className="underline" href="/hulpverleners/">Terug naar ToeslagBuddy</a></p>
    </div>
  </main>
);
/** Een formulier dat zelf laat zien dat het bezig is en in gewone woorden zegt wat er misgaat. */
export const Formulier = ({ knop, doe, children }: { knop: string; doe: (v: Record<string, string>) => Promise<string | void>; children: ReactNode }) => {
  const [bezig, setBezig] = useState(false), [fout, setFout] = useState("");
  const verstuur = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const v = Object.fromEntries([...new FormData(e.currentTarget)].map(([k, x]) => [k, String(x)]));
    setBezig(true); setFout("");
    try { const f = await doe(v); if (f) setFout(f); } catch (x) { setFout(zeg(x)); }
    setBezig(false);
  };
  return <form className="mt-6 space-y-4" onSubmit={verstuur}>{children}{fout ? <p role="alert" className="text-sm text-destructive">{fout}</p> : null}<Button type="submit" size="lg" className="w-full h-11 text-base cursor-pointer" disabled={bezig}>{bezig ? "Even geduld…" : knop}</Button></form>;
};
export const Herstelcode = ({ code, klaar }: { code: string; klaar: () => void }) => {
  const [ja, setJa] = useState(false);
  return <>
    <p className="mt-2 text-muted-foreground">Vergeet je het kantoorwachtwoord? Dan is deze code de enige weg naar binnen. Wij kunnen je niet helpen, want wij hebben het wachtwoord niet.</p>
    <p className="mt-4 rounded-xl bg-[#fff5d9] text-[#4a3500] p-4 text-lg font-mono break-words" data-herstelcode>{code}</p>
    <p className="mt-3 text-sm">Schrijf hem op of print hem, en bewaar hem in een kluis of afgesloten kast.</p>
    <label className="mt-4 flex gap-3 items-start text-sm cursor-pointer"><input type="checkbox" className="size-5 mt-0.5" checked={ja} onChange={(e) => setJa(e.target.checked)} />Ik heb de herstelcode veilig bewaard.</label>
    <Button size="lg" className="mt-4 w-full h-11 text-base cursor-pointer" disabled={!ja} onClick={klaar}>Verder</Button>
  </>;
};

type Binnen = { opslag: KantoorOpslag; omgeving: Omgeving; geopend: any };
export const Poort = ({ server, binnen }: { server: Server; binnen: (b: Binnen) => Promise<void> }) => {
  const [stap, setStap] = useState("laden"), [email, setEmail] = useState(""), [app, setApp] = useState<{ factorId: string; qr?: string | null; geheim?: string }>({ factorId: "" });
  const [omgeving, setOmgeving] = useState<Omgeving | null>(null), [geopend, setGeopend] = useState<any>(null), [herstel, setHerstel] = useState<{ code: string; sleutel: CryptoKey } | null>(null), [fout, setFout] = useState("");
  const token = new URLSearchParams(location.search).get("uitnodiging"), [vraag, setVraag] = useState<{ kantoor: string; door: string | null } | null>(null), [hash, setHash] = useState("");

  const verder = async () => {
    try {
      if (!(await server.sessie())) return setStap("mail");
      const { huidig, volgend } = await server.aal();
      if (huidig !== "aal2") {
        if (volgend === "aal2") { setApp({ factorId: (await server.factorId()) || "" }); return setStap("app"); }
        setApp(await server.inschrijven()); return setStap("koppelen");
      }
      let o: Omgeving = await server.rpc("mijn_omgeving");
      if (token && !o.organisatie) o = await server.rpc("uitnodiging_accepteren", { token });
      if (token) history.replaceState(null, "", location.pathname);
      setOmgeving(o);
      if (!o.organisatie) { const u = await server.rpc("crm_uitnodiging"); setVraag(u); return setStap(u ? "uitgenodigd" : "kantoor"); }
      const g = await server.rpc("crm_openen").catch((e: any) => { if (e.code === "geen_overeenkomst") return null; throw e; });
      if (!g) {
        // Tekent de eigenaar van ToeslagBuddy precies deze tekst? Dan kan het kantoor zelf verder
        const [k, a] = await Promise.all([server.rpc("overeenkomst_klaar"), afdruk()]);
        setHash(a); return setStap(k?.afdruk === a && o.rol === "eigenaar" ? "tekenen" : "wachten");
      }
      setGeopend(g);
      setStap(g.sloten ? "slot" : o.rol === "eigenaar" ? "inrichten" : "nogniet");
    } catch (e) { setFout(zeg(e)); setStap("fout"); }
  };
  useEffect(() => { verder(); }, []);
  const naarBinnen = async (sleutel: CryptoKey, nieuw = false) => {
    const opslag = new KantoorOpslag(server.rpc, omgeving!.organisatie!.id, sleutel);
    if (nieuw) await opslag.begin();
    setStap("openen");
    try { await binnen({ opslag, omgeving: omgeving!, geopend }); } catch (e) { setFout(zeg(e)); setStap("fout"); }
  };
  const Uitloggen = () => <Button variant="ghost" className="mt-3 w-full cursor-pointer" onClick={async () => { await server.uitloggen(); location.reload(); }}>Uitloggen</Button>;

  if (stap === "mail") return <Scherm kop="Inloggen bij je kantoor">
    <p className="mt-2 text-muted-foreground">{token ? "Je bent uitgenodigd door een collega. Vul het e-mailadres in waarop je de uitnodiging kreeg." : "Je krijgt een code per e-mail. Nieuw? Dan maken we meteen een account."}</p>
    <Formulier knop="Stuur mij een code" doe={async (v) => { await server.codeSturen(v.email.trim(), { toestaanNieuw: true }); setEmail(v.email.trim()); setStap("code"); }}><Veld key="email" id="email" label="E-mailadres" type="email" autoComplete="email" /></Formulier>
    <p className="mt-4 text-sm">Eerst rondkijken? <a className="underline" href="/crm/">Open de demo met verzonnen cliënten</a>.</p>
  </Scherm>;
  if (stap === "code") return <Scherm kop="Vul de code in">
    <p className="mt-2 text-muted-foreground">We stuurden een code van 6 cijfers naar {email}. Niets gekregen? Kijk ook bij ongewenste e-mail.</p>
    <Formulier knop="Verder" doe={async (v) => { await server.codeControleren(email, v.code.replace(/\D/g, "")); await verder(); }}><Veld key="code" id="code" label="Code uit de e-mail" inputMode="numeric" autoComplete="one-time-code" /></Formulier>
    <Button variant="ghost" className="mt-3 w-full cursor-pointer" onClick={() => setStap("mail")}>Ander e-mailadres</Button>
  </Scherm>;
  if (stap === "koppelen") return <Scherm kop="Zet de tweede stap aan">
    <p className="mt-2 text-muted-foreground">Je werkt straks met gegevens van cliënten. Daarom log je altijd in met een code uit een app op je telefoon, zoals Google Authenticator of Microsoft Authenticator.</p>
    {app.qr ? <img src={app.qr} alt="QR-code om te scannen met de app" className="mt-4 size-48 bg-white p-2 rounded-lg" /> : null}
    <p className="mt-3 text-sm">Scan de code met de app. Lukt dat niet? Vul dan deze sleutel in: <code className="break-all font-mono">{app.geheim}</code></p>
    <Formulier knop="Aanzetten" doe={async (v) => { await server.verifieren(app.factorId, v.app.replace(/\D/g, "")); await verder(); }}><Veld key="koppel" id="app" label="Code uit de app" inputMode="numeric" autoComplete="one-time-code" /></Formulier>
  </Scherm>;
  if (stap === "app") return <Scherm kop="Code uit je app">
    <Formulier knop="Verder" doe={async (v) => { await server.verifieren(app.factorId, v.app.replace(/\D/g, "")); await verder(); }}><Veld key="app" id="app" label="Code uit de app" uitleg="Open de app op je telefoon en vul de 6 cijfers in." inputMode="numeric" autoComplete="one-time-code" /></Formulier><Uitloggen />
  </Scherm>;
  if (stap === "uitgenodigd") return <Scherm kop={`Werk mee bij ${vraag!.kantoor}`}>
    <p className="mt-2 text-muted-foreground">{vraag!.door || "Een collega"} heeft je uitgenodigd.</p>
    <Formulier knop="Meedoen" doe={async () => { await server.rpc("crm_uitnodiging_aannemen"); await verder(); }}>{null}</Formulier>
    <Button variant="ghost" className="mt-3 w-full cursor-pointer" onClick={() => setStap("kantoor")}>Nee, ik wil een eigen kantoor beginnen</Button><Uitloggen />
  </Scherm>;
  if (stap === "tekenen") return <Scherm breed kop="Lees en teken de overeenkomst">
    <p className="mt-2 text-muted-foreground">Je zet straks gegevens van cliënten in het CRM. De privacywet eist dat we daar afspraken over maken. Na het tekenen gaat je CRM meteen open en begint je gratis maand.</p>
    <div className="mt-4 max-h-80 overflow-y-auto rounded-xl border p-4 text-sm leading-relaxed" tabIndex={0} role="region" aria-label={TITEL} data-overeenkomst>
      <p className="font-semibold">{TITEL}, versie {VERSIE}</p>
      {(DELEN as [string, string[]][]).map(([k, a]) => <section key={k}><h2 className="mt-4 font-semibold">{k}</h2>{a.map((t, i) => <p key={i} className="mt-2">{t}</p>)}</section>)}
    </div>
    <p className="mt-3 text-sm">Liever eerst rustig lezen of doorsturen? <a className="underline" href="/hulpverleners/overeenkomst/" target="_blank" rel="noopener">Open de overeenkomst op een eigen pagina</a>.</p>
    <Formulier knop="Ik teken namens mijn kantoor" doe={async (v) => { if (!v.akkoord) return "Zet eerst een vinkje bij de verklaring."; await server.rpc("overeenkomst_aangaan", { p_afdruk: hash, p_kantoor: v.kantoornaam, p_naam: v.naam, p_functie: v.functie }); await verder(); }}>
      <Veld id="kantoornaam" label="Officiële naam van je kantoor" autoComplete="organization" defaultValue={omgeving?.organisatie?.naam} minLength={2} maxLength={200} />
      <Veld id="naam" label="Je voor- en achternaam" autoComplete="name" minLength={3} maxLength={120} />
      <Veld id="functie" label="Je functie" uitleg="Bijvoorbeeld eigenaar of directeur" autoComplete="organization-title" minLength={2} maxLength={120} />
      <label className="flex gap-3 items-start text-sm cursor-pointer"><input type="checkbox" name="akkoord" value="ja" className="size-5 mt-0.5 shrink-0" />Ik heb de overeenkomst gelezen en mag hem namens mijn kantoor tekenen.</label>
    </Formulier><Uitloggen />
  </Scherm>;
  if (stap === "kantoor") return <Scherm kop="Hoe heet je kantoor?">
    <p className="mt-2 text-muted-foreground">Hoort je kantoor al bij ToeslagBuddy? Vraag dan een collega om je uit te nodigen.</p>
    <Formulier knop="Kantoor aanmaken" doe={async (v) => { await server.rpc("organisatie_aanmaken", { naam: v.kantoor }); await verder(); }}><Veld key="kantoor" id="kantoor" label="Naam van je kantoor" autoComplete="organization" maxLength={200} /></Formulier><Uitloggen />
  </Scherm>;
  if (stap === "wachten") return <Scherm kop="Nog één stap: de overeenkomst">
    <p className="mt-2">Je kantoor <strong>{omgeving?.organisatie?.naam}</strong> is aangemaakt.</p>
    <p className="mt-3">Voor je gegevens van cliënten invoert, is er een overeenkomst nodig. Dat eist de privacywet. {omgeving?.rol === "eigenaar" ? <>Tekenen kan nu nog even niet. Zodra het kan, krijgt <strong>{omgeving?.leden.find((l) => l.rol === "eigenaar")?.email}</strong> een mail.</> : "De eigenaar van het account tekent hem."}</p>
    <p className="mt-3">Daarna gaat je CRM open en begint je gratis maand. <a className="underline" href="/hulpverleners/overeenkomst/">Lees de overeenkomst alvast</a>.</p>
    <Button size="lg" className="mt-6 w-full h-11 text-base cursor-pointer" onClick={verder}>Kijk of het al kan</Button>
    <p className="mt-4 text-sm">Rondkijken kan nu al: <a className="underline" href="/crm/">open de demo</a>.</p><Uitloggen />
  </Scherm>;
  if (stap === "nogniet") return <Scherm kop="Je kantoor is nog niet ingericht"><p className="mt-2">De eigenaar van het account kiest eerst het kantoorwachtwoord. Vraag daarna aan je collega wat het is.</p><Button size="lg" className="mt-6 w-full h-11 text-base cursor-pointer" onClick={verder}>Probeer opnieuw</Button><Uitloggen /></Scherm>;
  if (stap === "inrichten") return herstel ? <Scherm kop="Bewaar je herstelcode"><Herstelcode code={herstel.code} klaar={() => naarBinnen(herstel.sleutel, true)} /></Scherm> : <Scherm kop="Kies een kantoorwachtwoord">
    <p className="mt-2 text-muted-foreground">Hiermee gaan alle gegevens op slot. Iedereen van je kantoor gebruikt hetzelfde wachtwoord. ToeslagBuddy kent het niet en kan je gegevens dus niet lezen.</p>
    <Formulier knop="Op slot zetten" doe={async (v) => {
      const z = zwak(v.nieuw); if (z) return z;
      if (v.nieuw !== v.nogmaals) return "De twee wachtwoorden zijn niet gelijk.";
      const n = await nieuwKantoor(omgeving!.organisatie!.id, v.nieuw);
      await server.rpc("crm_sloten_zetten", { p_sloten: n.sloten, p_nieuw: true });
      setHerstel({ code: n.herstelcode, sleutel: n.sleutel });
    }}><Veld key="nieuw" id="nieuw" label="Kantoorwachtwoord" type="password" autoComplete="new-password" uitleg="Minstens 14 tekens. Vier losse woorden is prima." /><Veld key="nogmaals" id="nogmaals" label="Nog een keer" type="password" autoComplete="new-password" /></Formulier>
  </Scherm>;
  if (stap === "slot") return <Scherm kop={`Open ${geopend?.naam || "je kantoor"}`}>
    <Formulier knop="Openen" doe={async (v) => { const s = await openKantoor(omgeving!.organisatie!.id, geopend.sloten, v.slot); if (!s) return "Dit wachtwoord klopt niet."; await naarBinnen(s); }}><Veld key="slot" id="slot" label="Kantoorwachtwoord" type="password" autoComplete="current-password" uitleg="Vergeten? Vul hier de herstelcode in." /></Formulier><Uitloggen />
  </Scherm>;
  if (stap === "fout") return <Scherm kop="Dit lukt nu niet"><p role="alert" className="mt-2">{fout}</p><Button size="lg" className="mt-6 w-full h-11 text-base cursor-pointer" onClick={() => location.reload()}>Probeer opnieuw</Button><Uitloggen /></Scherm>;
  return <Scherm kop={stap === "openen" ? "Je cliënten worden geopend" : "Even geduld"}><p className="mt-2 text-muted-foreground" role="status">Dit duurt meestal een paar tellen.</p></Scherm>;
};

const Blok = ({ kop, children }: { kop: string; children: ReactNode }) => <section className="border-t pt-5 mt-6"><h2 className="text-lg font-semibold">{kop}</h2>{children}</section>;
const ACTIES: Record<string, string> = {
  crm_geopend: "opende het CRM", crm_gewijzigd: "wijzigde gegevens", crm_gewist: "wiste alles", crm_teruggezet: "zette een eerdere dag terug", crm_ingericht: "richtte het kantoor in", crm_wachtwoord_gewijzigd: "koos een nieuw kantoorwachtwoord", organisatie_aangemaakt: "maakte het kantoor aan",
  uitnodiging_gemaakt: "nodigde een collega uit", uitnodiging_geaccepteerd: "kwam bij het kantoor", lid_verwijderd: "haalde een collega weg", lid_vertrokken: "vertrok", overeenkomst_getekend: "legde de getekende overeenkomst vast", eigendom_overgedragen: "maakte een collega eigenaar",
};
/** Kantoor beheren: collega's, wachtwoord, logboek, downloaden en wissen. */
type Kopie = { dagen: () => Promise<string[]>; bekijk: (dag: string) => Promise<Vroeger[]>; zet: (w: Vroeger[]) => Promise<void> };
const SOORT: [string, string, string][] = [["contacts", "cliënt", "cliënten"], ["deals", "actie", "acties"], ["tasks", "taak", "taken"], ["contact_notes", "notitie", "notities"], ["deal_notes", "notitie bij een actie", "notities bij acties"], ["companies", "instantie", "instanties"], ["tags", "label", "labels"], ["configuration", "instelling", "instellingen"]];
const tel = (w: Vroeger[]) => SOORT.map(([s, een, meer]) => { const n = w.filter((x) => x.soort === s).length; return n ? `${n} ${n === 1 ? een : meer}` : ""; }).filter(Boolean).join(", ");
const dagNaam = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long" });
/** Een eerdere dag terugzetten. Eerst laten zien wat er verandert, dan pas doen. */
const EerdereDag = ({ kopie }: { kopie: Kopie }) => {
  const [dagen, setDagen] = useState<string[] | null>(null), [plan, setPlan] = useState<{ dag: string; w: Vroeger[] } | null>(null), [klaar, setKlaar] = useState("");
  useEffect(() => { kopie.dagen().then(setDagen, () => setDagen([])); }, [klaar]);
  const terug = plan?.w.filter((x) => x.inhoud && !x.er) || [], anders = plan?.w.filter((x) => x.inhoud && x.er) || [], weg = plan?.w.filter((x) => !x.inhoud) || [];
  return <Blok kop="Een eerdere dag terugzetten">
    <p className="mt-2 text-sm text-muted-foreground">Iets per ongeluk weggegooid of een verkeerde lijst ingelezen? We bewaren 14 dagen hoe alles aan het begin van de dag was. Ook die kopie is versleuteld.</p>
    {klaar ? <p role="status" className="mt-3 rounded-xl bg-[#ddf5ea] text-[#075a45] p-4" data-teruggezet>{klaar}</p> : null}
    {dagen && !dagen.length ? <p className="mt-3 text-sm">Er is nog geen eerdere dag bewaard.</p> : null}
    {dagen?.length && !plan ? <Formulier knop="Bekijk wat er verandert" doe={async (v) => { setKlaar(""); const w = await kopie.bekijk(v.dag); if (!w.length) return "Er is sindsdien niets veranderd."; setPlan({ dag: v.dag, w }); }}>
      <div><label htmlFor="dag" className="block font-medium mb-1">Terug naar het begin van</label><select id="dag" name="dag" className="w-full h-11 rounded-md border border-input bg-background px-3">{dagen.map((d) => <option key={d} value={d}>{dagNaam(d)}</option>)}</select></div>
    </Formulier> : null}
    {plan ? <div className="mt-4 rounded-xl border p-4" data-terugplan>
      <p className="font-medium">Terug naar het begin van {dagNaam(plan.dag)}</p>
      <ul className="mt-2 list-disc pl-5 text-sm space-y-1">{terug.length ? <li>Komt terug: {tel(terug)}</li> : null}{anders.length ? <li>Krijgt de oude gegevens: {tel(anders)}</li> : null}{weg.length ? <li><strong>Verdwijnt, want kwam er later bij: {tel(weg)}</strong></li> : null}</ul>
      <p className="mt-2 text-sm text-muted-foreground">Wil je iets van later houden? Download dan eerst alles.</p>
      <Formulier knop="Zet terug" doe={async () => { await kopie.zet(plan.w); setKlaar(`Alles staat weer zoals aan het begin van ${dagNaam(plan.dag)}.`); setPlan(null); }}>{null}</Formulier>
      <Button variant="ghost" className="mt-2 cursor-pointer" onClick={() => setPlan(null)}>Toch niet</Button>
    </div> : null}
  </Blok>;
};
export const Beheren = ({ server, downloaden, kopie, sluit }: { server: Server; downloaden: () => Promise<void>; kopie: Kopie; sluit: () => void }) => {
  const [o, setO] = useState<Omgeving | null>(null), [link, setLink] = useState(""), [log, setLog] = useState<any[] | null>(null), [code, setCode] = useState(""), [fout, setFout] = useState(""), [door, setDoor] = useState(false), [ov, setOv] = useState<any>(null), [wie, setWie] = useState("");
  const probeer = async (f: () => Promise<unknown>) => { setFout(""); try { await f(); } catch (e) { setFout(zeg(e)); } };
  useEffect(() => { probeer(async () => setO(await server.rpc("mijn_omgeving"))); probeer(async () => setOv(await server.rpc("mijn_overeenkomst"))); }, []);
  const k = staat.kantoor!, baas = k.eigenaar;
  return <div className="fixed inset-0 z-50 overflow-y-auto bg-background" data-beheren>
    <main className="mx-auto max-w-2xl p-4 sm:p-8">
      <Button variant="outline" className="cursor-pointer" onClick={sluit}>Terug naar je cliënten</Button>
      <h1 className="mt-6 text-2xl font-bold tracking-tight" tabIndex={-1} ref={(e) => { if (e && !document.activeElement?.closest("[data-beheren]")) e.focus(); }}>{k.naam}</h1>
      <p className="mt-1 text-muted-foreground">{k.alleenLezen ? "De gratis maand is voorbij. Je kunt nog lezen en downloaden." : k.eind ? `Gratis tot en met ${new Date(k.eind).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}. Daarna stopt het vanzelf.` : ""}</p>
      {fout ? <p role="alert" className="mt-4 text-destructive">{fout}</p> : null}
      {baas && k.eind ? <Blok kop="Doorgaan na de gratis maand">{door || k.wilDoor ? <p className="mt-2 rounded-xl bg-[#ddf5ea] text-[#075a45] p-4" role="status" data-door>Fijn, je gaat door. Je werkt gratis verder tot je de eerste factuur krijgt. Je hoeft nu niets te doen.</p> : <>
        <p className="mt-2 text-sm text-muted-foreground">Doe je niets, dan stopt het vanzelf. Klik je op doorgaan, dan mailen we je. Je betaalt pas na een factuur.</p>
        <Formulier knop="Ik wil doorgaan" doe={async (v) => { if (!v.plan) return "Kies eerst wat bij je past."; await server.rpc("crm_doorgaan", { p_plan: v.plan }); setDoor(true); k.wilDoor = true; }}>
          <fieldset className="space-y-2"><legend className="sr-only">Wat past bij je?</legend>{[["klein", `Tot ${PRIJS.tot} cliënten: € ${PRIJS.klein} per maand`], ["kantoor", `Je hele kantoor: € ${PRIJS.kantoor} per maand`]].map(([w, t]) => <label key={w} className="flex gap-3 items-center cursor-pointer"><input type="radio" name="plan" value={w} className="size-5" />{t}</label>)}</fieldset>
        </Formulier></>}</Blok> : null}
      <Blok kop="Collega’s">
        <ul className="mt-2">{o?.leden.map((l) => <li key={l.user_id} className="flex items-center justify-between gap-3 border-b py-2"><span className="break-all">{l.email}{l.rol === "eigenaar" ? " (eigenaar)" : ""}</span>{baas && l.rol !== "eigenaar" ? <Button variant="ghost" size="sm" className="cursor-pointer" onClick={() => { if (confirm(`${l.email} weghalen? Kies daarna ook een nieuw kantoorwachtwoord.`)) probeer(async () => setO(await server.rpc("lid_verwijderen", { lid: l.user_id }))); }}>Weghalen</Button> : null}</li>)}</ul>
        {baas ? <><Formulier knop="Nodig uit" doe={async (v) => { const t = await server.rpc("crm_uitnodigen", { p_email: v.collega.trim() }); setWie(v.collega.trim()); setLink(`${location.origin}${location.pathname}?uitnodiging=${t}`); }}><Veld id="collega" label="E-mailadres van je collega" type="email" autoComplete="off" /></Formulier>
          {link ? <div className="mt-4 rounded-xl bg-[#ddf5ea] text-[#075a45] p-4 text-sm"><p role="status">{wie} krijgt zo een mail van ons. Geef het kantoorwachtwoord zelf door, liefst mondeling.</p><p className="mt-2">Komt de mail niet aan? Stuur dan deze link. Hij werkt één keer, 7 dagen lang.</p><p className="mt-2 break-all font-mono" data-uitnodiging>{link}</p></div> : null}</> : null}
      </Blok>
      {baas ? <Blok kop="Nieuw kantoorwachtwoord">{code ? <Herstelcode code={code} klaar={() => setCode("")} /> : <><p className="mt-2 text-sm text-muted-foreground">Doe dit als een collega vertrekt. Het oude wachtwoord en de oude herstelcode werken daarna niet meer.</p>
        <Formulier knop="Wachtwoord wijzigen" doe={async (v) => {
          const z = zwak(v.nieuw2); if (z) return z;
          const { sloten } = await server.rpc("crm_openen"), n = await nieuwWachtwoord(k.id, sloten, v.oud, v.nieuw2);
          if (!n) return "Het huidige wachtwoord klopt niet.";
          await server.rpc("crm_sloten_zetten", { p_sloten: n.sloten, p_nieuw: false }); setCode(n.herstelcode);
        }}><Veld id="oud" label="Huidig kantoorwachtwoord of herstelcode" type="password" autoComplete="current-password" /><Veld id="nieuw2" label="Nieuw kantoorwachtwoord" type="password" autoComplete="new-password" uitleg="Minstens 14 tekens. Vier losse woorden is prima." /></Formulier></>}</Blok> : null}
      {ov ? <Blok kop="Je overeenkomst"><p className="mt-2 text-sm text-muted-foreground">Getekend door {ov.naam}, {ov.functie}, op {new Date(ov.getekend).toLocaleDateString("nl-NL", { day: "numeric", month: "long", year: "numeric" })}. Versie {ov.versie}.</p><Button variant="outline" className="mt-3 cursor-pointer" onClick={() => {
        const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([alsBestand(ov)], { type: "text/html" })), download: "verwerkersovereenkomst-toeslagbuddy.html" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }}>Download de overeenkomst</Button></Blok> : null}
      <Blok kop="Alles downloaden"><p className="mt-2 text-sm text-muted-foreground">Een bestand met alle cliënten, acties, taken en notities. Het is niet versleuteld: bewaar het veilig. Doe dit elke maand. Dan heb je altijd een eigen kopie, ook als er bij ons iets misgaat.</p><Button variant="outline" className="mt-3 cursor-pointer" onClick={() => probeer(downloaden)}>Download alles</Button></Blok>
      {baas && !k.alleenLezen ? <EerdereDag kopie={kopie} /> : null}
      {baas ? <Blok kop="Logboek"><p className="mt-2 text-sm text-muted-foreground">Wie opende of wijzigde wat? Bij je cliënten zelf kijken we niet mee.</p>{log ? <ul className="mt-2 text-sm">{log.map((x, i) => <li key={i} className="border-b py-2">{new Date(x.wanneer).toLocaleString("nl-NL", { dateStyle: "medium", timeStyle: "short" })}: {x.wie || "iemand"} {ACTIES[x.actie] || x.actie.replace(/_/g, " ")}</li>)}</ul> : <Button variant="outline" className="mt-3 cursor-pointer" onClick={() => probeer(async () => setLog(await server.rpc("crm_logboek")))}>Bekijk het logboek</Button>}</Blok> : null}
      {baas ? <Blok kop="Alles wissen"><p className="mt-2 text-sm text-muted-foreground">Hiermee verdwijnen alle gegevens van je kantoor meteen van de server. Dit kun je niet terugdraaien.</p>
        <Formulier knop="Alles wissen" doe={async (v) => { if (v.wis.trim().toUpperCase() !== "WISSEN") return "Typ het woord WISSEN om door te gaan."; await server.rpc("crm_wissen"); location.reload(); }}><Veld id="wis" label="Typ WISSEN" autoComplete="off" /></Formulier></Blok> : null}
      <Button variant="ghost" className="mt-8 cursor-pointer" onClick={async () => { await server.uitloggen(); location.reload(); }}>Uitloggen</Button>
    </main>
  </div>;
};
