# Beoordeling van het ontwerp en de vaste regels (27 december 2026)

Lat: de principes waar Apple en Tesla om bekendstaan. Rust, één boodschap per blok, groot beeld, niets overbodigs.
De beoordeling is door Claude gedaan op basis van schermafbeeldingen en metingen, niet door een ontwerper van die bedrijven
en niet met echte bezoekers. Wat bezoekers ervan vinden, meten we (zie onderaan).

**Doel van de site:** een bezoeker ziet snel waar hij recht op heeft en zet de volgende stap.

## Oordeel vooraf

Sterk: lichte kleuren, duidelijke koppen, foto's van herkenbare situaties, uitkomst eerst.
Zwak: te veel dat tegelijk om aandacht vraagt. Alles had een kader, een schaduw en een eigen kleur, dus niets viel op.

| Bevinding | Ernst | Wat er is gedaan |
|---|---|---|
| Startpagina: drie startpunten door elkaar, met een zijkolom ernaast | Hoog | Eén kolom. Volgorde: Snelcheck, herken je situatie, ToeslagenRadar, hulp daarna, volledige check |
| Helder-knop lag groen over tekst en knoppen heen | Hoog | Wit, en na het scrollen of vijf tellen alleen het gezicht. Op de telefoon en de startpagina meteen klein |
| Keuzes in de Snelcheck, Radar en Mijn Buddy: pillen van ongelijke breedte | Hoog | Gelijke tegels in een raster |
| "Sla over" in Mijn Buddy leek de hoofdknop | Hoog | Neutraal grijsblauw |
| 25 lettergroottes op de startpagina, 10 tot 17 op andere pagina's | Middel | Vaste trap van acht maten |
| Zes tot acht soorten hoeken | Middel | Drie: 12, 20 en 28 pixels, plus rond voor labels |
| Gekleurde randen in geel, blauw, rood en paars zonder betekenis | Middel | Eén accentkleur. Kleur alleen nog voor goed, let op en fout |
| Kader én schaduw op elke kaart | Middel | Kaarten plat. Schaduw alleen op het invulscherm |
| Gele balk bovenaan: vijf regels op de telefoon | Middel | Twee regels, met drie directe links |
| Koppen in een verkeerde letter ("Eerstvolgend", betaaldatum) | Middel | Fout in de code hersteld |
| Partnerkaarten: drie hoge blokken onder elkaar | Laag | Tekst links, knop rechts. Het label "Partnerlink" staat er nog precies zo |
| Uitslag van een rekenhulp: de volgende stap was een klein linkje tussen zeven blokken | Hoog | Eén knop "Vraag aan in Mijn toeslagen" direct onder het bedrag, daarna de vervolgstappen. Het jaaroverzicht staat lager en de uitleg van Buddy is één regel tot je hem start |
| Pagina's met 100 tot 160 bedragen onder elkaar | Hoog | Inkomensschuif: slepen, één bedrag en een lijn. De tabellen staan volledig achter "Bekijk alle bedragen" (wens van de eigenaar, 27-12: beeldender, minder losse getallen) |
| Tekst kwam pas in beeld na scrollen | Middel | Staat er nu meteen |
| Sectiemenu liep zonder teken buiten beeld | Laag | Vervaagt aan de rand, en je huidige plek staat altijd in beeld |
| Voet: één lange kolom van bijna 3.000 pixels op de telefoon | Laag | Twee kolommen |
| Emoji naast eigen iconen | Laag | Eigen iconen |
| "€" en het bedrag op twee regels | Laag | Blijven op de hele site bij elkaar |

## Vaste regels voor alles wat erbij komt

1. **Letters:** alleen .8, .875, 1, 1.125, 1.25, 1.5, 1.8 en 2.1 rem, en `clamp()` voor grote koppen. Koppen met `--font-kop`.
2. **Hoeken:** `--radius-s`, `--radius`, `--radius-l`, of 999px voor labels.
3. **Kleur:** groen is het enige accent. Geel is "let op", rood is "fout", groen vlak is "goed". Nooit kleur als versiering.
4. **Kaarten:** een rand, geen schaduw. `--schaduw-hoog` is alleen voor het invulscherm en bij aanwijzen.
5. **Knoppen:** hoogstens één groene knop per blok. De rest is `knop-licht` of een link.
6. **Keuzes:** gelijke tegels in een raster, nooit losse pillen van ongelijke breedte.
7. **Foto's:** één per pagina, naast de titel, met één vraag en één knop. Geen tekst over AI bij de foto; die staat in de disclaimer.
8. **Geen zijkolom** op de startpagina en op pagina's met een breed invulscherm.
9. **Iconen:** `icoon()` of een masker in de stijl; geen emoji.
10. **Beweging:** tekst staat er meteen. Beweging alleen als antwoord op een tik of klik.
11. **Getallen:** één groot bedrag per blok. Hangt een bedrag af van het inkomen, gebruik dan de schuif (`src/site/inkomensschuif.js`). Een tabel met meer dan acht rijen staat ingeklapt met `inklap()`, maar wel volledig.

