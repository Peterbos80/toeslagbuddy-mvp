// Stappen, soorten en statussen. De waarden 'won', 'lost' en 'hot' gebruikt Atomic CRM zelf
// voor de grafiek en het overzicht: die houden we, alleen de woorden zijn van ons.
const instellingen = {
  title: "ToeslagBuddy CRM",
  currency: "EUR",
  darkModeLogo: new URL("/crm/logo.svg", document.baseURI).href,
  lightModeLogo: new URL("/crm/logo.svg", document.baseURI).href,
  companySectors: [
    { value: "gemeente", label: "Gemeente" }, { value: "overheid", label: "Overheid" }, { value: "verhuurder", label: "Verhuurder" }, { value: "verzekeraar", label: "Zorgverzekeraar" },
    { value: "bank", label: "Bank" }, { value: "energie", label: "Energie en water" }, { value: "werk", label: "Werkgever of uitkering" }, { value: "hulp", label: "Hulpverlening" }, { value: "overig", label: "Overig" },
  ],
  dealStages: [
    { value: "opportunity", label: "Gevonden" }, { value: "proposal-sent", label: "Aangevraagd" }, { value: "in-negociation", label: "Wacht op besluit" },
    { value: "won", label: "Toegekend" }, { value: "delayed", label: "Bezwaar" }, { value: "lost", label: "Afgewezen" },
  ],
  dealPipelineStatuses: ["won"],
  dealCategories: [
    { value: "zorgtoeslag", label: "Zorgtoeslag" }, { value: "huurtoeslag", label: "Huurtoeslag" }, { value: "kindgebonden", label: "Kindgebonden budget" }, { value: "kinderopvang", label: "Kinderopvangtoeslag" },
    { value: "gemeente", label: "Regeling van de gemeente" }, { value: "terugbetalen", label: "Terugbetalen" }, { value: "overig", label: "Overig" },
  ],
  noteStatuses: [
    { value: "hot", label: "Actie nodig", color: "#e2674a" }, { value: "warm", label: "Wacht op antwoord", color: "#f2b632" }, { value: "cold", label: "Nog controleren", color: "#7fb2dc" }, { value: "in-contract", label: "Op orde", color: "#3aa981" },
  ],
  taskTypes: [
    { value: "controle", label: "Controle" }, { value: "aanvraag", label: "Aanvraag" }, { value: "wijziging", label: "Wijziging doorgeven" }, { value: "bellen", label: "Bellen" }, { value: "mailen", label: "Mailen" }, { value: "brief", label: "Brief" }, { value: "termijn", label: "Termijn" }, { value: "afspraak", label: "Afspraak" }, { value: "overig", label: "Overig" },
  ],
};

// Dezelfde namen als het bestand van Atomic CRM dat dit vervangt
export const defaultConfiguration = instellingen;
export const defaultTitle = instellingen.title, defaultCurrency = instellingen.currency, defaultDarkModeLogo = instellingen.darkModeLogo, defaultLightModeLogo = instellingen.lightModeLogo;
export const defaultCompanySectors = instellingen.companySectors, defaultDealStages = instellingen.dealStages, defaultDealPipelineStatuses = instellingen.dealPipelineStatuses;
export const defaultDealCategories = instellingen.dealCategories, defaultNoteStatuses = instellingen.noteStatuses, defaultTaskTypes = instellingen.taskTypes;
