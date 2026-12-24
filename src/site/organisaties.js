// Voor organisaties (/voor-organisaties/): gratis rekenhulpen voor op de eigen website,
// met een aanvraagformulier. Wie iets aanvraagt krijgt hoogstens drie mails (agents/taken/verkoop.js).
import { formulier } from './layout.js';

const NOOT = 'Je krijgt hoogstens drie e-mails over deze aanvraag, elk met een afmeldlink.';
// Eerlijke prijsvraag: er is niets te koop. De antwoorden zijn vast, zodat we alleen kunnen tellen (agents/taken/verkoop.js)
export const BUDGET = ['Alleen als het gratis is', 'Tot € 15', '€ 15 tot € 35', 'Meer dan € 35', 'Weet ik niet'];
const prijs = ['budget', 'Wat mag een versie met jullie eigen kleuren en regelingen per maand kosten? Die is er nog niet; we willen weten of jullie hem zouden gebruiken', 'keuze', false, BUDGET];
const code = (pad, titel, hoogte) => `&lt;iframe src="https://www.toeslagbuddy.nl${pad}" title="${titel}" width="100%" height="${hoogte}" style="border:0;max-width:720px" loading="lazy"&gt;&lt;/iframe&gt;`;
const veilig = `<ul>
<li><strong>Geen account, geen cookies en geen advertenties</strong> in de rekenhulp.</li>
<li><strong>Wat bezoekers invullen, blijft op hun eigen apparaat.</strong> Jullie en wij krijgen het niet te zien.</li>
<li><strong>Officiële bedragen.</strong> We controleren ze elke dag. Verandert er iets, dan verandert de rekenhulp op jullie website vanzelf mee.</li>
<li><strong>We tellen alleen hoe vaak de rekenhulp wordt gebruikt.</strong> Per website, met alleen jullie domeinnaam. Niets over bezoekers.</li>
<li><strong>Onderaan staat een link naar ToeslagBuddy.</strong> Daar kunnen bezoekers verder rekenen en een brief laten uitleggen.</li>
</ul>`;

// Zelf installeren in WordPress: geen code plakken (wordpress/toeslagbuddy-rekenhulp)
const wordpress = `<h2 id="wordpress">Gebruik je WordPress?</h2>
<ol class="kort">
<li><a href="/download/toeslagbuddy-rekenhulp.zip" download data-plugin>Download de gratis plugin</a> (zip, 5 kB).</li>
<li>Ga in WordPress naar Plugins, kies ‘Nieuwe plugin’ en dan ‘Plugin uploaden’.</li>
<li>Zet op je pagina het blok ‘ToeslagBuddy rekenhulp’. Je kiest daar welke rekenhulp je wilt en vult voor kinderopvang jullie uurtarief in.</li>
</ol>
`;

