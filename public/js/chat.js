// Chat met Helder op elke pagina: een knop rechtsonder opent een gesprek.
// Helder is automatisch (geen mens, geen taalmodel): antwoorden uit de
// gecontroleerde teksten van de site met bron, berekeningen met de rekenmotor
// en uitleg van geplakte brieven. Er gaat niets naar een server en er wordt
// niets bewaard; sluit je de pagina, dan is het gesprek weg.
const versie = new URL(import.meta.url).searchParams.get('v') || '';

// Voorbeeldvragen die passen bij het deel van de site waar je bent
const VOORBEELDEN = {
  brieven: ['Ik heb een brief van Toeslagen gekregen', 'Hoe maak ik bezwaar?', 'Kan ik een betalingsregeling krijgen?'],
  deals: ['Hoe hoog is het eigen risico?', 'Wanneer kan ik overstappen van zorgverzekering?', 'Kan ik mijn energiecontract opzeggen?'],
  familie: ['Wat is de eigen bijdrage voor het verpleeghuis?', 'Kan ik zorgkosten aftrekken?', 'Welke toeslagen krijg ik met AOW?'],
  pro: ['Hoe controleer ik een cliëntenlijst?', 'Kan ik een betalingsregeling krijgen?', 'Hoe maak ik bezwaar?'],
  standaard: ['Ik verdien € 2.200 per maand en betaal € 800 huur', 'Moet ik mijn toeslag terugbetalen?', 'Ik heb een brief van Toeslagen gekregen'],
};
const sectie = () => (document.body.className.match(/\bsectie-(\w+)/) || [])[1];

let paneel = null;
let knop = null;

function tel(pad) {
  try { window.goatcounter?.count?.({ path: pad, title: 'Chat met Helder', event: true }); } catch { /* statistiek mag nooit iets breken */ }
}

async function maak() {
  const { start } = await import(`./helder.js?v=${versie}`);
  paneel = document.createElement('section');
  paneel.className = 'chat-paneel';
  paneel.id = 'chat-paneel';
  paneel.hidden = true;
  paneel.setAttribute('role', 'dialog');
  paneel.setAttribute('aria-modal', 'false');
  paneel.setAttribute('aria-labelledby', 'chat-titel');
  const vragen = VOORBEELDEN[sectie()] || VOORBEELDEN.standaard;
  paneel.innerHTML = `
<header class="chat-kop">
<span class="chat-avatar" aria-hidden="true">H</span>
<div><h2 id="chat-titel" class="chat-titel">Helder</h2><p class="chat-sub">Automatische hulp, geen mens. Bewaart niets.</p></div>
<button type="button" class="chat-sluit" aria-label="Sluit de chat"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 1 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4Z"/></svg></button>
</header>
<div class="chat-inhoud">
<div class="hb-bericht hb-helder chat-welkom"><p>Hoi! Ik ben Helder. Je kunt:</p>
<ul><li>een vraag stellen over toeslagen, brieven of vaste lasten;</li><li>je situatie vertellen, dan reken ik uit waar je recht op hebt;</li><li>de tekst van een brief plakken, dan zeg ik wat je moet doen en vóór wanneer.</li></ul></div>
<div class="helder" id="helder-chat" data-compact></div>
</div>`;
  const root = paneel.querySelector('#helder-chat');
  root.dataset.voorbeelden = JSON.stringify(vragen);
  document.body.append(paneel);
  start(root);
  // Chat-indeling: het invoerveld staat vast onderaan, het gesprek scrolt erboven.
  // (Helder houdt zijn eigen verwijzingen naar deze elementen, dus verplaatsen kan.)
  const voet = document.createElement('div');
  voet.className = 'chat-voet';
  voet.append(root.querySelector('.hb-voorbeelden'), root.querySelector('form'));
  paneel.append(voet);
  paneel.querySelector('.chat-welkom').append(root.querySelector('.hb-melding'));
  // Na de eerste vraag de voorbeeldvragen weg, zodat er meer ruimte is voor het gesprek
  const gesprek = root.querySelector('.hb-gesprek');
  new MutationObserver(() => paneel.classList.toggle('chat-bezig', gesprek.children.length > 0)).observe(gesprek, { childList: true });
  paneel.querySelector('.chat-sluit').addEventListener('click', sluit);
  paneel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); sluit(); } });
}

function open() {
  paneel.hidden = false;
  knop.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('chat-open');
  paneel.querySelector('textarea')?.focus();
  tel(`chat-open-${sectie() || 'site'}`);
}

function sluit() {
  paneel.hidden = true;
  knop.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('chat-open');
  knop.focus();
}

export async function wissel(k) {
  knop = k;
  if (!paneel) await maak();
  if (paneel.hidden) open();
  else sluit();
}
