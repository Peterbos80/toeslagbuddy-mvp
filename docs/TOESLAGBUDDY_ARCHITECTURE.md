# Architectuur van ToeslagBuddy

Een statische site zonder framework. Alles wat een bezoeker invult, blijft op zijn eigen apparaat, met één uitzondering
die hieronder staat.

## In één oogopslag

```
src/ + public/  →  build.js  →  dist/  →  GitHub Pages (www.toeslagbuddy.nl)
                                             │
      browser: rekenen, brieven lezen,       ├─ Supabase: teller, berichten, beoordelingen (Edge Functions + database)
      foto lezen, Mijn Buddy, kluis          ├─ Cloudflare Workers AI: alleen je eigen verhaal bij een brief, na toestemming
                                             ├─ Brevo: herinneringen en doorgestuurde berichten
                                             └─ Daisycon: vergelijkers en partnerlinks, na een klik
GitHub Actions: testen, publiceren, bedragen bijwerken, nieuws, partners, stemopnamen, agents
```

## Mappen

| Map | Wat erin staat |
|---|---|
| `src/calc/` | alle rekenregels, brieven, Helder en de Radar; werkt in Node en in de browser |
| `src/calc/params*.js` | officiële bedragen, met bron; `params-officieel.js` wordt automatisch bijgewerkt |
| `src/site/` | teksten en opmaak van de pagina's; `css/<naam>.css` is stijl voor één pagina |
| `src/i18n/` | menu en vaste teksten, Nederlands en Engels |
| `public/js/` | wat er in de browser draait |
| `supabase/` | database (migraties) en zes Edge Functions |
| `agents/` | de agentorganisatie: elke dag via GitHub Actions, elk uur in Supabase |
| `scripts/` | ophalen van bedragen, nieuws, partners en gemeenten; controles; stem en video |
| `test/` | unittests, `test/db` (echte Postgres in het geheugen), `test/e2e` (echte browser) |
| `docs/optimalisatie/` | de punten achter de centrale backlog, als JSON |

Bij het bouwen komen `src/calc`, `src/i18n`, `src/deals`, `src/familie` en `public/js` samen in `dist/js`. Twee bestanden
mogen dus nooit dezelfde naam hebben.

## Gegevens

| Gegeven | Waar | Hoe lang |
|---|---|---|
| Antwoorden in rekenhulpen, Radar, Mijn Buddy | `localStorage` van de bezoeker | tot hij het wist |
| Tekst of foto van een brief | alleen in het geheugen van het tabblad | tot het tabblad sluit |
| Documentenkluis | versleuteld in de browser, met een eigen wachtwoord | tot de bezoeker het wist |
| Eigen verhaal bij een brief | één keer naar het AI-model, afgeschermd, na toestemming | wordt niet bewaard |
| Contactbericht | Supabase, daarna per mail naar de eigenaar | zie de privacyverklaring |
| E-mailadres voor herinneringen | alleen bij Brevo, na bevestiging | tot afmelden |
| Teller | aantallen per pagina en gebeurtenis, zonder IP-adres of cookie | zie `TOESLAGBUDDY_MEETPLAN.md` |

Database: elke tabel heeft Row Level Security, en bezoekers kunnen alleen de paar functies aanroepen die daarvoor zijn
gemaakt. `test/db/rechten.test.js` loopt alle tabellen langs. Migraties voegen alleen toe.

## Publiceren

1. Een wijziging komt op `claude/toeslagbuddy-mvp`.
2. `pages.yml` draait alle tests (unit, database, browser). Faalt er één, dan blijft de oude site staan.
3. Pas daarna wordt de site met de echte instellingen gebouwd en online gezet; elke dag om 05:15 UTC ook zonder wijziging,
   zodat datums en bedragen kloppen.

Terugzetten: de vorige samenvoeging staat als herstelpunt in de omschrijving van de commit.

## Afspraken

- Geen `.at()`, geen lookbehind en geen `await` op het hoogste niveau in browsercode; `npm run lint` bewaakt dit.
- Invoer van een bezoeker komt nooit als HTML op de pagina; `test/e2e/invoer-veilig.e2e.js` bewaakt dit.
- Alleen officiële bronnen voor bedragen en regels; het AI-model verzint geen advies en herschrijft alleen wat iemand zelf vertelt.
- Adressen verdwijnen niet; `test/behoud.test.js` vergelijkt met de nulmeting.
- Een onderdeel van een ander (vergelijker, AI) mag haperen zonder dat de pagina stukgaat.
