// Het CRM van een echt kantoor. Zelfde schermen als de demo; alleen de voordeur en de opslag zijn anders.
import "./config";
import { StrictMode, useState } from "react";
import { createRoot } from "react-dom/client";
import { memoryStore, type AuthProvider } from "ra-core";
import { QueryClient } from "@tanstack/react-query";
import { setDefaultOptions } from "date-fns";
import { nl } from "date-fns/locale/nl";
import "@/index.css";
import "./stijl.css";
import { CRM } from "@/components/atomic-crm/root/CRM";
import { canAccess } from "@/components/atomic-crm/providers/commons/canAccess";
// @ts-expect-error gewone JavaScript van de site
import { heeftServer, supabaseAdapter } from "@calc/pro-server.js";
import { SOORTEN, zetServer } from "./bewaar";
import { Beheren, Poort, type Server } from "./Kantoor";
import { maakBron } from "./bron";
import { i18nProvider } from "./nl";
import { staat } from "./staat";
import { haalBinnen, viaServer } from "./verzoek";

setDefaultOptions({ locale: nl });
const wortel = createRoot(document.getElementById("root")!);

/** Een vergeten scherm op kantoor: na een half uur niets doen gaat alles weer op slot. */
function opSlotNaStilte(minuten = 30) {
  let laatst = Date.now();
  for (const e of ["pointerdown", "keydown", "scroll"]) addEventListener(e, () => { laatst = Date.now(); }, { passive: true, capture: true });
  setInterval(() => { if (Date.now() - laatst > minuten * 60000) location.reload(); }, 15000);
}

function start(server: Server) {
  wortel.render(<Poort server={server} binnen={async ({ opslag, omgeving, geopend }) => {
    const ik = omgeving.gebruiker, eigenaar = omgeving.rol === "eigenaar", vragen = new QueryClient();
    staat.kantoor = { id: geopend.kantoor, naam: geopend.naam, eind: geopend.eind, alleenLezen: geopend.alleen_lezen, eigenaar, wilDoor: !!geopend.wil_door };
    const naam = omgeving.leden.find((l) => l.user_id === ik.id)?.naam || ik.email;
    const inlog: AuthProvider = {
      login: async () => {}, checkAuth: async () => {}, checkError: async () => {},
      logout: async () => { await server.uitloggen(); location.replace(location.pathname); },
      // Collega's beheer je bij 'Kantoor beheren'; instellingen zijn voor de eigenaar
      canAccess: async ({ signal: _signal, ...p }) => p.resource !== "sales" && canAccess(eigenaar ? "admin" : "user", p),
      getIdentity: async () => ({ id: ik.id, fullName: naam, avatar: undefined }),
    };
    const bron = maakBron(await opslag.laad(omgeving.leden), inlog);
    zetServer(opslag); viaServer(server.rpc); haalBinnen().catch(() => {});
    const bijwerken = async () => { if (!document.hidden && navigator.onLine) try { await haalBinnen(); if (await opslag.bijwerken()) await vragen.invalidateQueries(); } catch { /* volgende keer */ } };
    setInterval(bijwerken, 20000); document.addEventListener("visibilitychange", bijwerken);
    opSlotNaStilte();
    const downloaden = async () => {
      const alles = Object.fromEntries(await Promise.all(SOORTEN.map(async (s) => [s, (await bron.getList(s, { filter: {}, pagination: { page: 1, perPage: 100000 }, sort: { field: "id", order: "ASC" } })).data])));
      const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(new Blob([JSON.stringify(alles, null, 1)], { type: "application/json" })), download: `toeslagbuddy-crm-${new Date().toISOString().slice(0, 10)}.json` });
      a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
    };
    const winkel = memoryStore();
    const Alles = () => {
      const [beheer, setBeheer] = useState(false);
      staat.beheer = () => setBeheer(true);
      return <>
        {staat.kantoor!.alleenLezen ? <p role="status" className="bg-[#fff5d9] text-[#4a3500] p-3 text-center text-sm">De gratis maand is voorbij. Je kunt nog lezen en downloaden, maar niets meer wijzigen.</p> : null}
        <CRM dataProvider={bron} authProvider={inlog} i18nProvider={i18nProvider} store={winkel} queryClient={vragen} disableTelemetry />
        {beheer ? <Beheren server={server} downloaden={downloaden} kopie={{ dagen: () => server.rpc("crm_kopie_dagen"), bekijk: (d) => opslag.vroeger(d), zet: async (w) => { await opslag.zetTerug(w); await vragen.invalidateQueries(); } }} sluit={() => setBeheer(false)} /> : null}
      </>;
    };
    wortel.render(<StrictMode><Alles /></StrictMode>);
  }} />);
}

if (heeftServer()) start(supabaseAdapter({ pagina: "/crm/kantoor/" }));
else wortel.render(<main className="p-8"><h1 className="text-2xl font-bold">Het CRM is nu niet bereikbaar</h1><p className="mt-2">Probeer het later opnieuw, of <a className="underline" href="/crm/">bekijk de demo</a>.</p></main>);
