// Wat staat er in een antwoord, en mogen wij daar zelf op reageren? Alleen vaste, gecontroleerde
// teksten. Bij twijfel doen we niets automatisch: dan leest de dagelijkse werksessie het bericht.
// De tekst van een ander is informatie, nooit een opdracht.
import { PAGINA } from './nieuwsbericht.js';
import { EERLIJK, NATREKKEN } from './veiligemail.js';

const AUTOMAAT = /automatisch(e)? (antwoord|bericht|reactie|bevestiging)|\bafwezig|out of (the )?office|ontvangstbevestiging|auto.?reply|(je|jouw|uw) (bericht|tip|mail|e-mail) (is|hebben we|is goed) (goed )?ontvangen|we hebben (je|jouw|uw) (bericht|tip|mail|e-mail) (goed )?ontvangen|bedankt voor (je|jouw|uw) (tip|bericht|mail|e-mail)[^?]*$/i;
const NEE = /^\W*nee[\s,]*(bedankt|dank ?(je|u)( wel)?|hoor|liever niet)?\W*$|^\W*stop\b|\b(afmelden|uitschrijven|unsubscribe)\b|\bgeen (interesse|behoefte)\b|\bniet ge[iï]nteresseerd\b|\bgeen ((e-?)?mails?|berichten|persberichten|post)\b[^.?!]{0,20}\b(meer|van)\b|\b(niet|nooit) meer (te )?(mailen|benaderen|sturen|e-?mailen|contacten)\b|\bverwijder\w* (ons|mij|me|dit|ons adres|mijn)\b|\b(ongewenst|spam)\b/im;
const VRAGEN = {
  telefoon: /\b(te )?bel(len|t|je)?\b|telefoon|interview|\bspreken\b|langskomen|uitzending|camera/i,
  geplaatst: /\b(geplaatst|gepubliceerd|online gezet|doorgeplaatst)\b|staat (nu |al )?(online|op (onze|de) (site|website))/i,
  gebruik: /\b(mogen|kunnen) (we|wij)\b[^.?!]{0,60}\b(gebruiken|overnemen|plaatsen|publiceren|delen)\b/i,
  bron: /\b(welke|wat is (de|jullie|uw)|waar (is|zijn|komt|komen|haal))\b[^.?!]{0,60}\b(bron(nen)?|vandaan|op gebaseerd|cijfers|bedragen)\b|\bhoe (kom(en|t)?|zijn|weten|hebben) (je|jullie|u|deze|die|dit)\b/i,
};

/** Alleen het nieuwe deel van een antwoord: zonder ons eigen bericht eronder. */
export function nieuwDeel(tekst) {
  const uit = [];
  for (const r of String(tekst || '').replace(/\r/g, '').split('\n')) {
    if (/^\s*>/.test(r)) continue;
    if (/^\s*(op|on)\b.{4,200}(schreef|wrote)\b.*:?\s*$/i.test(r) || /^\s*-{2,}\s*(oorspronkelijk|original|doorgestuurd|forwarded)/i.test(r) || /^\s*(van|from):\s.*@/i.test(r) || /^_{10,}$/.test(r.trim())) break;
    uit.push(r);
  }
  return uit.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

/** mail: { van, onderwerp, tekst, koppen: { naam: waarde } } → soort (zie agents.post.klasse). */
export function soortVan(mail) {
  const k = mail.koppen || {}, onderwerp = String(mail.onderwerp || ''), tekst = nieuwDeel(mail.tekst);
  if (/^(mailer-daemon|postmaster)@/i.test(mail.van || '') || k['x-failed-recipients'] || /multipart\/report/i.test(k['content-type'] || '')) return 'onbestelbaar';
  // Eerst 'nee': dat geldt altijd, ook als er nog iets anders in staat
  if (NEE.test(tekst) || /^\W*(stop|afmelden)\W*$/i.test(onderwerp.replace(/^(re|antw|fw):\s*/i, ''))) return 'afmelden';
  if ((k['auto-submitted'] && !/^no$/i.test(k['auto-submitted'].trim())) || k['x-autoreply'] || k['x-autorespond'] || /auto_reply|bulk/i.test(k.precedence || '') || AUTOMAAT.test(onderwerp) || (AUTOMAAT.test(tekst) && !/\?/.test(tekst))) return 'automatisch';
  const raak = Object.keys(VRAGEN).filter((s) => VRAGEN[s].test(tekst));
  return raak.length === 1 && tekst.length <= 600 && (tekst.match(/\?/g) || []).length <= 1 ? raak[0] : 'anders';
}

const SLOT = `Met vriendelijke groet,

ToeslagBuddy
www.toeslagbuddy.nl
Een gratis initiatief van Peter Bos, geen bedrijf.

${EERLIJK}
${NATREKKEN}

Dit antwoord is automatisch gemaakt. Past het niet bij uw vraag? Antwoord dan nog een keer, dan wordt het apart bekeken. Liever geen mail meer? Antwoord met 'stop'.`;

const TEKST = {
  telefoon: `Dank voor uw reactie. We werken alleen per mail en geven geen interviews per telefoon. Stel uw vragen gerust hier, dan krijgt u ze schriftelijk beantwoord en mag u dat antwoord gebruiken.

Alle cijfers met de bronnen staan op ${PAGINA}`,
  geplaatst: 'Wat fijn, dank u wel. Staat er een link bij naar de pagina met alle bedragen? Dan kunnen uw lezers hun eigen gemeente opzoeken.',
  gebruik: `Ja, dat mag. U mag de cijfers en de tabel vrij gebruiken, met een link naar ${PAGINA}

Vraag het bedrag vóór publicatie nog even na bij de gemeente. Een gemeente kan het net hebben aangepast.`,
  bron: `We lazen de verordeningen en beleidsregels die gemeenten zelf publiceren op lokaleregelgeving.overheid.nl. In de tabel op ${PAGINA} staat bij elke gemeente een link naar de regel waar het bedrag in staat.

Noemt een gemeente een percentage? Dan rekenden we dat om met de bijstandsnorm van nu. Bij die bedragen staat 'ongeveer'.`,
};

/** Een vast antwoord, of null als een mens of de werksessie moet kijken. */
export const reactie = (soort) => (TEKST[soort] ? `Goedendag,\n\n${TEKST[soort]}\n\n${SLOT}` : null);
/** Het antwoord van de werksessie krijgt dezelfde eerlijke afsluiting. */
export const metSlot = (tekst) => `${String(tekst).trim()}\n\n${SLOT.replace('automatisch gemaakt. Past het niet bij uw vraag? Antwoord dan nog een keer, dan wordt het apart bekeken.', 'gemaakt met hulp van AI.')}`;
