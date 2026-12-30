// De cliënten van de demo. Allemaal verzonnen; de bedragen komen uit de rekenmotor.
import { controleer, notitie, samenvatting, type Situatie } from "./controle";
import { defaultConfiguration } from "./instellingen";
import type { Db } from "@/components/atomic-crm/providers/fakerest/dataGenerator/types";

const dag = (n: number) => new Date(Date.now() + n * 86400000).toISOString();
const S = (leeftijd: number, inkomen: number, meer: Situatie = {}): Situatie => ({
  leeftijd: String(leeftijd), inkomen: String(inkomen), partner: "nee", vermogen: "1500", huurt: "ja", kale_huur: "650", personen: "1", volwassenen: "1", kinderen: "",
  voorschot_zorgtoeslag: "0", voorschot_huurtoeslag: "0", voorschot_kgb: "0", langdurig_laag_inkomen: "nee", ...meer,
});
// voornaam, achternaam, aanhef, gemeente, situatie, achtergrond
const GEMEENTEN = ["Utrecht", "Enschede", "Rotterdam", "Zwolle", "Tilburg"];
/** Wat iemand nu krijgt, nemen we over uit de berekening; 'anders' is wat er niet klopt. */
const goed = (s: Situatie, anders: Situatie = {}): Situatie => {
  const r = controleer("demo", s)!.recht, m = (x: { recht: boolean; perMaand: number } | null) => String(x?.recht ? x.perMaand : 0);
  return { ...s, voorschot_zorgtoeslag: m(r.zorgtoeslag), voorschot_huurtoeslag: m(r.huurtoeslag), voorschot_kgb: m(r.kindgebondenBudget), ...anders };
};
const MENSEN: [string, string, string, number, Situatie, string][] = [
  ["Samira", "Voorbeeld", "female", 0, S(42, 18500, { kale_huur: "690", voorschot_zorgtoeslag: "140", langdurig_laag_inkomen: "ja" }), "Bewind sinds dit jaar. Werkt in deeltijd."],
  ["Henk", "Testman", "male", 1, S(61, 19200, { langdurig_laag_inkomen: "ja" }), "Woont alleen. Krijgt een uitkering."],
  ["Maria", "Demo", "female", 2, goed(S(71, 17800, { kale_huur: "610" })), "AOW met een klein pensioen."],
  ["Daan", "Fictief", "male", 3, goed(S(24, 21500, { kale_huur: "540" })), "Eerste eigen woning."],
  ["Fatima", "Proefstra", "female", 0, goed(S(35, 26500, { personen: "3", kinderen: "6, 9", kale_huur: "720" }), { voorschot_kgb: "0" }), "Alleenstaande ouder met twee kinderen."],
  ["Kees", "Nepveld", "male", 4, S(55, 41000, { huurt: "nee", kale_huur: "", voorschot_zorgtoeslag: "90" }), "Verdient sinds de zomer meer."],
  ["Sanne", "Schijnhuis", "female", 1, goed(S(29, 23800, { kale_huur: "580" })), "Schuldhulp gestart in oktober."],
  ["Ruud", "Verzinsma", "male", 2, S(48, 16900, { kale_huur: "", huurt: "nee", langdurig_laag_inkomen: "ja" }), "Woont in bij familie."],
  ["Aylin", "Bedacht", "female", 3, goed(S(39, 31500, { partner: "ja", personen: "4", volwassenen: "2", kinderen: "3, 7", kale_huur: "760" })), "Samen met partner onder bewind."],
  ["Wim", "Voorbeeldsen", "male", 0, goed(S(67, 22100, { kale_huur: "655" }), { voorschot_huurtoeslag: "0" }), "Net met pensioen."],
  ["Lotte", "Denkbeeld", "female", 4, S(22, 15800, { kale_huur: "495" }), "Studeert niet meer sinds de zomer."],
  ["Bram", "Neppers", "male", 1, goed(S(44, 27400, { vermogen: "62000", kale_huur: "700" })), "Kreeg een erfenis."],
  ["Noor", "Testhof", "female", 2, goed(S(58, 18300, { kale_huur: "630" }), { langdurig_laag_inkomen: "ja" }), "Uitkering, al jaren."],
  ["Peter", "Proefman", "male", 3, goed(S(50, 24600, { kale_huur: "675" })), "Tijdelijk contract tot maart."],
];
const COLLEGAS = [["Test", "Gebruiker", "test@example.com", true], ["Iris", "Collega", "iris@example.com", false], ["Tom", "Collega", "tom@example.com", false]] as const;
const DOSSIER = (i: number) => `D-${101 + i}`;

