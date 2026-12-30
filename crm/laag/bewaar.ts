// Tussen Atomic CRM en het geheugen: elke wijziging gaat eerst versleuteld naar de server.
// Lukt dat niet, dan draaien we hem terug. Zo zie je nooit iets staan dat niet bewaard is.
// In de demo is er geen server; dan doet dit bestand niets.
import type { DataProvider, Identifier } from "ra-core";
import { heeftBsn } from "./controle";

type Rij = { id: Identifier } & Record<string, unknown>;
export type Wijziging = { soort: string; id: number; inhoud: Rij | null };
type Server = { schrijf: (w: Wijziging[]) => Promise<void> };

export const SOORTEN = ["contacts", "companies", "deals", "tasks", "contact_notes", "deal_notes", "tags", "configuration"];
let server: Server | null = null;
/** De gegevens in het geheugen, zonder omweg langs de server: alleen om wijzigingen van collega's in te zetten. */
export let geheugen: DataProvider;
export const zetServer = (s: Server) => { server = s; };

// Willekeurig nummer: twee collega's die tegelijk iets toevoegen, krijgen nooit hetzelfde
export const nieuwNummer = () => { const [a, b] = crypto.getRandomValues(new Uint32Array(2)); return (a & 0xfffff) * 2 ** 32 + b; };

/** Eén regel uit het geheugen, of null als hij er niet is. */
export const vindRegel = (soort: string, id: Identifier) => geheugen.getList(soort, { filter: { id }, pagination: { page: 1, perPage: 1 }, sort: { field: "id", order: "ASC" } }).then((r) => (r.data[0] as Rij) || null);

/** Veel regels tegelijk (een lijst uit Excel): eerst allemaal veilig op de server, dan pas in beeld. */
export async function zetVeel(soort: string, rijen: Rij[]) {
  if (rijen.some(heeftBsn)) throw new Error("In deze lijst staat een burgerservicenummer. Haal het weg en lees de lijst opnieuw in.");
  if (server && rijen.length) await server.schrijf(rijen.map((r) => ({ soort, id: Number(r.id), inhoud: r })));
  for (const data of rijen) {
    const nu = await vindRegel(soort, data.id);
    if (nu) await geheugen.update(soort, { id: data.id, data, previousData: nu }); else await geheugen.create(soort, { data });
  }
}

export function omhul(basis: DataProvider): DataProvider {
  geheugen = basis;
  const lees = async (soort: string, id: Identifier) => { const r = await vindRegel(soort, id); return r && (structuredClone(r) as Rij); };
  const muteer = async <T>(soort: string, ids: Identifier[], doe: () => Promise<T>): Promise<T> => {
    if (!server) return doe();
    if (soort === "sales") throw new Error("Collega’s voeg je toe bij Kantoor beheren, op het overzicht.");
    if (!SOORTEN.includes(soort)) return doe();
    const voor = await Promise.all(ids.map((id) => lees(soort, id)));
    const uit = await doe();
    const na = await Promise.all(ids.map((id) => lees(soort, id)));
    try {
      await server.schrijf(ids.map((id, i) => ({ soort, id: Number(id), inhoud: na[i] })));
    } catch (e) {
      // Terug naar hoe het was, behalve als de server intussen iets nieuwers gaf
      for (let i = 0; i < ids.length; i++) {
        const nu = await lees(soort, ids[i]), id = ids[i];
        if (JSON.stringify(nu) !== JSON.stringify(na[i])) continue;
        if (!voor[i] && nu) await basis.delete(soort, { id, previousData: nu });
        else if (voor[i] && !nu) await basis.create(soort, { data: voor[i]! });
        else if (voor[i] && nu) await basis.update(soort, { id, data: { ...Object.fromEntries(Object.keys(nu).map((k) => [k, undefined])), ...voor[i] }, previousData: nu });
      }
      throw e;
    }
    return uit;
  };
  return {
    ...basis,
    create: (soort: string, p: any) => {
      if (!server) return basis.create(soort, p);
      const id = p.data.id ?? nieuwNummer();
      return muteer(soort, [id], () => basis.create(soort, { ...p, data: { ...p.data, id } }));
    },
    update: (soort: string, p: any) => muteer(soort, [p.id], () => basis.update(soort, p)),
    updateMany: (soort: string, p: any) => muteer(soort, p.ids, () => basis.updateMany(soort, p)),
    delete: (soort: string, p: any) => muteer(soort, [p.id], () => basis.delete(soort, p)),
    deleteMany: (soort: string, p: any) => muteer(soort, p.ids, () => basis.deleteMany(soort, p)),
  } as DataProvider;
}
