import "./config";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { memoryStore } from "ra-core";
import { setDefaultOptions } from "date-fns";
import { nl } from "date-fns/locale/nl";
import "@/index.css";
import "./stijl.css";
import { CRM } from "@/components/atomic-crm/root/CRM";
import demoGegevens from "./gegevens";
import { maakBron } from "./bron";
import { i18nProvider } from "./nl";
import { inlog } from "./inlog";
import { viaTabblad } from "./verzoek";

setDefaultOptions({ locale: nl });
viaTabblad();
const dataProvider = maakBron(demoGegevens(), inlog);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <CRM dataProvider={dataProvider} authProvider={inlog} i18nProvider={i18nProvider} store={memoryStore()} disableTelemetry />
  </StrictMode>,
);
