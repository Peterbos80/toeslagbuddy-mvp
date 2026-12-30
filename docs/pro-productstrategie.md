# Pro: productstrategie

> **Besluit van de eigenaar, 30 december 2026:** er komt toch een CRM, op basis van het bestaande Atomic CRM (`crm/README.md`). Het gaat alleen over toeslagen: wat mist er, wat is aangevraagd, wat moet nog. Betalingen en de rekening en verantwoording blijven in de eigen software van het kantoor. Het advies hieronder blijft staan als onderbouwing van de risico’s.

Stand 30 december 2026.

> **Pro is de vaste toeslagencontrole naast je eigen software. Elk kwartaal zie je per cliënt wie geld mist, wie te veel krijgt en wat er sinds de vorige keer is veranderd. Je lijst blijft op je eigen computer.**

## Past het bij de rest van ToeslagBuddy?

De eigenaar vraagt dat alles logisch op elkaar aansluit. Dit is de toets voor elke nieuwe functie. Is een antwoord nee, dan bouwen we het niet.

| Toets | Zo doen we het |
|---|---|
| Zelfde belofte | “Van check tot geregeld”: eerst de uitkomst, dan de actie, dan het bewijs |
| Zelfde rekenregels | één rekenmotor voor bezoekers en hulpverleners |
| Zelfde namen | toeslagencontrole, BriefBuddy, Helder, regelingen van je gemeente. Geen nieuwe productnaam |
| Zelfde privacybelofte | cliëntgegevens blijven op het apparaat |
| Zelfde toon | gewone taal, wat moet je doen, vóór welke datum |
| Eén logische volgende stap | mist geld → aanvragen; te veel → doorgeven; brief → BriefBuddy; laag inkomen → de eigen gemeente |
| Gratis blijft gratis | alles voor bezoekers, en de controle zoals die nu werkt |

## Gecontroleerde feiten

De controle, de actielijst en de notitie werken ([audit](pro-audit.md)). Een rechter kijkt in de rekening en verantwoording of iemand toeslag krijgt ([uitspraak](https://uitspraken.rechtspraak.nl/details?id=ECLI:NL:RBMNE:2021:3024)).

## Functies beoordeeld

Schaal: ●●● hoog, ●●○ middel, ●○○ laag. Privacyrisico en werk: hoe minder, hoe beter.

| Functie | Waarde | Onderscheid | Werk | Privacyrisico | Omzet | Wanneer |
|---|---|---|---|---|---|---|
| Lijst werkt met netto bedragen | ●●● | ●●● | ●●○ | ●○○ | ●●● | **nu** |
| Vergelijken met de vorige controle | ●●● | ●●● | ●●○ | ●○○ | ●●● | **nu** |
| Bedragen van de eigen gemeente | ●●● | ●●● | ●○○ | ●○○ | ●●○ | **nu** |
| Verslag van de hele ronde voor het dossier | ●●○ | ●●○ | ●○○ | ●○○ | ●●○ | **nu** |
| Budgetplan inlezen (één regel per bedrag) | ●●● | ●●○ | ●●○ | ●○○ | ●●○ | eerste pilots |
| OnView uitlezen via Excel, zonder onze server | ●●● | ●●● | ●●○ | ●○○ | ●●● | zodra een OnView-kantoor meedoet |
| Kinderopvangtoeslag in de lijst | ●○○ | ●○○ | ●●○ | ●○○ | ●○○ | op verzoek |
| Inloggen, team, betalen | ●●○ | ●○○ | ●●○ | ●●○ | ●●● | na het besluit over de KvK |
| Kolomnamen herkennen met AI | ●●○ | ●●○ | ●○○ | ●○○ | ●○○ | als aliassen niet genoeg zijn |
| Vragen stellen over een uitkomst (Helder) | ●●○ | ●●○ | ●○○ | ●○○ | ●○○ | na de eerste ronde |
| Cliënten groeperen, dossiers, archief | ●○○ | ●○○ | ●●● | ●●● | ●○○ | niet |
| Eigen takenlijst en deadlines | ●○○ | ●○○ | ●●○ | ●●○ | ●○○ | niet |

**De eerste versie (MVP)** is dus: lijst erin → uitkomst, ook met alleen netto bedragen → wat is er veranderd → actielijst → verslag. Zonder account.

## Zo ziet een kwartaalronde eruit

1. De medewerker krijgt een mail: “tijd voor de controle van januari”. Die mail bestaat al.
2. Hij kiest de lijst uit zijn software, en het bestand van de vorige ronde.
3. Hij ziet eerst alleen de cliënten waar iets is veranderd.
4. Hij zet de actielijst in zijn eigen pakket.
5. Hij bewaart het rondebestand en het verslag bij het dossier.

## Hypotheses

De vergelijking met de vorige ronde is de reden om terug te komen, en dus om te betalen.

## Risico's

Een bandbreedte in plaats van één bedrag kan onzeker aanvoelen. Daarom zeggen we erbij wat er nodig is voor een precies bedrag.

## Aanbevelingen

Bouw alleen de vier punten met “nu”. Daarna eerst gebruik zien, dan pas verder.

## Openstaande vragen

Is een kwartaal het goede ritme, of volgt een kantoor liever de datum van de rekening en verantwoording per cliënt?

## Oordeel als onafhankelijke CEO

| Vraag | Antwoord |
|---|---|
| 1. Zou je een CRM bouwen? | Nee. Er zijn minstens vier volwassen pakketten vanaf € 25 per maand, en overstappen vraagt begeleiding die er niet is |
| 2. Wat dan wel? | De vaste toeslagencontrole naast hun pakket |
| 3. Grootste onopgeloste probleem? | Weten of elke cliënt krijgt waar hij recht op heeft, voor alle cliënten tegelijk en op tijd voor de rekening en verantwoording |
| 4. Waarvoor betalen ze aantoonbaar? | Voor hun pakket, en voor een bankkoppeling die daarbovenop wordt aangeboden. Voor toeslagencontrole is er nog **geen** bewijs |
| 5. Wat benut je maximaal? | De rekenmotor, de lijstcontrole, de bedragen van gemeenten en BriefBuddy |
| 6. Wat schrap of stel je uit? | Cliëntdossiers, eigen takenlijst, accounts en trend op de server |
| 7. Hoe wordt het AI-first zonder ballast? | Regels rekenen, AI leest en schrijft, agents runnen het bedrijf. Geen nieuw raamwerk |
| 8. Hoe kom je met weinig klanten op € 5.000? | Via één softwarepakket dat de controle aanbiedt. Met losse kantoren zijn er 129 nodig |
| 9. Hoe wordt het grotendeels autonoom? | Geen demo's, geen inwerken, geen cliëntgegevens. Alles wat uitleg vraagt, maken we eenvoudiger |
| 10. Beste eerste investering? | De lijst laten werken met de netto bedragen die ze al hebben, en laten zien wat er veranderde |

**Voorkeursstrategie: aanvullende controle, elk kwartaal, op hun eigen computer.**

Waarom sterker dan de rest: een CRM vecht tegen gevestigde pakketten en vraagt mensen. Een koppeling via onze server vraagt contracten en een zware privacytoets. Deze weg gebruikt wat er al is, kost niets, past bij één procent tijd en is in negen maanden te bewijzen of af te schrijven.

**Haalt dit € 5.000 per maand?** Waarschijnlijk niet met alleen kantoren en 1% tijd: ik schat 2%. Biedt één pakket de controle aan, dan schat ik 15%. Het is wel de weg waarop je dat tegen de laagste kosten ontdekt.
