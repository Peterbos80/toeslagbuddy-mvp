// BriefBuddy is één hulp in drie stappen. Deze onderdelen staan op elke pagina die over
// brieven gaat, zodat naam, volgorde en links overal gelijk zijn (test/briefbuddy-site.test.js).
import { existsSync } from 'node:fs';
import config from '../../site.config.js';
import { icoon } from './layout.js';

// Zijbalk bij een brief: wie hier komt, zoekt hulp bij een brief en geen rekenhulp
export const BRIEF_LINKS = [
  ['/brief-uitleggen/', 'Laat je brief uitleggen'],
  ['/brief-maken/', 'Maak je antwoord'],
  ['/brief-van-toeslagen/', 'Brief van Dienst Toeslagen'],
  ['/toeslag-terugbetalen/', 'Toeslag terugbetalen'],
  ['/brief-incassobureau/', 'Brief van een incassobureau'],
  ['/brief-deurwaarder/', 'Brief van een deurwaarder'],
  ['/achterstand-zorgverzekering/', 'Achterstand zorgverzekering'],
  ['/bezwaar-woz-waarde/', 'Bezwaar tegen je WOZ-waarde'],
];
export const BB_PAGINAS = { '/brief-uitleggen/': 1, '/brief-van-toeslagen/': 1, '/brief-maken/': 2 };
const STAPPEN = [
  ['/brief-uitleggen/', 'Begrijp je brief', 'Van wie, wat en vóór wanneer'],
  ['/brief-maken/', 'Maak je antwoord', 'Bezwaar, betalingsregeling of uitleg vragen'],
  ['/brief-maken/#versturen', 'Verstuur op tijd', 'Met de datum in je agenda'],
];

export const bbStappen = (nu) => `<nav class="stappenbalk bb-balk" aria-label="BriefBuddy in drie stappen">
<p class="sb-kop"><strong>BriefBuddy</strong> helpt je van brief naar antwoord</p>
<ol>${STAPPEN.map(([url, kop, tekst], i) => `<li class="sb-stap${i + 1 === nu ? ' nu' : ''}"><a href="${url}"${i + 1 === nu ? ' aria-current="step"' : ''}><span class="sb-nr">${i + 1}</span><span><strong>${kop}</strong><small>${tekst}</small></span></a></li>`).join('')}</ol>
</nav>`;

/** Verwijzing naar BriefBuddy op andere pagina's. van/wat: codes uit src/calc/briefbuddy.js */
export function briefBuddyBlok({ kop = 'Brief gekregen?', tekst = 'BriefBuddy legt je brief uit en maakt daarna je antwoord. Gratis en zonder account.', van = '', wat = '', maak = 'Maak je antwoord' } = {}) {
  const q = new URLSearchParams(Object.entries({ van, wat }).filter(([, v]) => v)).toString();
  return `<div class="bb-blok"><span class="o-ico">${icoon('brief')}</span><div><p class="bb-kop"><strong>${kop}</strong></p><p>${tekst}</p>
<p class="mb-knoppen"><a class="knop" href="/brief-uitleggen/">Laat je brief uitleggen</a> <a class="knop-licht" href="/brief-maken/${q ? `?${q.replace(/&/g, '&amp;')}` : ''}">${maak}</a></p></div></div>`;
}

// Kan BriefBuddy een foto lezen? Alleen als de leeshulp is geïnstalleerd (npm ci)
export const metFotoLezer = () => existsSync(new URL('../../node_modules/tesseract.js/dist/worker.min.js', import.meta.url));

// Uitleg over het AI-model; staat alleen op de site als het model echt gekoppeld is
export const metAi = () => Boolean(config.briefAi && config.pro.supabaseUrl);
export const aiUitleg = () => (metAi() ? `
<h2 id="ai">AI schrijft je verhaal netjes op</h2>
<p>Vertel in je eigen woorden wat er aan de hand is. Spelfouten zijn geen probleem. Tik daarna op <strong>Laat AI dit netjes opschrijven</strong>.</p>
<ul class="vinkjes">
<li><strong>Alleen jouw feiten.</strong> Schrijft het model iets op wat je niet hebt verteld, zoals een ander bedrag, een datum of een wetsartikel? Dan keuren we het af en blijft je eigen tekst staan.</li>
<li><strong>De regels komen niet van AI.</strong> De termijnen, adressen en vaste zinnen in je brief zijn door ons gecontroleerd bij de overheid en de ACM.</li>
<li><strong>Je gegevens gaan er eerst uit.</strong> Je naam, adres, telefoonnummer en nummers halen we op je eigen apparaat weg. Dat lukt bijna altijd. Daarom zie je eerst precies wat we versturen, en kies je dan pas.</li>
<li><strong>Jij hebt het laatste woord.</strong> Lees de brief na en pas hem aan. Jij ondertekent hem.</li>
</ul>` : '');
