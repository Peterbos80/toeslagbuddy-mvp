// Chat met Helder op elke pagina: de knop rechtsonder opent een gesprek.
// Helder is een automatische assistent (geen mens, geen taalmodel): je kiest waar
// je hulp bij wilt, ziet wat Helder van je nodig heeft en beantwoordt één vraag
// tegelijk. Vrij typen, inspreken en een brief plakken kan ook. Er gaat niets
// naar een server en er wordt niets bewaard; sluit je de pagina, dan is het weg.
const versie = new URL(import.meta.url).searchParams.get('v') || '';

// Voorbeeldvragen die passen bij het deel van de site waar je bent
const VOORBEELDEN = {
  brieven: ['Hoe maak ik bezwaar?', 'Kan ik een betalingsregeling krijgen?', 'Wat is een definitieve berekening?'],
  deals: ['Hoe hoog is het eigen risico?', 'Wanneer kan ik overstappen van zorgverzekering?', 'Kan ik mijn energiecontract opzeggen?'],
  familie: ['Wat is de eigen bijdrage voor het verpleeghuis?', 'Kan ik zorgkosten aftrekken?', 'Welke toeslagen krijg ik met AOW?'],
  pro: ['Hoe controleer ik een cliëntenlijst?', 'Kan ik een betalingsregeling krijgen?', 'Hoe maak ik bezwaar?'],
  standaard: ['Moet ik mijn toeslag terugbetalen?', 'Wanneer wordt toeslag uitbetaald?', 'Wat is een toeslagpartner?'],
};
const sectie = () => (document.body.className.match(/\bsectie-(\w+)/) || [])[1];

let paneel = null;
let knop = null;
let helder = null;
let terug = null;

function tel(pad) {
  try { window.goatcounter?.count?.({ path: pad, title: 'Chat met Helder', event: true }); } catch { /* statistiek mag nooit iets breken */ }
}

async function maak(doel) {
  const { start } = await import(`./helder.js?v=${versie}`);
  paneel = document.createElement('section');
  paneel.className = 'chat-paneel';
  paneel.id = 'chat-paneel';
  paneel.hidden = true;
  paneel.setAttribute('role', 'dialog');
  paneel.setAttribute('aria-modal', 'false');
  paneel.setAttribute('aria-labelledby', 'chat-titel');
  paneel.innerHTML = `
<header class="chat-kop">
<img class="chat-avatar" src="/img/helder.svg" alt="" width="44" height="44">
<div><h2 id="chat-titel" class="chat-titel">Helder</h2><p class="chat-sub"><span class="chat-aan" aria-hidden="true"></span>Chatassistent, geen mens. Bewaart niets.</p></div>
<button type="button" class="chat-sluit" aria-label="Sluit de chat"><svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M18.3 5.7a1 1 0 0 0-1.4 0L12 10.6 7.1 5.7a1 1 0 1 0-1.4 1.4l4.9 4.9-4.9 4.9a1 1 0 1 0 1.4 1.4l4.9-4.9 4.9 4.9a1 1 0 0 0 1.4-1.4L13.4 12l4.9-4.9a1 1 0 0 0 0-1.4Z"/></svg></button>
</header>
<div class="chat-inhoud"><div class="helder" id="helder-chat" data-compact></div></div>`;
  const root = paneel.querySelector('#helder-chat');
  root.dataset.voorbeelden = JSON.stringify(VOORBEELDEN[sectie()] || VOORBEELDEN.standaard);
  if (doel) root.dataset.doel = doel;
  document.body.append(paneel);
  start(root);
  helder = root.helder;
  // Chat-indeling: het invoerveld staat vast onderaan, het gesprek scrolt erboven.
  // (Helder houdt zijn eigen verwijzingen naar deze elementen, dus verplaatsen kan.)
  const voet = document.createElement('div');
  voet.className = 'chat-voet';
  voet.append(root.querySelector('.hb-voorbeelden'), root.querySelector('.hb-vraag'));
  paneel.append(voet);
  // Zodra het gesprek loopt de voorbeeldvragen weg, zodat er meer ruimte is
  const gesprek = root.querySelector('.hb-gesprek');
  new MutationObserver(() => paneel.classList.toggle('chat-bezig', gesprek.children.length > 0)).observe(gesprek, { childList: true });
  // Toetsenbord open op een telefoon: het invoerveld blijft zichtbaar erboven
  const vv = window.visualViewport;
  const pas = () => {
    const vol = window.matchMedia('(max-width: 600px), (max-height: 480px)').matches;
    const toets = vol && !paneel.hidden && vv.scale < 1.05 && window.innerHeight - vv.height > 100;
    paneel.style.height = toets ? `${vv.height}px` : '';
    paneel.style.top = toets ? `${vv.offsetTop}px` : '';
    paneel.style.bottom = toets ? 'auto' : '';
  };
  if (vv) for (const e of ['resize', 'scroll']) vv.addEventListener(e, pas);
  window.addEventListener('resize', dekAf);
  paneel.querySelector('.chat-sluit').addEventListener('click', sluit);
  paneel.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); sluit(); } });
}

// Vult de chat het hele scherm, dan is de pagina erachter ook met Tab en schermlezer niet te bereiken
function dekAf() {
  const vol = !paneel.hidden && window.matchMedia('(max-width: 600px), (max-height: 480px)').matches;
  paneel.setAttribute('aria-modal', String(vol));
  for (const el of document.body.children) if (el !== paneel && !/^(SCRIPT|STYLE)$/.test(el.tagName)) el.inert = vol;
}

function open() {
  paneel.hidden = false;
  dekAf();
  knop.setAttribute('aria-expanded', 'true');
  document.documentElement.classList.add('chat-open');
  // Eerst de keuzes, niet meteen het toetsenbord van de telefoon
  if (!helder.bezig()) paneel.querySelector('.hg-doel')?.focus();
  else paneel.querySelector('textarea')?.focus();
  tel(`chat-open-${sectie() || 'site'}`);
}

function sluit() {
  paneel.hidden = true;
  knop.setAttribute('aria-expanded', 'false');
  document.documentElement.classList.remove('chat-open');
  dekAf();
  (terug?.isConnected && terug !== document.body ? terug : knop).focus();
}

/** Open of sluit de chat. `doel` is wat bij de pagina past; met `begin` start dat gesprek meteen. */
export async function wissel(k, { doel = null, begin = false, blijf = false, terug: t = null } = {}) {
  knop = k;
  if (!paneel || paneel.hidden) terug = t;
  if (!paneel) await maak(doel);
  if (paneel.hidden || begin || blijf) {
    open();
    if (begin && doel) helder.start(doel);
  } else sluit();
}
