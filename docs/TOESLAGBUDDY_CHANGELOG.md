# Wijzigingen in de optimalisatie van 2027

_Gemaakt met `node scripts/backlog.js` uit `docs/optimalisatie/*.json`. Pas de lijsten aan, niet dit bestand._

## inhoud: bedragen, grenzen en rekenregels

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Vermogensgrens huurtoeslag geldt per persoon; meldingen bij de uitkomst. | Mensen met een huisgenoot kregen ten onrechte te horen dat ze recht hebben. | src/calc/toeslagen.js, public/js/app.js, src/i18n/nl.js, src/i18n/en.js | ca928e1 |
| Uitleg toeslagpartner in formulieren verbeterd. | Verkeerd invullen leidt tot terugbetalen of te weinig toeslag. | src/i18n/nl.js, src/i18n/en.js | ca928e1 |
| Volledige tabel kinderopvangtoeslag 2026, officiële inkomensgrenzen zorgtoeslag 2027, rekenjaar voor zzp en snelcheck. | Uitkomsten gelijk aan de bron. | src/calc/params.js, src/calc/zzp.js, src/calc/snelcheck-motor.js, src/site/tabellen.js | ca928e1 |
| Teksten in Nederlands en Engels verbeterd en klaar voor 1 januari 2027. | Tegenspraak en verouderde zinnen. | src/site/pages.js, src/site/pages-en.js, src/site/juridisch.js | ca928e1 |
| Feitentabel en een zzp-test die niet meer van de datum afhangt. | Naslag; de test zou op 1 januari 2027 zijn mislukt. | docs/optimalisatie/feiten-toeslagen.md, test/pro-zzp.test.js | 9b40abf |

## Planning van de masterprompt

| Wat | Waarom | Bestanden | Commit |
|---|---|---|---|
| Twee ingangen boven de Snelcheck en een blok Zo werkt het | Een nieuwe bezoeker ziet meteen het doel, waar hij moet zijn en hoe het werkt | build.js, src/site/thuis.js, src/site/ontwerp.css, src/site/pages.js | f66058e |
| Menu met namen die zeggen wat je er doet, hulpverleners apart | Productnamen zeggen een nieuwe bezoeker niets | src/i18n/nl.js, src/site/layout.js | f66058e |
| Drie stappen heten nu drie manieren om meer over te houden | Het zijn soorten hulp, geen volgorde | src/site/stappen.js, src/site/thuis.js, src/site/familie-pages.js | f66058e |
| Nulmeting en test op behoud | Niets mag stil verdwijnen | scripts/nulmeting.js, test/behoud.test.js | c9a500a |

