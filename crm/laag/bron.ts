// De gegevensbron voor de schermen: het geheugen van dit tabblad, met één extra regel voor iedereen.
import type { AuthProvider, DataProvider } from "ra-core";
import { createDataProvider } from "@/components/atomic-crm/providers/fakerest";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";
import { heeftBsn } from "./controle";

export function maakBron(db: Db, authProvider: AuthProvider) {
  const bron = createDataProvider({ db, latency: 0, authProvider, silent: true });
  // Een burgerservicenummer hoort hier niet: dan slaan we niets op en leggen we uit waarom
  const zonderBsn = <T extends (r: string, p: { data: unknown }) => Promise<unknown>>(f: T) => (async (r: string, p: { data: unknown }) => {
    if (heeftBsn(p.data)) throw new Error("Hier staat een burgerservicenummer in. Haal het weg, dan kun je opslaan.");
    return f(r, p);
  }) as T;
  return { ...bron, create: zonderBsn(bron.create.bind(bron) as never), update: zonderBsn(bron.update.bind(bron) as never) } as typeof bron & DataProvider;
}
