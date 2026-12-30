# Meetplan voor groei

De cijfers zelf staan niet hier: deze map is openbaar. Ze staan in het afgeschermde overzicht en in het weekrapport.
We tellen vaste namen, nooit wat iemand invult.

## Organisaties

| KPI | Meting | Status |
|---|---|---|
| Bezoek professionele pagina | paginateller op `/hulpverleners/`, `/hulpverleners/pilot/`, `/bewindvoerder-toeslagen/` | meet al |
| Demo bekeken | `hulpverleners-voorbeeld` | nieuw, werkt na publicatie |
| Controle gebruikt | `hulpverleners-een`, `hulpverleners-lijst` | nieuw, werkt na publicatie |
| Actielijst gedownload | `hulpverleners-actielijst` | nieuw, werkt na publicatie |
| Controle bewaard | `hulpverleners-bewaard` | nieuw, werkt na publicatie |
| Tweede ronde: vergeleken met de vorige keer | `hulpverleners-ronde` | nieuw, werkt na publicatie; het belangrijkste cijfer voor Pro |
| Pilotaanvragen | formulier `pilot`, telt als `formulier-pilot` | meet al |
| Meedoen en klant worden | fase van de aanvraag in de verkoopagent | meet al |
| Gecontroleerde cliënten | alleen als klasse in het evaluatieformulier | nieuw; bewust niet automatisch geteld |
| Weer gebruiken | vraag in de evaluatie | nieuw |
| Betalende klant, omzet per organisatie, opzeggingen | nog niet van toepassing | er is geen betaald aanbod |

## Consumenten

| KPI | Meting | Status |
|---|---|---|
| Bezoekers en herkomst | eigen teller | telt; uitlezen wacht op de sleutel van Supabase |
| Radar begonnen en klaar | `start-radar`, `radar-klaar` | meet al |
| BriefBuddy begonnen, uitgelegd, brief gemaakt | `briefbuddy-stap-begonnen`, `briefbuddy-…`, `brief-gemaakt` | meet al |
| Terugkomen | `radar-terug` en terug in Mijn Buddy | meet al, per apparaat en zonder herkenning |
| Naar de officiële instantie | `naar-toeslagen` en andere | meet al |
| Klik op een partnerlink | `partner-…`, `vergelijker-…` | meet al |
| Afgesloten contracten | de agent leest het bij het netwerk | gekoppeld bij Daisycon; nog geen verkoop om te laten zien |

## Geld

| KPI | Meting | Status |
|---|---|---|
| Werkelijke omzet | gelezen bij de netwerken, per dag | gekoppeld |
| Kosten | domeinnaam; verder gratis versies | vast bedrag in `data/agents/economie.json` |
| Kosten per nieuwe bezoeker | nul: geen betaalde reclame | van toepassing zodra dat verandert |
| Terugkerende omzet | nog niet van toepassing | na het besluit over de KvK |

## Wat vergelijken we na deze wijziging?

| Verandering | Kijk naar | Wanneer | Goed als |
|---|---|---|---|
| Nieuwe startpagina | deel van de bezoekers dat doorgaat naar de Radar | na zes weken | minstens 1 op de 5 |
| Nieuwe pagina voor hulpverleners | bezoek dat het voorbeeld of de controle gebruikt | na 90 dagen | minstens 1 op de 10 |
| Pilot | aanmeldingen en evaluaties | na drie maanden | zie het [plan](TOESLAGBUDDY_B2B_PLAN.md) |
| Titel van de startpagina | plek in Google op ‘toeslagen berekenen’ | na zes weken | niet lager |

De eerste twee staan als experiment klaar in `data/agents/experimenten.json`. De agents beoordelen ze zelf en zetten het vervolg klaar.
Bij te weinig bezoek (minder dan 200 op de startpagina of 100 bij hulpverleners) trekken ze geen conclusie.

## Eerste 90 dagen

1. **Januari:** sleutel van Supabase, cijfers controleren, eerste pilots.
2. **Februari:** op 15 februari de kanalen beoordelen; meer doen met wat werkt.
3. **Maart:** op 28 maart de experimenten en de pilots beoordelen; daarna het besluit over de KvK.
