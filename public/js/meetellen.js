// Op de privacypagina: zelf kiezen of dit apparaat meetelt in onze aantallen.
// De link /privacy/#niet-meetellen zet het tellen meteen uit.
import { teltNiet, zetMeetellen } from './teller.js';

const vak = document.querySelector('[data-meetellen]');
if (vak) {
  const en = document.documentElement.lang === 'en', meld = vak.querySelector('[role=status]'), knop = vak.querySelector('button');
  const T = en
    ? { uit: 'This device is not counted.', aan: 'This device is counted.', zetUit: 'Do not count this device', zetAan: 'Count this device again', fout: 'Your browser does not allow us to remember this choice.' }
    : { uit: 'Dit apparaat telt niet mee.', aan: 'Dit apparaat telt mee.', zetUit: 'Tel dit apparaat niet mee', zetAan: 'Tel dit apparaat weer mee', fout: 'Je browser laat niet toe dat we deze keuze onthouden.' };
  const toon = (gelukt = true) => { const uit = teltNiet(); meld.innerHTML = `<strong>${gelukt ? (uit ? T.uit : T.aan) : T.fout}</strong>`; knop.textContent = uit ? T.zetAan : T.zetUit; };
  toon(location.hash === '#niet-meetellen' ? zetMeetellen(false) : true);
  vak.hidden = false;
  if (location.hash === '#niet-meetellen') (document.fonts?.ready || Promise.resolve()).then(() => vak.scrollIntoView({ block: 'center', behavior: 'instant' }));
  knop.addEventListener('click', () => toon(zetMeetellen(teltNiet())));
}
