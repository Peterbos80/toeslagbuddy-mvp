// Waar je iets officieel aanvraagt, per toeslag. De vier pagina's van Dienst Toeslagen leggen uit
// hoe het gaat en hebben de knop om in te loggen. Gecontroleerd op 29 december 2026.
const BD = 'https://www.belastingdienst.nl/wps/wcm/connect/nl';
export const AANVRAAG = {
  zorgtoeslag: ['Zorgtoeslag aanvragen bij Dienst Toeslagen', `${BD}/zorgtoeslag/content/hoe-moet-ik-zorgtoeslag-aanvragen`],
  huurtoeslag: ['Huurtoeslag aanvragen bij Dienst Toeslagen', `${BD}/huurtoeslag/content/hoe-moet-ik-huurtoeslag-aanvragen`],
  kindgebondenBudget: ['Aanvragen bij Dienst Toeslagen', `${BD}/kindgebonden-budget/content/hoe-moet-ik-kindgebonden-budget-aanvragen`],
  kinderopvangtoeslag: ['Aanvragen bij Dienst Toeslagen', `${BD}/kinderopvangtoeslag/content/hoe-moet-ik-kinderopvangtoeslag-aanvragen`],
  kinderbijslag: ['Naar de SVB', 'https://www.svb.nl/nl/kinderbijslag'],
  gemeente: ['Zoek de website van je gemeente', 'https://organisaties.overheid.nl/Gemeenten/'],
};
