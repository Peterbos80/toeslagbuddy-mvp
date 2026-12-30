# Pro: AI in het product en in de bedrijfsvoering

Stand 30 december 2026. Eis van de eigenaar: volledig met AI bestuurd, en zelf hoogstens **1% van de tijd** (ongeveer 25 minuten per week) tot succes is bewezen.

## Uitgangspunt

Bedragen en rechten komen **altijd** uit vaste regels die getoetst zijn aan officiële tabellen. AI leest, ordent, schrijft en stuurt. Een taalmodel dat bedragen verzint, kost een cliënt geld en ons het vertrouwen.

## AI in het product

| Taak | Hoe | Gaan er cliëntgegevens naar buiten? | Status |
|---|---|---|---|
| Uitkomst en prioriteit | vaste regels | nee | werkt |
| Ontbrekende gegevens herkennen | regels: bandbreedte, en wat er nodig is om die kleiner te maken | nee | nu bouwen |
| Kolommen herkennen | aliassen; later alleen de **kolomnamen** naar het model, nooit de inhoud | nee | later |
| Brief van een instantie uitleggen | BriefBuddy, regels op het apparaat | nee | werkt |
| Brief schrijven | BriefBuddy met AI-model, na toestemming per keer en afgeschermd | alleen de eigen toelichting, zonder naam en BSN | werkt |
| Vraag over een regel | Helder, uit gecontroleerde teksten | nee | werkt |
| Verslag en notitie | vaste zinnen met de uitkomst | nee | werkt per cliënt |

## AI in de bedrijfsvoering

De centrale AI-CEO bestaat al in eenvoudige vorm: de orkestrator kiest elk uur wat er gebeurt, op basis van doel, waarde en gewicht. We vervangen hem niet door een zwaar raamwerk. Schaal: 1 niet aanwezig, 2 in de code, 3 ingesteld, 4 sleutels aanwezig, 5 verbonden, 6 getest, 7 draait, 8 zelfstandig in gebruik.

| Rol | Wie doet het nu? | Stand | Wat ontbreekt |
|---|---|---|---|
| CEO: doelen, prioriteit, rapport | orkestrator en Revenue & Analytics | 8 | een eigen doel voor Pro |
| Marktanalist | Market Intelligence | 8 | – |
| Sales | Lead Generation, Sales, eigen postvak | 6 | versturen staat uit tot de eerste berichten zijn nagekeken |
| Marketing | Growth & Marketing, Facebook | 7 | teksten over het moment “rekening en verantwoording” |
| Support | vaste antwoorden, daarna de werksessie | 6 | antwoorden over Pro |
| Customer success | mail per kwartaal | 7 | zien wie na een ronde wegblijft; kan pas met een account |
| Productmanager | verbeterlus: meten, aanpassen, terugdraaien | 8 | – |
| Development | dagelijkse werksessie van Claude | 8 | – |
| Financieel analist | omzet in vier soorten, scenario's | 7 | echte betalingen, dus KvK |
| Onafhankelijke controleur | dagelijkse kwaliteitscontrole | 6 | los van de CEO, met directe melding aan de eigenaar |
| Noodstop | knop in /beheer/ | 6 | gaat live met de post |

## Bevoegdheden

| Zelf | Alleen met een ja van de eigenaar | Nooit |
|---|---|---|
| onderzoeken, meten, teksten en code binnen de bestaande functies, mail aan wie erom vraagt of zelf contact zocht, antwoorden, pilots zonder betaling | inschrijven bij de KvK, contract, prijs vragen, betaalde dienst, nieuwe verwerking van cliëntgegevens | ongevraagde reclame, zich voordoen als mens, bedragen verzinnen, eigen grenzen of de noodstop wijzigen |

## Wat er voor de eigenaar overblijft

| Wat | Hoe vaak | Tijd |
|---|---|---|
| Weekrapport lezen en vragen met een knop beantwoorden | elke week | 10 tot 25 minuten |
| Eenmalig: inschrijven, bankrekening, voorwaarden tekenen | na bewijs | enkele uren |
| Handtekening onder een contract of verwerkersovereenkomst | als het voorkomt | minuten |

Verantwoordelijk zijn voor een bedrijf kan de wet niet aan AI overdragen. De rest wel.

## Gecontroleerde feiten

De agents draaien elk uur in Supabase en vier keer per dag in GitHub, zonder taalmodel en zonder kosten ([agents.md](agents.md)).

## Hypotheses

Een kantoor koopt een aanvulling van € 39 per maand zonder iemand te spreken. Dat is de spil van het hele plan, en nog niet bewezen.

## Risico's

- Een klacht of fout vraagt soms een mens. Zonder reactie binnen een werkdag kost dat een klant.
- Als software een gemeente helpt om recht op bijstand te beoordelen, kan de Europese AI-verordening zwaardere eisen stellen. Onze controle gebruikt daar geen AI voor. Laat dit nakijken vóór een eerste gemeente.

## Aanbevelingen

Geef de orkestrator één doel voor Pro erbij: het aantal organisaties dat een tweede ronde doet. Dat zegt meer dan bezoek.

## Openstaande vragen

Hoe weten we zonder account dat iemand terugkomt? Voorstel: een telling “ronde met vorige ronde”, zonder gegevens over de lijst.
