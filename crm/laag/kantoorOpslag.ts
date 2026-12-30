// De gegevens van één kantoor: ophalen, ontsleutelen, versleuteld bewaren en gelijk houden met collega's.
// De server krijgt alleen onleesbare tekst (src/calc/kantoor.js, supabase/migrations/20270104_crm.sql).
// @ts-expect-error gewone JavaScript van de site
import { openRegel, sluitRegel } from "@calc/kantoor.js";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";
import { defaultConfiguration } from "./instellingen";
import { geheugen, nieuwNummer, SOORTEN, vindRegel, type Wijziging } from "./bewaar";

export type Rpc = (naam: string, args?: Record<string, unknown>) => Promise<any>;
type Lid = { user_id: string; email: string; naam: string | null; rol: string };
export type Vroeger = { soort: string; id: number; nu: number; er: boolean; inhoud: any };
type Regel = { soort: string; id: number; versie: number; iv: string | null; data: string | null };

const FOUTEN: Record<string, string> = {
  geen_toegang: "De gratis maand is voorbij. Je kunt nog lezen en downloaden, maar niets meer wijzigen.",
  net_gewijzigd: "Een collega heeft dit net gewijzigd. Je ziet nu de nieuwste versie. Doe je wijziging opnieuw.",
  limiet: "Er is het afgelopen uur heel veel gewijzigd. Probeer het over een uur opnieuw.",
  vol: "Het CRM zit vol. Gooi eerst iets weg.",
  geen_kantoor: "Je hoort niet meer bij dit kantoor.",
  tweede_stap_nodig: "Je bent uitgelogd. Vernieuw de pagina en log opnieuw in.",
};
export const uitleg = (e: any): Error => new Error(e?.netwerk ? "Geen verbinding. Er is niets opgeslagen. Probeer het zo opnieuw." : e?.sessie ? FOUTEN.tweede_stap_nodig : FOUTEN[e?.code] || "Er ging iets mis. Er is niets opgeslagen.");

export class KantoorOpslag {
  private versies = new Map<string, number>();
  private rij: Promise<unknown> = Promise.resolve();
  private sinds = "";
  constructor(private rpc: Rpc, readonly kantoor: string, private sleutel: CryptoKey) {}

  private async ophalen(p_sinds: string | null, per: (r: Regel) => Promise<void>) {
    let p_soort = "", p_na = -1, nu = "";
    for (;;) {
      const r = await this.rpc("crm_lezen", { p_sinds, p_soort, p_na });
      nu ||= r.nu;
      for (const x of r.regels as Regel[]) await per(x);
      if (!r.meer) break;
      ({ soort: p_soort, id: p_na } = r.regels.at(-1));
    }
    // Ruim terugkijken: een collega kan net bezig zijn geweest met opslaan
    this.sinds = new Date(new Date(nu).getTime() - 15000).toISOString();
  }

  async laad(leden: Lid[]): Promise<Db> {
    const db: Record<string, unknown[]> = Object.fromEntries(SOORTEN.map((s) => [s, []]));
    await this.ophalen(null, async (r) => {
      db[r.soort].push(await openRegel(this.sleutel, this.kantoor, r));
      this.versies.set(`${r.soort}/${r.id}`, r.versie);
    });
    db.sales = leden.map((l) => {
      const [voor, ...rest] = (l.naam || l.email.split("@")[0]).split(" ");
      return { id: l.user_id, user_id: l.user_id, first_name: voor, last_name: rest.join(" "), email: l.email, secondary_emails: [], administrator: l.rol === "eigenaar", disabled: false };
    });
    if (!db.configuration.length) db.configuration.push({ id: 1, config: defaultConfiguration });
    return db as unknown as Db;
  }

