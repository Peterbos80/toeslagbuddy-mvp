// 'Hielp dit je?': sterren met een korte, vrijwillige tekst. Verschijnt na een
// berekening of een brief en op /beoordelingen/. Wat je invulde in de rekenhulp
// of in een brief gaat niet mee: alleen de sterren, je tekst en je voornaam.
// Hoge en lage scores krijgen precies dezelfde vervolgstap.
import { CONFIG } from './config.js';

const SLEUTEL = 'tb-beoordeeld';
const MIN_INVULTIJD = 3000;
const STERREN = ['heel slecht', 'slecht', 'gaat wel', 'goed', 'heel goed'];
const FOUT = {
  sterren: 'Kies eerst een aantal sterren.',
  persoonsgegevens: 'Er lijkt een e-mailadres, telefoonnummer, adres of ander nummer in je tekst te staan. Haal dat weg en verstuur opnieuw.',
  link: 'Er staat een link in je tekst. Haal die weg en verstuur opnieuw.',
  te_lang: 'Je tekst is te lang. Maak hem korter dan 300 tekens.',
  te_snel: 'Dat ging erg snel. Probeer het over een paar seconden opnieuw.',
  te_veel: 'Er zijn net al veel beoordelingen verstuurd vanaf jouw internetverbinding. Probeer het over een uur opnieuw.',
  offline: 'Geen verbinding. Je tekst staat er nog; probeer het opnieuw.',
  anders: 'Versturen lukt nu niet. Je tekst staat er nog; probeer het later opnieuw.',
};
const url = CONFIG.supabaseUrl ? `${CONFIG.supabaseUrl.replace(/\/$/, '')}/functions/v1/beoordeling` : '';

const gedaan = () => {
  try {
    return JSON.parse(localStorage.getItem(SLEUTEL) || '[]');
  } catch {
    return [];
  }
};
const onthoud = (id) => {
  try {
    localStorage.setItem(SLEUTEL, JSON.stringify([...new Set([...gedaan(), id])]));
  } catch {
    /* zonder opslag vragen we het gewoon nog eens */
  }
};

const blokken = new Map();

// Eén blok per onderdeel: bij een nieuwe berekening blijft staan wat je al typte.
// Geeft null als er niets te beoordelen valt (al gedaan, of niet ingericht).
export function beoordeelBlok(id, { open = false } = {}) {
  if (blokken.has(id)) return blokken.get(id);
  if (!url || (!open && gedaan().includes(id))) return null;
  const s = document.createElement('section');
  s.className = 'beoordeel';
  s.dataset.beoordeelBlok = id;
  s.setAttribute('aria-label', 'Beoordeling');
  s.innerHTML = `<form novalidate>
<fieldset class="bo-kies"><legend>${id === 'site' ? 'Wat vind je van ToeslagBuddy?' : 'Hielp dit je?'}</legend>
<div class="bo-rij">${STERREN.map((t, i) => `<label><input type="radio" name="sterren" value="${i + 1}"><span class="bo-s" aria-hidden="true">★</span><span class="skip">${i + 1} ${i ? 'sterren' : 'ster'}, ${t}</span></label>`).join('')}<span class="bo-woord" data-bo-woord aria-hidden="true"></span></div></fieldset>
<div data-bo-meer hidden>
<div class="veld"><label for="bo-t-${id}">Wat hielp, of wat kan beter? <span class="subtiel">(mag leeg blijven)</span></label><textarea id="bo-t-${id}" name="tekst" rows="3" maxlength="300" aria-describedby="bo-h-${id}"></textarea></div>
<div class="veld smal"><label for="bo-n-${id}">Voornaam <span class="subtiel">(mag leeg blijven)</span></label><input id="bo-n-${id}" name="voornaam" maxlength="30" autocomplete="given-name"></div>
<div class="skip" aria-hidden="true"><label>Website <input name="website" tabindex="-1" autocomplete="off"></label></div>
<p class="subtiel" id="bo-h-${id}">Je sterren, tekst en voornaam komen op <a href="/beoordelingen/">onze pagina met beoordelingen</a>. Schrijf dus geen adres, nummers of bedragen op die je privé wilt houden. Je berekening of brief sturen we niet mee.</p>
<button class="knop" type="submit">Verstuur beoordeling</button>
</div>
<div data-bo-status></div>
</form>`;
  const form = s.querySelector('form');
  const status = s.querySelector('[data-bo-status]');
  const knop = s.querySelector('button');
  let gestart = 0;
  const toon = (tekst, rol) => {
    const p = document.createElement('p');
    p.className = rol === 'alert' ? 'melding' : 'subtiel';
    p.setAttribute('role', rol);
    p.textContent = tekst;
    status.replaceChildren(p);
  };
  form.addEventListener('change', (e) => {
    if (e.target.name !== 'sterren') return;
    if (!gestart) gestart = Date.now();
    s.querySelectorAll('.bo-rij label').forEach((l, i) => l.classList.toggle('aan', i < e.target.value));
    s.querySelector('[data-bo-woord]').textContent = STERREN[e.target.value - 1];
    s.querySelector('[data-bo-meer]').hidden = false;
  });
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const sterren = Number(form.elements.sterren.value);
    if (!sterren) return toon(FOUT.sterren, 'alert');
    knop.disabled = true;
    toon('Even geduld…', 'status');
    const wacht = gestart + MIN_INVULTIJD + 200 - Date.now();
    if (wacht > 0) await new Promise((r) => setTimeout(r, wacht));
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ onderdeel: id, sterren, tekst: form.elements.tekst.value, voornaam: form.elements.voornaam.value, website: form.elements.website.value, gestart_op: gestart }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        toon(FOUT[d.fout] || FOUT.anders, 'alert');
        if (['persoonsgegevens', 'link', 'te_lang'].includes(d.fout)) form.elements.tekst.focus();
        return;
      }
      onthoud(id);
      klaar(s, Boolean(form.elements.tekst.value.trim()), d.status === 'wacht');
      try { window.goatcounter?.count?.({ path: `beoordeling-${id}`, title: 'Beoordeling verstuurd', event: true }); } catch { /* meten mag niets breken */ }
    } catch {
      toon(FOUT.offline, 'alert');
    } finally {
      knop.disabled = false;
    }
  });
  blokken.set(id, s);
  return s;
}

function klaar(s, metTekst, wacht) {
  const p = document.createElement('p');
  p.tabIndex = -1;
  const sterk = document.createElement('strong');
  sterk.textContent = 'Dank je wel. ';
  p.append(sterk, !metTekst ? 'Je score telt vanaf morgen mee.' : wacht ? 'Je score telt vanaf morgen mee. Je tekst lezen we eerst even zelf.' : 'Je score en je tekst staan er morgen bij.');
  s.replaceChildren(p);
  const tp = CONFIG.trustpilot;
  if (tp) {
    const q = document.createElement('p');
    const a = Object.assign(document.createElement('a'), { href: tp, target: '_blank', rel: 'noopener', textContent: 'Schrijf hem op Trustpilot' });
    q.append('Wil je je ervaring ook op een onafhankelijke site delen? ', a, ' (opent in nieuw tabblad).');
    s.append(q);
  }
  p.focus();
}

for (const plek of document.querySelectorAll('[data-beoordeel]')) {
  const b = beoordeelBlok(plek.dataset.beoordeel, { open: 'beoordeelOpen' in plek.dataset });
  if (b) plek.replaceWith(b);
}
