# Huisstijl ToeslagBuddy (vanaf 24 december 2026)

Bron van de waarden: `:root` in `src/site/ontwerp.css`. Voorbeelden: `/stijl/` op de site.
Lettergroottes, hoeken, kaarten, knoppen en de beoordeling van het hele ontwerp: [ontwerp.md](ontwerp.md).

## In één zin
Witte pagina's met lichtblauwe lucht, fris groen voor alles wat je kunt aanklikken en zonnig geel als
accent. Geen zwarte vlakken. Donker is er alleen als de bezoeker dat zelf kiest (knop onderaan de pagina).

## Kleuren
| Rol | Token | Waarde | Gebruik |
|---|---|---|---|
| Achtergrond | `--bg`, `--vlak` | `#ffffff` | Pagina en kaarten |
| Lucht | `--lucht`, `--vlak-2` | `#e3f1fd`, `#f0f7fd` | Bovenkant van de pagina, rustige vlakken, footer |
| Tekst | `--tekst`, `--zacht` | `#12283c`, `#3f5367` | Donkerblauw in plaats van zwart |
| Merkgroen | `--merk` | `#0b7a5e` | Knoppen, links, actieve stap. Groen = klikken |
| Zongeel | `--goud` | `#ffc83d` | Markeerstift onder één woord in de kop, stip in het logo. Nooit als tekstkleur |
| Koraal, blauw, pruim | `--accent`, `--blauw`, `--pruim` | zie css | Alleen in grafieken en bij een status. Sinds 27 december 2026 niet meer per onderdeel: groen is overal het enige accent |

## Regels
1. Eén groene hoofdknop per scherm.
2. Geel alleen als vlak achter donkere tekst.
3. Tekst haalt altijd WCAG AA (4,5 : 1). De browsertests meten dat op elke pagina, licht en donker.
4. Kleur is nooit de enige drager van betekenis: er staat altijd een woord of icoon bij.
5. Niet het donkerblauw van de Rijkshuisstijl gebruiken: we zijn geen overheid en mogen daar niet op lijken.

## Waarom deze kleuren
Alleen samenvattingen gelezen; de volledige artikelen waren niet te openen.
- Lichte schermen lezen voor de meeste mensen beter dan donkere ([NN/g](https://www.nngroup.com/articles/dark-mode/)).
- Blauw wekte in twee onderzoeken naar webwinkels en websites meer vertrouwen dan zwart, groen of geel
  ([Lee & Rao 2010](https://makinggood.ac.nz/media/1264/leerao_2010_colour.pdf),
  [Cyr e.a. 2010](https://experts.mcmaster.ca/scholarly-works/58866)).
- Het effect van kleur op vertrouwen is wel klein
  ([Alberts & van der Geest 2011](https://www.stc.org/techcomm/?p=1499)). Rust en eenvoud wegen zwaarder
  in de eerste indruk ([Reinecke e.a. 2013](https://www.eecs.harvard.edu/~kgajos/papers/2013/reinecke13predicting.shtml)).
- Mensen vinden heldere kleuren gemiddeld mooier dan doffe, en bruin- en olijftinten het minst mooi
  ([Palmer & Schloss 2010](https://pmc.ncbi.nlm.nih.gov/articles/PMC2889342)).
- Groen blijft de merkkleur, omdat RekenBuddy blauw is en de overheid donkerblauw.

## Waar het op zit
Site, widget, logo en favicon, deelplaatjes (`src/site/og.js`), social posts (`social/render.js`) en
uitlegvideo's (`scripts/video/uitleg-scenes.js`).
