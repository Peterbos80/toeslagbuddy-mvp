# Het CRM

Het CRM op `/crm/` is [Atomic CRM](https://github.com/marmelab/atomic-crm) (open source, MIT) met een eigen laag erover. De versie staat vast in `bron.json`; we passen het pakket niet aan in een eigen kopie.

- `laag/`: onze bestanden, zoals Nederlands (`nl.ts`), inloggen (`inlog.ts`), de controle per cliënt (`Toeslagen.tsx`) en de verzonnen cliënten (`gegevens.ts`).
- `vite.config.ts`: welke bestanden van Atomic CRM worden vervangen, en welke regels worden aangepast. Past een regel niet meer, dan stopt de bouw.
- De rekenregels komen van de site zelf (`/js/pro.js`). Nieuwe bedragen werken dus meteen, zonder opnieuw te bouwen.

## Bouwen

```
node scripts/crm-bouwen.js [werkmap]
```

Het resultaat komt in `public/crm/` en gaat mee in git. `test/crm.test.js` controleert of het klopt met deze map.

## Wat er bewust uit is

Het origineel meldt gebruik aan de maker en vraagt afbeeldingen op met het e-mailadres van een cliënt. Dat halen we er bij de bouw uit. De pagina mag van de browser met geen enkele andere website praten (`index.html`, Content-Security-Policy).

## Nu en straks

Nu: een demo. Inloggen met `test` en `test`, verzonnen cliënten, niets wordt bewaard. Een burgerservicenummer wordt geweigerd.

Voordat er echte cliënten in mogen: een eigen afgeschermde omgeving per kantoor, inloggen met een tweede stap, een logboek van wie wat bekeek, verwijderen op verzoek, een plan bij een datalek en een ondertekende verwerkersovereenkomst.