  /** De eerste keer: instellingen, labels en de instantie waar bijna elke aanvraag heen gaat. */
  async begin() {
    const nu = new Date().toISOString(), labels = [["Bewind", "#ddf5ea"], ["Schuldhulp", "#e3f1fd"], ["Kinderen", "#fff5d9"], ["Nieuw", "#fde8e6"]];
    await this.schrijf([
      { soort: "configuration", id: 1, inhoud: { id: 1, config: defaultConfiguration } },
      ...labels.map(([name, color]) => { const id = nieuwNummer(); return { soort: "tags", id, inhoud: { id, name, color } }; }),
      ...[nieuwNummer()].map((id) => ({ soort: "companies", id, inhoud: { id, name: "Dienst Toeslagen", sector: "overheid", city: "Utrecht", country: "Nederland", created_at: nu, context_links: [], nb_contacts: 0, nb_deals: 0 } })),
    ]);
  }

  /** Eén voor één, zodat twee wijzigingen van dezelfde regel elkaar niet inhalen. */
  schrijf(w: Wijziging[]): Promise<void> {
    const beurt = this.rij.then(() => this.verstuur(w));
    this.rij = beurt.catch(() => {});
    return beurt;
  }
  private async verstuur(w: Wijziging[]) {
    const regels: Regel[] = [];
    for (const { soort, id, inhoud } of w) {
      const oud = this.versies.get(`${soort}/${id}`) || 0;
      if (!inhoud && !oud) continue;
      regels.push(inhoud ? await sluitRegel(this.sleutel, this.kantoor, { soort, id, versie: oud + 1 }, inhoud) : { soort, id, versie: oud + 1, iv: null, data: null });
    }
    if (regels.some((r) => (r.data || "").length > 60000)) throw new Error("Dit is te groot om te bewaren. Haal de afbeelding of een deel van de tekst weg.");
    for (let i = 0; i < regels.length; i += 200) {
      const deel = regels.slice(i, i + 200);
      try {
        await this.rpc("crm_schrijven", { p_regels: deel });
      } catch (e: any) {
        if (e?.code === "net_gewijzigd") await this.bijwerken().catch(() => {});
        throw uitleg(e);
      }
      for (const r of deel) this.versies.set(`${r.soort}/${r.id}`, r.data ? r.versie : 0);
    }
  }

  /** Wat is er anders dan aan het begin van die dag? `inhoud` null: bestond toen nog niet. */
  async vroeger(p_dag: string): Promise<Vroeger[]> {
    const uit: Vroeger[] = [];
    let p_soort = "", p_na = -1;
    for (;;) {
      const r = await this.rpc("crm_vroeger", { p_dag, p_soort, p_na }), regels = r.regels as (Regel & { nu: number; er: boolean })[];
      for (const x of regels) if (x.data || x.er) uit.push({ soort: x.soort, id: x.id, nu: x.nu, er: x.er, inhoud: x.data ? await openRegel(this.sleutel, this.kantoor, x) : null });
      if (!r.meer) return uit;
      ({ soort: p_soort, id: p_na } = regels.at(-1)!);
    }
  }
  async zetTerug(w: Vroeger[]) {
    for (let i = 0; i < w.length; i += 200) {
      const p_regels = await Promise.all(w.slice(i, i + 200).map(({ soort, id, nu, inhoud }) => inhoud ? sluitRegel(this.sleutel, this.kantoor, { soort, id, versie: nu + 1 }, inhoud) : { soort, id, versie: nu + 1, iv: null, data: null }));
      try { await this.rpc("crm_terugzetten", { p_regels }); } catch (e) { throw uitleg(e); }
    }
    await this.bijwerken();
  }

  /** Wat collega's intussen wijzigden. Geeft terug of er iets nieuws was. */
  async bijwerken(): Promise<boolean> {
    let nieuw = false;
    await this.ophalen(this.sinds, async (r) => {
      const plek = `${r.soort}/${r.id}`, id = r.id;
      if (r.data ? (this.versies.get(plek) || 0) >= r.versie : !this.versies.get(plek)) return;
      const nu = await vindRegel(r.soort, id);
      if (!r.data) { if (nu) await geheugen.delete(r.soort, { id, previousData: nu }); this.versies.set(plek, 0); nieuw = true; return; }
      const data = await openRegel(this.sleutel, this.kantoor, r);
      if (nu) await geheugen.update(r.soort, { id, data, previousData: nu }); else await geheugen.create(r.soort, { data });
      this.versies.set(plek, r.versie); nieuw = true;
    });
    return nieuw;
  }
}
