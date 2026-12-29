// De AI-knop van BriefBuddy: zet iemands eigen verhaal om in nette brieftekst.
// Volgorde: afschermen op het apparaat → laten zien wat er weggaat → versturen na een
// klik → controleren op verzonnen feiten → gegevens terugzetten → iemand leest het na.
// Zonder server of zonder sleutel blijft de knop weg; de brief werkt altijd ook zonder AI.
import { CONFIG } from './config.js';
import { schermAf, zetTerug, keur, ONTBREEKT, MIN_VERHAAL, MAX_VERHAAL, weggelaten } from './brief-ai.js';
import { esc, tel } from './hulp-gedeeld.js';

const eind = (url) => url || (CONFIG.briefAi && CONFIG.supabaseUrl ? `${CONFIG.supabaseUrl.replace(/\/$/, '')}/functions/v1/brief-ai` : '');
const WACHT = 60000; // de server probeert twee modellen van elk hoogstens 20 seconden
const beschikbaar = new Map();
function isAan(url) {
  if (!url) return Promise.resolve(false);
  if (!beschikbaar.has(url)) beschikbaar.set(url, fetch(url).then((r) => (r.ok ? r.json() : {})).then((d) => d.ai === true).catch(() => false));
  return beschikbaar.get(url);
}

const FOUT = {
  op: 'De gratis AI-hulp van vandaag is op. Je eigen tekst staat gewoon in de brief. Morgen kan het weer.',
  te_veel: 'Je hebt de AI-hulp het afgelopen uur vaak gebruikt. Je eigen tekst staat gewoon in de brief.',
  keur: 'Het AI-model schreef iets op wat niet precies in jouw verhaal staat. Daarom gebruiken we het niet. Je eigen tekst blijft in de brief staan.',
  persoonsgegevens: 'Er stond nog een nummer of adres in je verhaal. Daarom is het niet naar het AI-model gegaan en niet bewaard. Haal het weg en probeer het opnieuw.',
  storing: 'De AI-hulp werkt nu even niet. Je eigen tekst staat gewoon in de brief.',
};

