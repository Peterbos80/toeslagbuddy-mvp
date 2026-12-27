// Welke pagina hoort bij welk bericht? Een klik op Facebook gaat meteen naar de rekenhulp of
// uitleg over dat onderwerp, niet naar de startpagina. De tekst is de knop in het bericht.
const PAGINA = {
  // Rekenvoorbeelden (social/personas.js)
  student: ['/toeslagen-student/', 'Reken het uit voor jouw situatie'],
  'alleenstaande-ouder': ['/toeslagen-alleenstaande-ouder/', 'Kijk wat jij kunt krijgen'],
  'jong-gezin': ['/toeslagen-met-kinderen/', 'Kijk wat jullie kunnen krijgen'],
  aow: ['/toeslagen-aow/', 'Kijk wat je met AOW kunt krijgen'],
  flex: ['/zzp-toeslagen/', 'Reken het uit met jouw inkomen'],
  // Feiten en plaatjes (social/content.js)
  'huur-geen-max': ['/huurtoeslag-berekenen/', 'Bereken je huurtoeslag'],
  'zorgtoeslag-max': ['/zorgtoeslag-berekenen/', 'Bereken je zorgtoeslag'],
  'alo-kop': ['/toeslagen-alleenstaande-ouder/', 'Kijk wat jij kunt krijgen'],
  'opvang-96': ['/kinderopvangtoeslag-berekenen/', 'Bereken je kinderopvangtoeslag'],
  terugbetalen: ['/toeslag-terugbetalen/', 'Check of je voorschot klopt'],
  'opa-oma': ['/toeslagen-aow/', 'Doe samen de check'],
  'plaatje-betaaldagen': ['/uitbetaaldatum-toeslagen/', 'Zet de betaaldagen in je agenda'],
  'plaatje-inkomen': ['/toeslagen-per-inkomen/', 'Zoek jouw inkomen op'],
  // Seizoen
  'seizoen-overstappen': ['/zorgverzekering-overstappen/', 'Bekijk het stappenplan'],
  'seizoen-voorschot': ['/zorgtoeslag-berekenen/', 'Check of je voorschot klopt'],
  'seizoen-aangifte': ['/toeslag-terugbetalen/', 'Check of je voorschot klopt'],
  'seizoen-31december': ['/toeslagen-aanvragen/', 'Zo vraag je het nog op tijd aan'],
  // Uitlegvideo's
  'video-toeslagen': ['/toeslagenradar/', 'Kijk waar jij recht op hebt'],
  'video-zorgtoeslag': ['/zorgtoeslag-berekenen/', 'Bereken je zorgtoeslag'],
  'video-zzp': ['/zzp-toeslagen/', 'Reken het uit met jouw inkomen'],
  'video-verpleeghuis': ['/familie/rekenhulp/verpleeghuis/', 'Bereken de eigen bijdrage'],
  'video-na-overlijden': ['/familie/gids/toeslagen-na-overlijden-partner/', 'Lees wat je moet regelen'],
  'video-pro': ['/hulpverleners/', 'Bekijk de check voor cliënten'],
  // Standpunten (social/meningen.js)
  'mening-vanzelf': ['/toeslagenradar/', 'Kijk waar jij recht op hebt'],
  'mening-eenvoudiger': ['/toeslag-terugbetalen/', 'Check of je voorschot klopt'],
  'mening-miljard': ['/toeslagen-mislopen/', 'Kijk of jij iets misloopt'],
  'mening-premie': ['/zorgtoeslag-berekenen/', 'Bereken je zorgtoeslag'],
  'mening-recht': ['/toeslagenradar/', 'Kijk waar jij recht op hebt'],
  'mening-opvang': ['/kinderopvangtoeslag-berekenen/', 'Bereken je kinderopvangtoeslag'],
  'mening-brieven': ['/brief-uitleggen/', 'Laat je brief uitleggen'],
  'mening-zzp': ['/zzp-toeslagen/', 'Reken het uit met jouw inkomen'],
  'mening-doorgeven': ['/hoger-inkomen-toeslag/', 'Reken je nieuwe toeslag uit'],
};
const STANDAARD = ['/toeslagenradar/', 'Kijk waar jij recht op hebt'];

/** → { pad, knop }. De wekelijkse agent mag in social/extra.json zelf "pagina" en "knop" meegeven. */
export function paginaVoorPost(post) {
  const [pad, knop] = PAGINA[post.id.replace(/-\d{4}$/, '')] || PAGINA[post.persona] || STANDAARD;
  return { pad: post.pagina || pad, knop: post.knop || (post.pagina ? 'Lees meer en reken het uit' : knop) };
}
export const ALLE_PAGINAS = [...new Set([...Object.values(PAGINA), STANDAARD].map(([pad]) => pad))];
