# Wat kan het AI-bedrijf nu echt?

Stand 30 december 2026, fase 0 van opdracht V4.0. **Feit** = gedraaid of getest op die dag. **Aanname** staat er steeds bij.

Schaal: 1 niet aanwezig, 2 in de code, 3 ingesteld, 4 sleutel aanwezig, 5 verbonden, 6 getest, 7 draait, 8 draait zelfstandig.

## Samenvatting

Er staat al een werkende organisatie: acht agents, 37 soorten taken, een orkestrator, geheugen, bevoegdheden, een logboek en een beheerpagina. Ze draait elk uur, zonder kosten. **Wat ontbreekt is geen techniek maar een klant:** er is nog geen organisatie benaderd, geen proef gestart en niets verkocht. Betalen kan niet zonder inschrijving bij de KvK.

## De tabel

| Capability | Current status | Required change | Priority | Cost | Dependencies | Acceptance test |
|---|---|---|---|---|---|---|
| CEO: doelen, volgorde, taken verdelen | 8, orkestrator | beslislogboek en doel voor Pro | hoog | € 0 | – | elk besluit heeft reden, verwachting en later een uitslag |
| Specialistische agents | 8, acht agents | geen nieuwe agents; Pro-taken erbij | middel | € 0 | – | taak start, eindigt en staat in het logboek |
| Geheugen met versies en herkomst | 8 | – | – | € 0 | – | `test/db/agents-zelfstandig.test.js` |
| Bevoegdheden (zelf, eigenaar, nooit) | 7, in code en database | vier niveaus uit V4.0 vastleggen | middel | € 0 | – | verboden actie wordt door de database geweigerd |
| Noodstop | 7, live sinds 30 december | – | – | € 0 | – | na stoppen pakt niemand een taak of mail; alleen de eigenaar opent |
| Onafhankelijke controleur | 6, dagelijkse kwaliteitscontrole binnen de techniek-agent | los van de CEO, met directe melding | **hoog** | € 0 | – | CEO kan een bevinding niet wissen |
| Leads zoeken in openbare registers | 8 | niets: bewindvoerders staan als groep in `segmenten.json`, zonder register, omdat we ze niet ongevraagd mogen mailen | middel | € 0 | openbaar register | elke lead heeft een bron |
| Mag ik deze organisatie mailen? | 7, database weigert zonder toestemming of uitnodiging | – | – | € 0 | – | `test/db/post.test.js` |
| Zelf mailen en antwoorden lezen | 6, eerste berichten vanaf 4 januari | eerste echte antwoorden bekijken | hoog | € 0 | postvak | verstuurd en ontvangen apart geteld |
| Verkoopgesprek per mail | 6 | antwoorden over Pro | middel | € 0 | werksessie | moeilijke vraag gaat naar de werksessie |
| Proef en onboarding zonder mens | 7, gratis controle zonder account | – | – | € 0 | – | lijst erin en uitkomst zonder hulp |
| Abonnement, betaling, factuur | 1 | pas bouwen na bewijs | later | % per betaling | KvK, bank, betaaldienst | testbetaling komt aan en telt pas dan mee |
| Omzet en voorspelling apart | 7 | MRR-teller die alleen echte betalingen telt | middel | € 0 | – | zonder betaling staat er € 0 |
| Klantbehoud | 5, mail per kwartaal | telling van de tweede ronde | hoog | € 0 | – | tweede ronde wordt geteld |
| Marketing en vindbaarheid | 8 | – | – | € 0 | – | dagelijkse controle van alle pagina's |
| Product verbeteren en terugdraaien | 8 | – | – | € 0 | – | verbetering zonder effect wordt teruggedraaid |
| Concurrenten volgen | 7, 11 partijen, met WARDN, Aigor en Fineaid | OnView erbij | middel | € 0 | openbare pagina's | wijziging geeft een melding |
| Regels en bedragen actueel | 8 | – | – | € 0 | officiële bronnen | bedrag wijkt af: publiceren stopt |

## De dertien vragen

1. **Wat bestaat er al?** Alles in de tabel met 5 of hoger.
2. **Wat werkt echt?** Site, rekenmotor, agents, zoekcijfers, partners ophalen, mail, AI-model in BriefBuddy.
3. **Wat is ingesteld maar niet bewezen?** Dat iemand reageert op post, dat partners iets opleveren, dat een kantoor terugkomt.
4. **Wat ontbreekt?** Betalen, een losse controleur, een klant.
5. **Welke koppelingen zijn te hergebruiken?** Alle. Zie de [koppelingen](integration-inventory.md).
6. **Wat moet beter?** Beslislogboek, Pro-doel, concurrentenlijst.
7. **Wat moet vervangen worden?** Niets.
8. **Wat kost het?** € 0 tot er betaald wordt; daarna naar schatting € 45 per maand (aanname).
9. **Welke accounts zijn nodig?** Nu geen. Later: KvK, zakelijke rekening, betaaldienst.
10. **Kortste weg naar de eerste verkoop?** Kantoor vindt de controle, doet een ronde, komt terug, legt een bedrag vast, eigenaar schrijft zich in, kantoor betaalt.
11. **Wat houdt betalen tegen?** Geen inschrijving, en geen bewijs dat iemand wil betalen.
12. **Grootste risico's?** Te weinig bezoek, ongevraagd mailen, een rekenfout. Zie het [risicoregister](risk-register.md).
13. **Kleinste zelfstandige organisatie?** Wat er nu draait, plus de losse controleur en een teller voor de tweede ronde.