/** plek: leeg vak onder het tekstveld. gegevens(): { van, doel, eigen: [naam, adres] }. klaar(): de brief bijwerken. */
export async function zetAi(plek, { url, vak, gegevens, klaar }) {
  const adres = eind(url);
  if (!(await isAan(adres)) || !plek.isConnected) return;
  const gestart = Date.now();
  let eigenTekst = null;
  const rust = (melding = '') => {
    plek.innerHTML = `<p class="mb-knoppen"><button type="button" class="knop-licht ai-knop" data-ai-start>Laat AI dit netjes opschrijven</button></p><p class="subtiel" data-ai-melding role="status">${melding || 'Gratis. Gebruikt alleen wat jij vertelt. Jij leest het na en ondertekent.'}</p>`;
  };
  rust();

  const versturen = async (af) => {
    const { van, doel } = gegevens();
    plek.innerHTML = '<p class="ai-bezig" role="status">Het AI-model schrijft je verhaal netjes op. Dit duurt een paar seconden…</p>';
    let code = 'storing';
    // 'verhuurder' kent de server pas na de volgende installatie van de functie; 'bedrijf' geeft dezelfde alinea
    // Geen antwoord? Dan niet blijven wachten: je eigen tekst staat er gewoon nog
    const stop = new AbortController();
    const klok = setTimeout(() => stop.abort(), WACHT);
    try {
      const r = await fetch(adres, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ verhaal: af.tekst, van: van === 'verhuurder' ? 'bedrijf' : van, doel, gestart_op: gestart, website: '' }), signal: stop.signal }).finally(() => clearTimeout(klok));
      const d = await r.json().catch(() => ({}));
      if (r.ok) {
        // Dezelfde controle nog een keer hier: wat we tonen, is altijd getoetst aan het verhaal
        const uit = keur(af.tekst, d, af.terug);
        if (!uit.fout) {
          eigenTekst = vak.value;
          vak.value = zetTerug(uit.tekst, af.terug);
          klaar();
          tel('briefbuddy-ai-gebruikt', 'BriefBuddy AI');
          const kwijt = weggelaten(eigenTekst, `${vak.value} ${document.querySelector('[data-bm-tekst]')?.innerText || ''}`);
          plek.innerHTML = `<div class="ai-klaar"><p tabindex="-1" data-ai-kop><strong>Geschreven met hulp van AI. Lees het na: klopt elk woord?</strong> Jij ondertekent de brief. Je kunt de tekst hierboven nog aanpassen.</p>
${kwijt.length ? `<p data-ai-kwijt>Dit stond wel in jouw verhaal, maar niet in de brief: <strong>${kwijt.map(esc).join(', ')}</strong>. Is het belangrijk? Voeg het toe.</p>` : ''}
${uit.ontbreekt.length ? `<p>Je brief wordt sterker als je dit toevoegt:</p><ul>${uit.ontbreekt.map((c) => `<li>${esc(ONTBREEKT[c])}</li>`).join('')}</ul>` : ''}
<p class="mb-knoppen"><button type="button" class="knop-licht" data-ai-terug>Zet mijn eigen tekst terug</button></p></div>`;
          plek.querySelector('[data-ai-kop]').focus();
          return;
        }
        code = 'keur';
      } else if (FOUT[d.fout]) code = d.fout;
    } catch { /* netwerk weg: storing */ }
    tel(`briefbuddy-ai-${code}`, 'BriefBuddy AI');
    rust(FOUT[code]);
  };

  plek.addEventListener('click', (ev) => {
    const knop = ev.target.closest('button');
    if (!knop) return;
    if (knop.matches('[data-ai-start]')) {
      const verhaal = vak.value.trim();
      if (verhaal.length < MIN_VERHAAL || verhaal.length > MAX_VERHAAL) {
        rust(verhaal.length < MIN_VERHAAL ? 'Vertel eerst in een paar zinnen wat er aan de hand is.' : `Je verhaal is te lang. Houd het op ${MAX_VERHAAL} tekens.`);
        vak.focus();
        return;
      }
      const af = schermAf(verhaal, gegevens().eigen);
      plek.innerHTML = `<div class="ai-vraag"><p tabindex="-1" data-ai-kop><strong>Dit sturen we één keer naar het AI-model:</strong></p>
<blockquote>${esc(af.tekst).replace(/⟦([a-z]+)\d+⟧/g, '<mark>[$1]</mark>')}</blockquote>
<p>${Object.keys(af.terug).length ? 'De gemarkeerde gegevens hebben we er op je apparaat uitgehaald. Ze komen daarna terug in je brief. ' : ''}<strong>Kijk het zelf na:</strong> we herkennen niet elke naam of elk adres. Staat er nog iets in wat je niet wilt delen, zoals een naam of iets over je gezondheid? Kies ‘Nee’ en haal het weg. De tekst wordt niet bewaard en niet gebruikt om AI te trainen. <a href="/privacy/#ai">Hoe zit dat?</a></p>
<p class="mb-knoppen"><button type="button" class="knop" data-ai-stuur>Ja, verstuur</button> <button type="button" class="knop-licht" data-ai-niet>Nee, zonder AI</button></p></div>`;
      plek.querySelector('[data-ai-kop]').focus();
      plek.querySelector('[data-ai-stuur]').addEventListener('click', () => versturen(af), { once: true });
    } else if (knop.matches('[data-ai-niet]')) {
      rust();
      plek.querySelector('[data-ai-start]').focus();
    } else if (knop.matches('[data-ai-terug]')) {
      vak.value = eigenTekst ?? vak.value;
      klaar();
      tel('briefbuddy-ai-terug', 'BriefBuddy AI');
      rust('Je eigen tekst staat weer in de brief.');
      vak.focus();
    }
  });
}
