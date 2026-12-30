import "./config";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { memoryStore, type DataProvider } from "ra-core";
import { setDefaultOptions } from "date-fns";
import { nl } from "date-fns/locale/nl";
import "@/index.css";
import "./stijl.css";
import { CRM } from "@/components/atomic-crm/root/CRM";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest";
import demoGegevens from "./gegevens";
import { heeftBsn } from "./controle";
import { i18nProvider } from "./nl";
import { inlog } from "./inlog";

setDefaultOptions({ locale: nl });
const bron = createDataProvider({ db: demoGegevens(), latency: 0, authProvider: inlog, silent: true });
// Een burgerservicenummer hoort hier niet: dan slaan we niets op en leggen we uit waarom
const zonderBsn = <T extends (r: string, p: { data: unknown }) => Promise<unknown>>(f: T) => (async (r: string, p: { data: unknown }) => {
  if (heeftBsn(p.data)) throw new Error("Hier staat een burgerservicenummer in. Haal het weg, dan kun je opslaan.");
  return f(r, p);
}) as T;
const dataProvider = { ...bron, create: zonderBsn(bron.create.bind(bron) as never), update: zonderBsn(bron.update.bind(bron) as never) } as typeof bron & DataProvider;

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CRM dataProvider={dataProvider} authProvider={inlog} i18nProvider={i18nProvider} store={memoryStore()} disableTelemetry />
  </StrictMode>,
);
