// BriefBuddy op de plek waar iemand hem nodig heeft: bij een rekenhulp of regeling hoort vaak een brief.
// Spiegelbeeld van naarRadar() in radar-pages.js. Elke regel noemt de afzender uit src/calc/brieflezer.js;
// test/naar-brief.test.js controleert dat BriefBuddy die brieven ook echt kent.
import { icoon } from './layout.js';

const BEDRAG = 'Staat er een ander bedrag in je brief?';
export const NAAR_BRIEF = {
  '/zorgtoeslag-berekenen/': [BEDRAG, 'toeslagen'],
  '/huurtoeslag-berekenen/': [BEDRAG, 'toeslagen'],
  '/kindgebonden-budget-berekenen/': [BEDRAG, 'toeslagen'],
  '/kinderopvangtoeslag-berekenen/': [BEDRAG, 'toeslagen'],
  '/kinderbijslag-berekenen/': ['Brief van de SVB gekregen?', 'svb'],
  '/combinatiekorting-berekenen/': ['Aanslag van de Belastingdienst gekregen?', 'belastingdienst'],
  '/hoger-inkomen-toeslag/': ['Brief gekregen dat je moet terugbetalen?', 'toeslagen'],
  '/toetsingsinkomen/': ['Staat er een ander inkomen in je brief?', 'toeslagen'],
  '/toeslagpartner/': ['Staat er een toeslagpartner in je brief?', 'toeslagen'],
  '/samenwonen-toeslagen/': ['Nieuwe brief over je toeslag gekregen?', 'toeslagen'],
  '/uit-elkaar-toeslagen/': ['Nieuwe brief over je toeslag gekregen?', 'toeslagen'],
  '/vermogensgrens-toeslagen/': ['Brief gekregen over je toeslag?', 'toeslagen'],
  '/inkomensgrenzen-toeslagen/': ['Brief gekregen over je toeslag?', 'toeslagen'],
  '/toeslagen-mislopen/': ['Brief gekregen die je niet snapt?', 'toeslagen'],
  '/toeslagen-met-kinderen/': ['Brief gekregen die je niet snapt?', 'toeslagen'],
  '/toeslagen-alleenstaande-ouder/': ['Brief gekregen die je niet snapt?', 'toeslagen'],
  '/toeslagen-student/': ['Brief van DUO gekregen?', 'duo'],
  '/toeslagen-aow/': ['Brief van de SVB of je pensioenfonds?', 'pensioen'],
  '/zzp-toeslagen/': ['Aanslag of brief over je toeslag gekregen?', 'belastingdienst'],
  '/regelingen-gemeente/': ['Heeft je gemeente je aanvraag afgewezen?', 'gemeente'],
  '/individuele-inkomenstoeslag/': ['Heeft je gemeente je aanvraag afgewezen?', 'gemeente'],
  '/kwijtschelding-gemeentebelasting/': ['Is je aanvraag afgewezen?', 'gemeente'],
  '/kansen/': ['Is je aanvraag afgewezen?', 'gemeente'],
  '/alle-regelingen/': ['Is je aanvraag afgewezen?', 'gemeente'],
  '/noodfonds-energie/': ['Brief over een onbetaalde energierekening?', 'energie'],
  '/energie-besparen/': ['Jaarafrekening van je energie gekregen?', 'energie'],
  '/eigen-risico-berekenen/': ['Rekening voor je eigen risico gekregen?', 'zorgverzekeraar'],
  '/zorgverzekering-overstappen/': ['Brief van je zorgverzekeraar gekregen?', 'zorgverzekeraar'],
  '/familie/rekenhulp/wmo/': ['Brief van het CAK gekregen?', 'cak'],
  '/familie/rekenhulp/verpleeghuis/': ['Brief van het CAK gekregen?', 'cak'],
};

export function naarBrief(slug, body = '') {
  const r = NAAR_BRIEF[slug];
  // Wijst de pagina zelf al naar BriefBuddy, dan geen tweede keer
  if (!r || body.includes('href="/brief-uitleggen/')) return '';
  return `<p class="brief-link"><a href="/brief-uitleggen/">${icoon('brief')}<span><strong>${r[0]}</strong> BriefBuddy legt hem uit en helpt met je antwoord</span></a></p>`;
}
