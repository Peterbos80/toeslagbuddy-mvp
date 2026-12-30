# Pro: audit van wat er nu is

Stand 30 december 2026. Pro is het deel voor hulpverleners: [/hulpverleners/](https://www.toeslagbuddy.nl/hulpverleners/), de [pilotpagina](https://www.toeslagbuddy.nl/hulpverleners/pilot/) en [Bewindvoerder en toeslagen](https://www.toeslagbuddy.nl/bewindvoerder-toeslagen/). De code is de bron van waarheid: elk oordeel hieronder komt uit het draaien van de code of een test, niet uit oude documentatie.

## In het kort

De rekenkern is sterk, snel en getest. Pro is nu een **losse controle zonder geheugen**: elke keer opnieuw een lijst kiezen, zonder vergelijking met de vorige keer. En de grootste drempel zit vóór de controle: de lijst vraagt om het **bruto** jaarinkomen, terwijl software voor bewindvoerders vooral **netto** bedragen bevat.

## Gecontroleerde feiten

| Onderdeel | Oordeel | Bewijs |
|---|---|---|
| Controle van één cliënt | 1. Werkend | formulier, uitkomst, acties en notitie; `test/pro*.test.js`, `test/e2e/` |
| Controle van een hele lijst | 1. Werkend | voorbeeld met zes cliënten: vijf met een actie. 1.000 cliënten in 37 ms, 10.000 in 240 ms |
| Excel en CSV inlezen | 1. Werkend | .xlsx en .csv, titelregels, aliassen, maximaal 10.000 rijen en 5 MB |
| Actielijst en afdrukken | 1. Werkend | CSV die goed opent in Excel, beschermd tegen formules in cellen |
| Rekenregels 2026 en 2027 | 1. Werkend | dezelfde motor als de rest van de site, getoetst aan officiële tabellen |
| Gemiste toeslag en te veel ontvangen | 1. Werkend | zorgtoeslag, huurtoeslag en kindgebonden budget, met marge van € 10 per maand |
| Signalen over vermogen en leeftijd | 1. Werkend | grens op 90%, kinderen die 12, 16 of 18 worden |
| Privacy in de browser | 1. Werkend | geen upload; kolommen met naam of BSN vallen weg; `test/csv-privacy.test.js` |
| Vier mails per jaar voor hulpverleners | 1. Werkend | dubbele bevestiging, adres alleen bij Brevo |
| Gemeentelijke regelingen | 2. Gedeeltelijk | alleen een algemene tekst. De site kent wél de bedragen van gemeenten, maar Pro gebruikt ze niet |
| Rapportage | 2. Gedeeltelijk | notitie per cliënt en afdruk van de lijst; geen vergelijking met de vorige controle |
| Organisaties, medewerkers, rollen en uitnodigingen | 2. Gedeeltelijk | tabellen, rechten en functies staan in Supabase en zijn getest (`test/db/pro.test.js`, 10 tests). De schermen zijn op 24 december 2026 van de site gehaald, dus niemand kan erbij |
| Inloggen voor klanten | 2. Gedeeltelijk | inlogcode per e-mail werkt, maar alleen voor het beheer |
| Abonnementen en betalen | 4. Nog te ontwikkelen | een status in de database, geen betaling. Kan pas na inschrijving bij de KvK |
| Kinderopvangtoeslag in de lijst | 4. Nog te ontwikkelen | de pagina verwijst naar de losse rekenhulp |
| Lijst zonder bruto inkomen | 5. Technisch problematisch | de hele lijst wordt geweigerd: “We vinden geen kolom met het inkomen” |
| Koppeling met software | 4. Nog te ontwikkelen | OnView heeft een openbare koppeling; die staat geen verkeer toe vanuit een andere website |
| `docs/pro-accounts.md` en `docs/dpia-model.md` | 5. Technisch problematisch | beschrijven schermen die niet meer bestaan |
| Trend over alle controles op de server | 6. Commercieel niet relevant | telt alleen bandbreedtes; geen gebruiker vroeg erom |

## Verbeterd na deze audit (30 december 2026)

| Punt | Nu | Bewijs |
|---|---|---|
| Lijst zonder bruto inkomen | netto per maand is genoeg. We rekenen met het laagste en hoogste bruto inkomen dat erbij kan horen, en noemen alleen zeker wat bij beide klopt | `src/calc/nettobruto.js`, `test/pro-ronde.test.js` |
| Maandbedragen in de kolom inkomen | worden tegengehouden met uitleg; eerder leek dan iedereen recht te hebben op het hoogste bedrag | zelfde test |
| Geen vergelijking met de vorige keer | bewaren en vergelijken: opgelost, nieuw, nog open, en hoeveel geld er is geregeld | zelfde test en `test/e2e/site.e2e.js` |
| Gemeentebedragen niet gebruikt | de individuele inkomenstoeslag van 229 gemeenten staat bij de cliënt, met link naar de regel | zelfde test |
| Geen verslag van de hele lijst | verslag met alle cliënten, ook wie in orde is | zelfde test |

Er gaat nog steeds niets over een cliënt over de lijn; de browsertest controleert dat op cliëntnummer, bedrag en gemeente.

## Hypotheses

- Kantoren haken af omdat ze het bruto inkomen niet in één lijst hebben. Niet gemeten; wel logisch uit de velden van OnView en WARDN.
- Zonder vergelijking met de vorige keer komt niemand uit zichzelf terug.

## Risico's

- Twee waarheden: de database kent accounts en een proef van zeven dagen, de site zegt “geen account nodig”. Zolang de schermen weg zijn, ziet niemand dat, maar wie ze terugzet moet de teksten gelijk trekken.
- De uitkomst hangt af van één getal, het inkomen. Is dat oud, dan is de uitkomst fout.

## Aanbevelingen

1. Laat de lijst ook werken met netto bedragen, als bandbreedte.
2. Laat zien wat er veranderde sinds de vorige controle.
3. Gebruik de bedragen van de eigen gemeente die al op de site staan.
4. Laat de accounts in de database staan, maar bouw er geen schermen op voordat een kantoor erom vraagt.
5. Werk de twee verouderde documenten bij.

## Openstaande vragen

- Welke kolommen staan er echt in een export van OnView, WARDN, Aigor of Fineaid?
- Hoe vaak vindt de controle iets bij een echte lijst?
