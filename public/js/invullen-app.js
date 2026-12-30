// De cliënt vult zelf in: vragen tonen, controleren, op dit apparaat versleutelen en versturen naar één kantoor.
// Er wordt niets bewaard. Zonder de juiste link gebeurt er niets.
import { leesLink, mist, naarSituatie, sluitAntwoord } from './invullen.js';
import { esc, tel } from './hulp-gedeeld.js';
import { elfproef } from './pro.js';
import { CONFIG } from './config.js';

const app = document.querySelector('[data-invullen]');
const status = app?.querySelector('[data-iv-status]'), form = app?.querySelector('form');
const zeg = (html) => { status.hidden = false; status.innerHTML = html; };
const link = leesLink(location.hash);
const ZELF = '<p><a class="knop-licht" href="/toeslagenradar/">Kijk zelf waar je recht op hebt</a></p>';

async function rpc(naam, args) {
  const r = await fetch(`${CONFIG.supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/${naam}`, { method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', headers: { apikey: CONFIG.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
  const uit = await r.json().catch(() => null);
  if (!r.ok) throw new Error(uit?.message || 'fout');
  return uit;
}
// In de demo van het CRM is er geen server: het andere tabblad luistert mee
const demo = () => new BroadcastChannel('tb-invullen');

function toon(kantoor) {
  app.querySelector('[data-iv-kantoor]').textContent = kantoor;
  status.hidden = true;
  form.hidden = false;
  const bij = () => app.querySelectorAll('[data-als]').forEach((el) => {
    const [, naam, soort, waarde] = el.dataset.als.match(/^(\w+)([=>])(\w+)$/), nu = new FormData(form).get(naam) || '';
    el.hidden = soort === '=' ? nu !== waarde : !(Number(nu) > Number(waarde));
  });
  form.addEventListener('input', (e) => { form.querySelectorAll(`[name="${e.target.name}"]`).forEach((el) => el.removeAttribute('aria-invalid')); bij(); });
  bij();
}

form?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const a = Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()])), vak = app.querySelector('[data-iv-fout]');
  vak.innerHTML = '';
  form.querySelectorAll('[aria-invalid]').forEach((el) => el.removeAttribute('aria-invalid'));
  const fouten = Object.fromEntries(mist(a));
  const lang = (a.opmerking || '').match(/\d(?:[ .-]?\d){8,}/g) || [];
  if (lang.length && lang.some((x) => elfproef(x.replace(/\D/g, '')))) fouten.opmerking = 'In je opmerking staat een burgerservicenummer. Haal het weg.';
  const eerste = Object.keys(fouten)[0];
  if (eerste) {
    vak.innerHTML = `<div class="melding" role="alert"><p>${Object.values(fouten).map(esc).join(' ')}</p></div>`;
    for (const n of Object.keys(fouten)) form.querySelectorAll(`[name="${n}"]`).forEach((el) => el.setAttribute('aria-invalid', 'true'));
    form.querySelector(`[name="${eerste}"]`)?.focus();
    return;
  }
  const knop = form.querySelector('button[type=submit]');
  knop.disabled = true;
  try {
    const inhoud = await sluitAntwoord(link, { situatie: naarSituatie(a), opmerking: (a.opmerking || '').slice(0, 1000) });
    if (link.demo) { const k = demo(); k.postMessage({ id: link.id, inhoud }); k.close(); }
    else await rpc('formulier_insturen', { p_id: link.id, p_code: link.code, p_inhoud: inhoud });
    tel('invullen-verstuurd');
    const wie = app.querySelector('[data-iv-kantoor]').textContent;
    form.remove();
    history.replaceState(null, '', location.pathname);
    zeg(`<h2 tabindex="-1" data-kop>Klaar. Je antwoorden zijn verstuurd</h2><p>${esc(wie)} kijkt nu na of je alle toeslagen krijgt. Je hoeft niets meer te doen.</p><p>Verandert er iets in je leven? Vertel het je hulpverlener.</p>${ZELF}`);
    status.querySelector('[data-kop]').focus({ preventScroll: true });
    app.scrollIntoView({ block: 'start', behavior: 'instant' });
  } catch (f) {
    knop.disabled = false;
    vak.innerHTML = `<div class="melding" role="alert"><p>${/link_ongeldig/.test(f.message) ? 'Deze link werkt niet meer. Vraag je hulpverlener om een nieuwe.' : 'Het versturen lukt nu niet. Er is niets verstuurd. Controleer je internet en probeer het opnieuw.'}</p></div>`;
  }
});

async function begin() {
  if (!link) { zeg(`<h2>Je hebt een link van je hulpverlener nodig</h2><p>Open de link uit de mail of het bericht van je hulpverlener. Werkt die niet? Kopieer dan de hele link, tot en met het laatste teken.</p>${ZELF}`); return; }
  if (link.demo) { toon('Kantoor Voorbeeld (demo)'); return; }
  try {
    if (!CONFIG.supabaseUrl) throw new Error('fout');
    toon((await rpc('formulier_openen', { p_id: link.id, p_code: link.code })).kantoor);
  } catch (e) {
    zeg(/link_ongeldig/.test(e.message)
      ? `<h2>Deze link werkt niet meer</h2><p>Een link werkt één keer en 14 dagen. Heb je hem al ingevuld? Dan is het goed. Anders vraag je je hulpverlener om een nieuwe.</p>${ZELF}`
      : '<h2>We kunnen de link nu niet openen</h2><p>Controleer je internet en vernieuw de pagina.</p>');
  }
}
if (app) begin();