export default function demoGegevens(): Db {
  const leeg = { linkedin_url: "", website: "", phone_number: "", address: "", zipcode: "", state_abbr: "", revenue: "", tax_identifier: "", country: "Nederland", context_links: [] as string[], nb_contacts: 0, nb_deals: 0, size: 50 as const, sales_id: 0 };
  const instanties: [string, string, string][] = [...GEMEENTEN.map((g): [string, string, string] => [`Gemeente ${g}`, "gemeente", g]), ["Dienst Toeslagen", "overheid", "Utrecht"], ["Woonstichting Voorbeeld", "verhuurder", "Enschede"]];
  const companies = instanties.map(([name, sector, city], id) => ({ ...leeg, id, name, sector, city, created_at: dag(-200 + id), description: sector === "gemeente" ? "Hier vraag je bijzondere bijstand en de inkomenstoeslag aan." : "", logo: undefined }));
  const tags = [{ id: 0, name: "Bewind", color: "#ddf5ea" }, { id: 1, name: "Schuldhulp", color: "#e3f1fd" }, { id: 2, name: "Kinderen", color: "#fff5d9" }, { id: 3, name: "Nieuw", color: "#fde8e6" }];
  const contacts: Record<string, unknown>[] = [], contact_notes: Record<string, unknown>[] = [], deals: Record<string, unknown>[] = [], tasks: Record<string, unknown>[] = [];
  const index: Record<string, number> = {};
  MENSEN.forEach(([first_name, last_name, gender, g, ruw, background], id) => {
    const title = DOSSIER(id), toeslag = { ...ruw, gemeente: GEMEENTEN[g] }, u = controleer(title, toeslag)!, o = samenvatting(u), sales_id = id % 3;
    const status = o.soort === "mist" ? "hot" : o.soort === "klopt" ? "in-contract" : "warm";
    contacts.push({ id, first_name, last_name, gender, title, company_id: g, company_name: companies[g].name, email_jsonb: [{ email: `${first_name.toLowerCase()}@example.com`, type: "Home" }], phone_jsonb: [], background, avatar: undefined,
      first_seen: dag(-150 + id * 7), last_seen: dag(-(id % 9)), has_newsletter: false, status, tags: [id % 2, ...(toeslag.kinderen ? [2] : []), ...(id > 11 ? [3] : [])], sales_id, nb_tasks: 0, linkedin_url: null, toeslag });
    companies[g].nb_contacts++;
    contact_notes.push({ id, contact_id: id, date: dag(-(id % 9) - 0.2), sales_id, status, attachments: [], text: id % 4 ? `${o.kop}. ${o.tekst}` : notitie(title, toeslag, u) });
    u.signalen.filter((s) => s.soort === "gemist").forEach((s) => {
      const stage = id % 3 === 1 ? "opportunity" : id % 3 ? "in-negociation" : "proposal-sent";
      deals.push({ id: deals.length, name: `${s.toeslag} aanvragen`, company_id: 5, contact_ids: [id], categories: [/huur/i.test(s.toeslag) ? "huurtoeslag" : /kind/i.test(s.toeslag) ? "kindgebonden" : "zorgtoeslag"], stage, description: s.tekst, amount: Math.round(s.bedragJaar), created_at: dag(-20 - id), updated_at: dag(-id), expected_closing_date: dag(20 + id).slice(0, 10), sales_id, index: (index[stage] = (index[stage] ?? -1) + 1) });
    });
    if (toeslag.langdurig_laag_inkomen === "ja") deals.push({ id: deals.length, name: "Inkomenstoeslag aanvragen", company_id: g, contact_ids: [id], categories: ["gemeente"], stage: "opportunity", description: "Langdurig laag inkomen. Vraag het bedrag na bij de gemeente.", amount: 0, created_at: dag(-12 - id), updated_at: dag(-id), expected_closing_date: dag(30 + id).slice(0, 10), sales_id, index: (index.opportunity = (index.opportunity ?? -1) + 1) });
    if (status !== "in-contract" || id % 2) {
      tasks.push({ id: tasks.length, contact_id: id, type: status === "hot" ? "aanvraag" : "controle", text: status === "hot" ? "Aanvraag doen in Mijn toeslagen" : "Inkomen opnieuw controleren", due_date: dag(status === "hot" ? id - 1 : id + 2), done_date: undefined, sales_id: 0, created_at: dag(-3) });
      (contacts[id] as { nb_tasks: number }).nb_tasks = 1;
    }
  });
  // Iets dat al gelukt is, zodat je ziet hoe een afgeronde actie eruitziet
  [["Zorgtoeslag aanvragen", "zorgtoeslag", 2, 1680, -95], ["Huurtoeslag aanvragen", "huurtoeslag", 12, 3900, -64], ["Zorgtoeslag aanvragen", "zorgtoeslag", 6, 1540, -33]].forEach(([name, soort, wie, amount, d], i) =>
    deals.push({ id: deals.length, name, company_id: 5, contact_ids: [wie], categories: [soort], stage: "won", description: "Toegekend door Dienst Toeslagen.", amount, created_at: dag(d as number), updated_at: dag((d as number) + 25), expected_closing_date: dag((d as number) + 25).slice(0, 10), sales_id: 0, index: i }));
  deals.forEach((d) => { companies[d.company_id as number].nb_deals++; });
  return {
    sales: COLLEGAS.map(([first_name, last_name, email, administrator], id) => ({ id, user_id: String(id), first_name, last_name, email, secondary_emails: [], administrator, disabled: false })),
    tags, companies, contacts, contact_notes, deals, deal_notes: [], tasks, configuration: [{ id: 1, config: defaultConfiguration }],
  } as unknown as Db;
}
