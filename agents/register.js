// Wie doet wat in de AI-agentorganisatie (docs/agents.md). Eén plek waar alle
// agents en hun taken staan: elke taaksoort hoort bij precies één agent, dus twee
// agents doen nooit hetzelfde werk.
//
// Per taak:
//   elk / max   ritme in dagen; levert een taak niets nieuws op, dan rekt de orkestrator
//               het ritme op tot hoogstens max, en bij nieuws gaat het terug naar elk
//   waarde      commerciële waarde 1–10      kans    kans dat het iets oplevert 0–1
//   minuten     geschatte duur                risico  0–1
//   waar        'github' = zwaar werk (registers, websites, de gebouwde site); de rest mag ook
//               in de Edge Function, die elk uur en bij elke aanvraag start
//   actie       waarvoor de taak bevoegdheid nodig heeft (zie MAG in kern.js)
//   klaar       wanneer het werk goed genoeg is (acceptatiecriterium, getest in test/agents.test.js)

// factoren per agent: weken tot resultaat, schaal (werkt het ook bij tien keer zoveel?) en
// steun (hoeveel ondersteuning kost het de eigenaar). Zie prioriteit() in kern.js.
export const AGENTS = {
  orkestrator: { naam: 'Chief AI Orchestrator', doel: 'Bepaalt prioriteiten, verdeelt taken, bewaakt kwaliteit en deadlines, leert van resultaten en vraagt de eigenaar alleen wat hij zelf moet beslissen.' },
  markt: { naam: 'Market Intelligence', factoren: { weken: 8, schaal: 1.2, steun: 0 }, doel: 'Ontdekt en weegt nieuwe kansen en doelgroepen en volgt concurrenten.' },
  leads: { naam: 'Lead Generation', factoren: { weken: 4, schaal: 1, steun: 0.05 }, doel: 'Vindt en kwalificeert organisaties uit openbare registers.' },
  groei: { naam: 'Growth & Marketing', factoren: { weken: 8, schaal: 1.4, steun: 0 }, doel: 'Zorgt dat organisaties en bezoekers ToeslagBuddy vinden, en meet of het werkt.' },
  verkoop: { naam: 'Sales', factoren: { weken: 1, schaal: 0.9, steun: 0.1 }, doel: 'Van eerste interesse tot klant: aanvragen, voorstellen en opvolging.' },
  partners: { naam: 'Partnership', factoren: { weken: 6, schaal: 1.4, steun: 0.1 }, doel: 'Vindt partners en houdt bij welke onderwerpen nog geen partner hebben.' },
  cijfers: { naam: 'Revenue & Analytics', factoren: { weken: 2, schaal: 1, steun: 0 }, doel: 'Meet wat er gebeurt, maakt een eerlijke prognose en leert wat werkt.' },
  product: { naam: 'Product & Improvement', factoren: { weken: 4, schaal: 1.2, steun: 0 }, doel: 'Beheert elke functie van de site: kiest verbeteringen, meet of ze hielpen, draait terug wat slechter werd en leert daarvan.' },
  techniek: { naam: 'Automation & Technical', factoren: { weken: 1, schaal: 1, steun: 0 }, doel: 'Bewaakt automatiseringen, gegevenskwaliteit en gratis limieten.' },
};