export const organisatiePaginas = [
  {
    slug: '/voor-organisaties/',
    sectie: 'pro',
    kort: 'Voor organisaties',
    title: 'Toeslagen-rekentool voor je website: gratis voor organisaties',
    description: 'Gratis rekenhulpen voor toeslagen op de website van je gemeente, woningcorporatie, school, werkgever of kinderopvang. Eén regel code, geen cookies.',
    h1: 'Help je bezoekers aan hun toeslagen, op je eigen website',
    intro: 'Voor gemeenten, woningcorporaties, scholen, werkgevers en kinderopvang. Je plakt één regel code en bezoekers zien meteen waar ze misschien recht op hebben. Gratis.',
    body: () => `
<h2>Kies wat bij jullie past</h2>
<div class="tabel-scroll" tabindex="0" role="region" aria-label="Rekenhulpen per soort organisatie">
<table>
<thead><tr><th scope="col">Jullie zijn</th><th scope="col">Jullie bezoekers willen weten</th><th scope="col">Gebruik dit</th></tr></thead>
<tbody>
<tr><td>Kinderopvang</td><td>Wat kost de opvang mij netto per maand?</td><td><a href="/voor-organisaties/kinderopvang/">Rekenhulp met jullie eigen uurtarief</a></td></tr>
<tr><td>Woningcorporatie</td><td>Kan ik huurtoeslag krijgen?</td><td><a href="/widget/">Toeslagen-snelcheck</a></td></tr>
<tr><td>Gemeente of wijkteam</td><td>Welke hulp mis ik nog?</td><td><a href="/widget/">Toeslagen-snelcheck</a> en <a href="/regelingen-gemeente/">regelingen per gemeente</a></td></tr>
<tr><td>Mbo, hbo of universiteit</td><td>Ik word 18. Krijg ik zorgtoeslag?</td><td><a href="/widget/">Toeslagen-snelcheck</a> en <a href="/toeslagen-student/">uitleg voor studenten</a></td></tr>
<tr><td>Werkgever</td><td>Houd ik iets over van mijn loonsverhoging?</td><td><a href="/widget/">Toeslagen-snelcheck</a> en <a href="/hoger-inkomen-toeslag/">rekenhulp bij een hoger inkomen</a></td></tr>
<tr><td>Bewindvoerder of schuldhulp</td><td>Klopt het voor al mijn cliënten?</td><td><a href="/hulpverleners/">Controle per cliënt of voor je hele lijst</a></td></tr>
</tbody>
</table>
</div>

<h2>Meteen plaatsen</h2>
<p>Dit is de code van de toeslagen-snelcheck. Bezoekers beantwoorden een paar vragen en zien welke toeslagen ze misschien missen. <a href="/widget/">Bekijk eerst het voorbeeld</a>.</p>
<pre class="code-blok" tabindex="0" role="region" aria-label="Code van de toeslagen-snelcheck"><code id="org-code">${code('/widget/snelcheck/', 'Toeslagen-snelcheck van ToeslagBuddy', 640)}</code></pre>
<p><button type="button" class="knop" data-kopieer-van="org-code">Kopieer de code</button></p>

<h2>Zo werkt het</h2>
<ol class="kort">
<li>Kopieer de code hierboven. Voor de kinderopvang staat de code op <a href="/voor-organisaties/kinderopvang/">een eigen pagina</a>, met jullie uurtarief.</li>
<li>Plak de code op je website in een HTML-blok. Gebruik je WordPress? Dan is <a href="#wordpress">de plugin</a> makkelijker.</li>
<li>Klaar. De bedragen blijven vanzelf actueel.</li>
</ol>

${wordpress}
<h2>Veilig voor je bezoekers</h2>
${veilig}

<h2 id="aanvragen">Laat de code naar je mailen</h2>
<p>Handig als een collega de website beheert. Je krijgt de link en de stappen in je mailbox.</p>
${formulier('organisatie', 'Rekenhulp voor organisaties', [['organisatie', 'Organisatie', 'text', true, 'organization'], ['email', 'E-mail', 'email', true, 'email'], ['doel', 'Voor wie wil je het gebruiken?', 'text', false], ['wens', 'Wat zou het voor jullie beter maken? Bijvoorbeeld eigen kleuren of eigen regelingen', 'textarea', false], prijs], 'Mail mij de code', NOOT)}

<h2>Waarom is dit gratis?</h2>
<p>ToeslagBuddy wil dat mensen het geld krijgen waar ze recht op hebben. De website verdient aan partnerlinks en advertenties op de eigen pagina’s, niet in de rekenhulp op jullie website. <a href="/over/">Lees wie erachter zit</a>.</p>`,
    faq: [
      ['Kost de rekenhulp iets?', 'Nee. Je hebt geen account of contract nodig en je kunt hem weer weghalen wanneer je wilt.'],
      ['Kan het in onze eigen kleuren of met onze eigen regelingen?', 'Dat kan nu nog niet. Laat het weten in het formulier. Als genoeg organisaties het willen, maken we het.'],
      ['Moeten we dit in ons privacybeleid zetten?', 'De rekenhulp plaatst geen cookies en bewaart niets over je bezoekers. Hun browser maakt wel verbinding met onze website en onze database (Supabase, Frankfurt). Daar tellen we alleen de domeinnaam van jullie website en hoe vaak de rekenhulp is geopend en gebruikt. Wil je dat niet? Zet dan ?tellen=nee achter het adres in de code. Vraag bij twijfel je eigen privacymedewerker.'],
    ],
  },
  {
    slug: '/voor-organisaties/kinderopvang/',
    sectie: 'pro',
    kort: 'Rekenhulp voor kinderopvang',
    title: 'Rekentool kinderopvangtoeslag voor je eigen website (gratis)',
    description: 'Laat ouders op je eigen website uitrekenen wat jullie kinderopvang netto kost, met jullie uurtarief en de officiële bedragen. Gratis en zonder cookies.',
    h1: 'Laat ouders zien wat jullie opvang netto kost',
    intro: 'Ouders willen vooraf weten wat ze zelf betalen. Met deze gratis rekenhulp zien ze dat op je eigen website, met jullie uurtarief al ingevuld.',
    frameZelf: true,
    script: ['organisaties-app.js'],
    body: () => `
<h2>Maak de rekenhulp voor jullie opvang</h2>
<form class="rekenhulp" data-tarief-kiezer novalidate>
<div class="mb-velden">
<div class="mb-veld"><label for="tk-dag">Uurtarief dagopvang (€) <small>(optioneel)</small></label><input id="tk-dag" name="dagopvang" inputmode="decimal" autocomplete="off"></div>
<div class="mb-veld"><label for="tk-bso">Uurtarief buitenschoolse opvang (€) <small>(optioneel)</small></label><input id="tk-bso" name="bso" inputmode="decimal" autocomplete="off"></div>
</div>
<p class="subtiel" data-tarief-status role="status" aria-live="polite">Vul jullie tarief in. Het voorbeeld en de code passen zich meteen aan.</p>
</form>
<iframe class="widget-voorbeeld" id="ko-voorbeeld" src="/widget/kinderopvang/" title="Voorbeeld: rekenhulp kinderopvangtoeslag" width="100%" height="820" loading="lazy"></iframe>

<h2>Zet hem op je website</h2>
<p>Kopieer deze code en plak hem in een HTML-blok, bijvoorbeeld op de pagina met tarieven.</p>
<pre class="code-blok"><code id="ko-code">${code('/widget/kinderopvang/', 'Rekenhulp kinderopvangtoeslag van ToeslagBuddy', 820)}</code></pre>
<p><button type="button" class="knop" data-kopieer-van="ko-code">Kopieer de code</button></p>
<p>Veranderen jullie tarieven? Maak dan hier een nieuwe code en vervang de oude.</p>

${wordpress}
<h2>Wat ouders zien</h2>
<ul>
<li>wat de opvang per maand kost, hoeveel toeslag ze ongeveer krijgen en wat ze zelf betalen;</li>
<li>een melding als het uurtarief hoger is dan het maximum waarover de overheid toeslag betaalt;</li>
<li>de voorwaarden in gewone taal, met een link om de toeslag aan te vragen.</li>
</ul>
<p>De uitkomst is een indicatie. Dienst Toeslagen beslist.</p>

<h2>Veilig voor ouders</h2>
${veilig}

<h2 id="aanvragen">Laat de code naar je mailen</h2>
<p>Handig als een collega de website beheert. Je krijgt de link en de stappen in je mailbox.</p>
${formulier('organisatie-kinderopvang', 'Rekenhulp kinderopvang', [['organisatie', 'Organisatie', 'text', true, 'organization'], ['email', 'E-mail', 'email', true, 'email'], ['locaties', 'Hoeveel locaties hebben jullie?', 'text', false], ['wens', 'Wat zou de rekenhulp voor jullie beter maken?', 'textarea', false], prijs], 'Mail mij de code', NOOT)}
<p>Geen kinderopvang? Bekijk <a href="/voor-organisaties/">wat er is voor andere organisaties</a>.</p>`,
    faq: [
      ['Kost de rekenhulp iets?', 'Nee. Je hebt geen account of contract nodig en je kunt hem weer weghalen wanneer je wilt.'],
      ['Met welke bedragen rekent hij?', 'Met de officiële percentages en maximum uurprijzen van het nieuwste jaar. We controleren ze elke dag bij de Rijksoverheid.'],
      ['Zien wij wat ouders invullen?', 'Nee. De berekening gebeurt op het apparaat van de ouder. Er wordt niets verstuurd.'],
    ],
  },
  {
    slug: '/afmelden/',
    sectie: 'pro',
    kort: 'Afmelden',
    noindex: true,
    title: 'Afmelden voor e-mail aan organisaties',
    description: 'Stop de e-mails over je aanvraag voor een rekenhulp of controle.',
    h1: 'Wil je geen e-mail meer?',
    intro: 'Eén klik en je krijgt geen mail meer over je aanvraag.',
    script: ['afmelden-app.js'],
    body: () => `
<div data-afmelden>
<p><button type="button" class="knop" data-afmelden-knop>Stop de e-mails</button></p>
<p role="status" aria-live="polite" data-afmelden-status></p>
</div>
<p>Gaat het om herinneringen voor je toeslagen of zorgverzekering? Gebruik dan de link onderaan die mail.</p>`,
  },
];

// De rekenhulp zelf, los in een venster (build.js → /widget/kinderopvang/)
export const kinderopvangWidget = `<section class="rekenhulp ko-widget" data-ko hidden aria-labelledby="ko-kop">
<h1 id="ko-kop">Wat kost kinderopvang mij netto?</h1>
<form novalidate>
<div class="mb-veld"><label for="ko-inkomen">Jullie bruto inkomen samen, per jaar (€)</label><input id="ko-inkomen" name="inkomen" inputmode="decimal" autocomplete="off" aria-describedby="ko-inkomen-uitleg"><p class="subtiel" id="ko-inkomen-uitleg">Alleen? Vul dan je eigen inkomen in. Een schatting is genoeg.</p></div>
<div data-ko-kinderen></div>
<p><button type="button" class="knop-licht" data-ko-extra>Nog een kind</button></p>
<p><button type="submit" class="knop">Reken uit</button></p>
</form>
<div data-ko-uitkomst aria-live="polite"></div>
</section>
<noscript><p>Zet JavaScript aan om te rekenen.</p></noscript>`;