12. **Startpagina:** de vragen van de Snelcheck staan in het eerste scherm (getest op 1366×768, 1280×720, 390×844 en 360×740). Elk onderdeel van de site heeft één vaste plek in het verhaal; iets nieuws komt bij een stap, niet als los blok ernaast.

13. **Stem:** je hoort alleen een stem die echt klinkt, nooit een robotstem (vaste wens van de eigenaar, 27-12-2026; geldt ook voor alles wat er later bijkomt).
    - Video's en vaste zinnen spreken we vooraf in met één vaste stem (`stem.yml`, `scripts/video/stem_vox.py`). Elk fragment wordt teruggeluisterd en gemeten. Haalt het de lat niet, dan bewaren we het niet en blijft de vorige video staan.
    - Een uitkomst met bedragen van de bezoeker blijft tekst: die spreken we niet in en sturen we nergens heen.
    - De voorleesknop verschijnt alleen als het apparaat zelf een natuurlijk klinkende stem in de goede taal heeft (`src/calc/echte-stem.js`).
    - De stem is verzonnen door het model, nooit de stem van een bestaand persoon. Bij elke video staat 'computerstem'.
    - `test/stem.test.js` houdt publiceren tegen als er toch een robotstem in zit.

## Startpagina, tweede ronde (27 december, avond)

Vraag van de eigenaar: "een mooiere en strakkere beginpagina". Wat er nog niet goed was: veertien blokken in dezelfde kaartstijl,
vijf startpunten die om aandacht vroegen, geen mens in het eerste scherm en één geel gemarkeerd woord in de titel.

| Van boven naar beneden | Waarom |
|---|---|
| De vraag, een brede foto van een gezin aan de keukentafel, met de Snelcheck erop | Eén groot beeld. De check ligt waar anders de brieven liggen |
| "Je hoeft het niet alleen te doen": links de uitleg, rechts een foto met twee kaarten die door één link verbonden zijn (31 december) | Laat in één beeld zien hoe bezoeker en hulpverlener samenhangen. Vervangt het blok "Help je iemand anders?" lager op de pagina; beide wegen en de foto's zijn meegegaan |
| Vijf staande foto's: "Herken je dit?" | Zonder kader, zodat de mensen opvallen. Op de telefoon veeg je opzij |
| Eén verhaal in drie stappen, met per stap één groene knop | Radar, BriefBuddy, vaste lasten en Mijn Buddy waren losse blokken; nu zie je waarom ze er zijn |
| De volledige check op een lichtblauwe strook | Het enige grote kleurvlak op de pagina, dus vindbaar als je scrolt |
| Helder, wat er nu speelt, alle toeslagen, missie met video, zo weet je dat het klopt | Tekst op wit, weinig randen |

Er is geen functie of link weg. "Wat is er veranderd" staat ingeklapt. Op de computer is de pagina ongeveer even lang gebleven en op de telefoon ruim een tiende korter.
De kopletter is voor de hele site teruggebracht van 31 naar 17 kB, zodat de foto de pagina niet trager maakt.
Code: `src/site/thuis.js` en het blok "Startpagina" in `src/site/ontwerp.css`. Of bezoekers er meer mee doen, is nog niet gemeten.

`test/ontwerp.test.js` bewaakt regel 1, 2, 4 en 9, zodat de agents ze niet per ongeluk loslaten.

## Meten

- `foto-vraagt-actie`, `radar-afmaken` en `check-naar-partner` in `data/agents/experimenten.json` lopen door. Ze begonnen op 24 en 28 december;
  het nieuwe ontwerp kwam op 27 december. Cijfers van 24 tot en met 27 december horen dus nog bij het oude ontwerp.
- Let op bij het oordeel in maart: een verschil kan ook door het ontwerp komen, niet alleen door het onderdeel dat we testen.
