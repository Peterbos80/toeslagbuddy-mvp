// Een bezoeker laat zijn eigen hulpverlener meekijken. De mail gaat uit het mailprogramma van de
// bezoeker zelf: die ziet de hele tekst vooraf, kiest zelf aan wie, en wij zien of bewaren niets.
// Er staat niets in van wat iemand heeft ingevuld. Dat zijn ook de voorwaarden van de ACM.
import { tel } from './hulp-gedeeld.js';

export const LINK = 'https://www.toeslagbuddy.nl/hulpverleners/?ref=clientvraag';
const TEKST = `Hoi,

Wil jij met mij meekijken of mijn toeslagen kloppen?

Op ToeslagBuddy kun je dat gratis controleren. Je ziet of er een toeslag mist of te hoog is en wat er moet gebeuren:
${LINK}

Groet,`;
export const mailLink = () => `mailto:?subject=${encodeURIComponent('Wil je meekijken met mijn toeslagen?')}&body=${encodeURIComponent(TEKST)}`;
export const meekijkBlok = () => `<p class="meekijken"><strong>Helpt iemand je met je geld?</strong> Zoals een bewindvoerder, budgetcoach of het wijkteam. <a href="${mailLink()}" data-meekijken>Vraag of diegene meekijkt</a>. Er staat niets in de mail van wat je hier invulde.</p>`;

// Alleen dát iemand erop klikt, nooit aan wie
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { if (e.target.closest?.('[data-meekijken]')) tel('meekijken-mail'); });