export const TAKEN = {
  'markt.segmenten': { agent: 'markt', waar: 'github', elk: 7, max: 28, waarde: 7, kans: 0.6, minuten: 1, risico: 0, actie: 'onderzoek', klaar: 'Elke doelgroep heeft een behoefte, bron, toegestane contactroute en een waarde met het label meting, aanname of hypothese.' },
  'markt.concurrenten': { agent: 'markt', waar: 'github', elk: 7, max: 21, waarde: 5, kans: 0.4, minuten: 2, risico: 0.1, actie: 'onderzoek', klaar: 'Alleen wijzigingen ten opzichte van de vorige keer, met link; onbereikbare sites staan als onbereikbaar.' },
  'markt.kansen': { agent: 'markt', waar: 'github', elk: 3, max: 7, waarde: 8, kans: 0.6, minuten: 2, risico: 0.1, actie: 'onderzoek', klaar: 'Elke kans heeft een onderbouwing, bron, klantwaarde met label, haalbaarheid, concurrentie en vervolgstap; personeelsvacatures tellen niet mee.' },
  'leads.zoeken': { agent: 'leads', waar: 'github', elk: 1, max: 28, waarde: 8, kans: 0.7, minuten: 3, risico: 0.1, actie: 'onderzoek', klaar: 'Elke lead heeft organisatie, website, segment, bron en datum; geen dubbele en geen persoonsgegevens.' },
  'leads.verrijken': { agent: 'leads', waar: 'github', elk: 1, max: 3, waarde: 8, kans: 0.6, minuten: 4, risico: 0.1, actie: 'onderzoek', klaar: 'Lead heeft contactpagina, productfit, score en vervolgactie. robots.txt wordt gevolgd.' },
  'leads.actualiseren': { agent: 'leads', waar: 'github', elk: 14, max: 42, waarde: 3, kans: 0.5, minuten: 3, risico: 0.1, actie: 'onderzoek', klaar: 'Leads ouder dan 180 dagen zijn opnieuw bekeken; verdwenen sites zijn afgevallen.' },
  'groei.zoekkansen': { agent: 'groei', waar: 'github', elk: 7, max: 14, waarde: 7, kans: 0.5, minuten: 1, risico: 0, actie: 'inhoud', klaar: 'Hoogstens drie concrete opdrachten per week, elk met de reden en de bron.' },
  'groei.paginas': { agent: 'groei', waar: 'github', elk: 14, max: 28, waarde: 6, kans: 0.5, minuten: 1, risico: 0, actie: 'inhoud', klaar: 'Elke doelgroep met leads heeft een passende landingspagina, of er staat een opdracht klaar.' },
  'groei.experiment': { agent: 'groei', elk: 7, max: 14, waarde: 5, kans: 0.4, minuten: 1, risico: 0, actie: 'experiment', klaar: 'Een uitslag alleen bij genoeg gegevens; anders staat er hoeveel er nog nodig is.' },
  'groei.kanalen': { agent: 'groei', elk: 7, max: 7, waarde: 8, kans: 0.6, minuten: 1, risico: 0, actie: 'meten', klaar: 'Elk kanaal heeft bereik, conversie, tijd van de eigenaar en wat er mag; een oordeel komt pas na acht weken met genoeg bezoek.' },
  'verkoop.aanvragen': { agent: 'verkoop', steun: 0, schaal: 1, elk: 0.1, max: 0.2, waarde: 10, kans: 0.9, minuten: 1, risico: 0, actie: 'voorbereiden', klaar: 'Elke aanvraag via de site is dezelfde dag een lead met conceptantwoord.' },
  'verkoop.mailen': { agent: 'verkoop', steun: 0, schaal: 1, elk: 0.1, max: 0.2, waarde: 10, kans: 0.8, minuten: 1, risico: 0.1, actie: 'mailen-met-toestemming', klaar: 'Alleen mail aan wie er zelf om vroeg of ja zei: hoogstens drie, elk één keer, met een afmeldlink.' },
  'verkoop.voorstellen': { agent: 'verkoop', elk: 7, max: 14, waarde: 8, kans: 0.5, minuten: 1, risico: 0.1, actie: 'voorbereiden', klaar: 'Vijf voorstellen per week voor de beste leads, alleen voor een toegestane contactroute, zonder bindend aanbod.' },
  'verkoop.opvolgen': { agent: 'verkoop', elk: 2, max: 4, waarde: 9, kans: 0.7, minuten: 1, risico: 0, actie: 'voorbereiden', klaar: 'Elke lopende kans zonder actie in zeven dagen staat in het rapport.' },
  'verkoop.kantoren': { agent: 'verkoop', steun: 0, schaal: 1, elk: 0.25, max: 0.5, waarde: 10, kans: 0.7, minuten: 1, risico: 0.05, actie: 'mailen-met-toestemming', klaar: 'Elk kantoor met een getekende overeenkomst krijgt op tijd welkom, hulp en een einddatum, elke mail één keer. Wil een kantoor betalen, dan ligt dat dezelfde dag als besluit bij de eigenaar. Alleen aantallen, nooit namen, in het geheugen.' },
  'verkoop.gebruik': { agent: 'verkoop', elk: 1, max: 1, waarde: 9, kans: 0.6, minuten: 1, risico: 0, actie: 'voorbereiden', klaar: 'Wie de rekenhulp echt gebruikt, staat als deelnemer in de lijst; wie stopt, krijgt een vervolgactie. Alleen de naam van de website is bekend.' },
  'partners.dekking': { agent: 'partners', waar: 'github', elk: 7, max: 14, waarde: 8, kans: 0.6, minuten: 1, risico: 0, actie: 'onderzoek', klaar: 'Per onderwerp: goedgekeurde partner of niet, en wat er ontbreekt.' },
  'partners.kansen': { agent: 'partners', elk: 14, max: 42, waarde: 6, kans: 0.4, minuten: 1, risico: 0, actie: 'onderzoek', klaar: 'Elke kans heeft een model, een bron en een volgende stap.' },
  'cijfers.meten': { agent: 'cijfers', waar: 'github', elk: 1, max: 1, waarde: 9, kans: 1, minuten: 1, risico: 0, actie: 'meten', klaar: 'Alleen getelde waarden heten meting; ontbrekende bronnen staan als ontbrekend.' },
  'cijfers.zoekdata': { agent: 'cijfers', waar: 'github', elk: 1, max: 1, waarde: 9, kans: 0.7, minuten: 1, risico: 0, actie: 'meten', klaar: 'Zoekvragen, plekken en indexstatus uit Google en Bing staan in de eigen database; zonder sleutel heet de bron ontbrekend, nooit nul.' },
  'cijfers.bereik': { agent: 'cijfers', elk: 1, max: 1, waarde: 9, kans: 0.7, minuten: 0.5, risico: 0, actie: 'meten', klaar: 'Bereik, vindbaarheid, betrokkenheid en opbrengst staan naast de vier weken ervoor; een vergelijking pas bij genoeg dagen tellingen.' },
  'cijfers.prognose': { agent: 'cijfers', elk: 7, max: 7, waarde: 6, kans: 1, minuten: 1, risico: 0, actie: 'meten', klaar: 'Een prognose is een bandbreedte met het aantal dagen meting erbij, of zegt dat er te weinig gegevens zijn.' },
  'cijfers.betalen': { agent: 'cijfers', elk: 1, max: 1, waarde: 8, kans: 0.7, minuten: 0.5, risico: 0, actie: 'meten', klaar: 'Per doelgroep staat hoe zeker het is dat iemand betaalt; interesse telt nooit als betaling.' },
  'cijfers.economie': { agent: 'cijfers', elk: 1, max: 1, waarde: 9, kans: 0.7, minuten: 1, risico: 0, actie: 'meten', klaar: 'Drie scenario\'s naar € 3.000 per maand met alle aannames erbij; een aanname wordt pas vervangen bij genoeg tellingen. Per maand staat verwacht naast werkelijk, en niet gemeten heet nooit nul.' },
  'cijfers.inzichten': { agent: 'cijfers', waar: 'github', elk: 7, max: 7, waarde: 9, kans: 0.6, minuten: 1, risico: 0, actie: 'meten', klaar: 'Elke kans heeft een gemeten reden en genoeg tellingen; hoogstens één per pagina.' },
  'cijfers.leren': { agent: 'cijfers', elk: 7, max: 7, waarde: 7, kans: 0.6, minuten: 1, risico: 0, actie: 'meten', klaar: 'Een doelgroep of kanaal heet pas een meting vanaf tien reacties; anders hypothese.' },
  'cijfers.trechter': { agent: 'cijfers', elk: 7, max: 7, waarde: 8, kans: 0.7, minuten: 1, risico: 0, actie: 'meten', klaar: 'Negen fasen met aantallen; een percentage heet pas meting vanaf tien organisaties, en de zwakste stap staat erbij.' },
  'cijfers.strategie': { agent: 'cijfers', elk: 28, max: 28, waarde: 8, kans: 0.7, minuten: 1, risico: 0, actie: 'meten', klaar: 'De koers volgt uit de zwakste stap, verlegt aantoonbaar de prioriteit en levert hoogstens één opdracht op.' },
  'product.effect': { agent: 'product', elk: 1, max: 1, waarde: 9, kans: 0.7, minuten: 1, risico: 0, actie: 'meten', klaar: 'Voor en na vergeleken met de rest van de site; slechter leidt altijd tot terugdraaien.' },
  'product.leren': { agent: 'product', elk: 7, max: 7, waarde: 7, kans: 0.6, minuten: 1, risico: 0, actie: 'meten', klaar: 'Tempo, ondergrens en gewichten volgen uit de eigen uitslagen, met de reden erbij.' },
  'product.verbeteren': { agent: 'product', elk: 7, max: 7, waarde: 6, kans: 0.6, minuten: 1, risico: 0, actie: 'inhoud', klaar: 'Nooit meer opdrachten dan het tempo toelaat, elk met één aanpak die op die pagina nog niet is geprobeerd.' },
  'product.functies': { agent: 'product', elk: 7, max: 7, waarde: 5, kans: 0.6, minuten: 1, risico: 0, actie: 'meten', klaar: 'Elke functie heeft een oordeel met reden; zonder genoeg gegevens heet dat te vroeg.' },
  'techniek.workflows': { agent: 'techniek', waar: 'github', elk: 1, max: 2, waarde: 7, kans: 0.5, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Elke mislukte automatisering van de laatste twee dagen heeft een opdracht.' },
  'techniek.vindbaarheid': { agent: 'techniek', waar: 'github', elk: 1, max: 1, waarde: 9, kans: 0.4, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Elke pagina uit de sitemap is live opgevraagd: bereikbaar, indexeerbaar en met het juiste vaste adres; een fout wordt dezelfde dag een opdracht.' },
  'techniek.limieten': { agent: 'techniek', elk: 1, max: 3, waarde: 8, kans: 0.3, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Bij 80% van een gratis limiet stopt het verzamelen vanzelf en staat het in het rapport.' },
  'techniek.gegevens': { agent: 'techniek', elk: 7, max: 14, waarde: 4, kans: 0.3, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Geen leads zonder bron, geen persoonsgegevens, geen dubbele organisaties.' },
  'techniek.kwaliteit': { agent: 'techniek', elk: 1, max: 1, waarde: 5, kans: 0.5, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Elk thema heeft controles op echte gegevens; zonder bewijs geen 10, en een nieuwe fout wordt een opdracht.' },
  'techniek.agents': { agent: 'techniek', elk: 1, max: 2, waarde: 6, kans: 0.4, minuten: 1, risico: 0, actie: 'bewaken', klaar: 'Vastgelopen taken zijn vrijgegeven; drie keer mislukt wordt een opdracht.' },
};
