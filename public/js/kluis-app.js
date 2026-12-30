// Documentenkluis: je belangrijke papieren versleuteld op dit apparaat.
// Wachtwoord en sleutel blijven in deze browser; de sleutel staat alleen in
// het geheugen zolang de kluis open is. Opslag in IndexedDB.
import { nieuwId } from './hulp-gedeeld.js';
import { CATEGORIEEN, MAX_BESTAND, TYPES, nieuweKluis, openKluis, versleutel, ontsleutel, versleutelJson, ontsleutelJson, wachtwoordFout, bestandFout, bewaarTot, naarKopie, vanKopie, zelfdeKluis } from './kluis.js';

const app = document.querySelector('[data-kluis]');
const DB = 'tb-kluis';
const SLOT_NA = 10 * 60 * 1000;
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const datum = (iso) => new Date(`${iso}T12:00:00`).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
const grootte = (n) => (n > 1048576 ? `${(n / 1048576).toFixed(1).replace('.', ',')} MB` : `${Math.max(1, Math.round(n / 1024))} kB`);

function db() {
  return new Promise((ok, fout) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore('meta');
      r.result.createObjectStore('docs', { keyPath: 'id' });
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fout(r.error);
  });
}
async function opslag(winkel, modus, doe) {
  const d = await db();
  try {
    return await new Promise((ok, fout) => {
      const t = d.transaction(winkel, modus);
      const uit = doe(t.objectStore(winkel));
      t.oncomplete = () => ok(uit?.result);
      t.onerror = () => fout(t.error);
      t.onabort = () => fout(t.error);
    });
  } finally {
    d.close();
  }
}
const leesMeta = () => opslag('meta', 'readonly', (s) => s.get('kluis'));
const zetMeta = (m) => opslag('meta', 'readwrite', (s) => s.put(m, 'kluis'));
const alleDocs = () => opslag('docs', 'readonly', (s) => s.getAll());
const zetDoc = (d) => opslag('docs', 'readwrite', (s) => s.put(d));
const wisDoc = (id) => opslag('docs', 'readwrite', (s) => s.delete(id));
// Leegmaken in plaats van de database verwijderen: dat laatste blijft hangen als
// de kluis nog in een ander tabblad openstaat. Pas als alles weg is, melden we dat.
const wisAlles = async () => {
  await opslag('docs', 'readwrite', (s) => s.clear());
  await opslag('meta', 'readwrite', (s) => s.clear());
};

let sleutel = null;
let meta = null;
let slot = 0;

function status(tekst, soort = 'ok') {
  const el = app.querySelector('[data-kl-status]');
  el.innerHTML = tekst ? `<p class="${soort === 'fout' ? 'melding' : 'bh-ok'}" role="${soort === 'fout' ? 'alert' : 'status'}">${tekst}</p>` : '';
}
function bezig(knop, aan, tekst) {
  if (!knop) return;
  knop.disabled = aan;
  if (aan) { knop.dataset.tekst = knop.textContent; knop.textContent = tekst; } else if (knop.dataset.tekst) knop.textContent = knop.dataset.tekst;
}
function bijActiviteit() {
  clearTimeout(slot);
  if (sleutel) slot = setTimeout(() => vergrendel('De kluis is na 10 minuten zonder activiteit vergrendeld.'), SLOT_NA);
}
async function vergrendel(bericht = 'De kluis is vergrendeld.') {
  sleutel = null;
  clearTimeout(slot);
  await toon();
  status(bericht);
}

function scherm(html) {
  app.querySelector('[data-kl-scherm]').innerHTML = html;
}

const maakHtml = `<h2 id="kl-kop" tabindex="-1">Maak je kluis</h2>
<form data-kl-maak class="bm-app" novalidate>
<div class="mb-veld"><label for="kl-w1">Kies een wachtwoord</label><input id="kl-w1" type="password" autocomplete="new-password" minlength="10" required><small>Minstens 10 tekens. Een zin van een paar woorden werkt goed.</small></div>
<div class="mb-veld"><label for="kl-w2">Herhaal het wachtwoord</label><input id="kl-w2" type="password" autocomplete="new-password" required></div>
<div class="hr-keuze"><input type="checkbox" id="kl-begrip" required><label for="kl-begrip"><strong>Ik begrijp het</strong><span>Vergeet ik mijn wachtwoord, dan kan niemand mijn documenten terughalen, ook ToeslagBuddy niet.</span></label></div>
<p><button class="knop" type="submit">Maak mijn kluis</button></p>
</form>
<p>Al een kopie van je kluis? <label class="knop-licht" style="cursor:pointer">Zet een kopie terug<input type="file" accept="application/json,.json" data-kl-terug hidden></label></p>`;

const openHtml = `<h2 id="kl-kop" tabindex="-1">Open je kluis</h2>
<form data-kl-open class="bm-app" novalidate>
<div class="mb-veld"><label for="kl-w">Wachtwoord</label><input id="kl-w" type="password" autocomplete="current-password" required></div>
<p><button class="knop" type="submit">Openen</button></p>
</form>
<details class="mb-meer"><summary>Wachtwoord vergeten?</summary>
<p>Dan kan niemand de documenten openen. Je kunt de kluis wissen en opnieuw beginnen.</p>
<p><button type="button" class="knop-stil" data-kl-wis>Wis de kluis op dit apparaat</button></p></details>`;

async function lijstHtml() {
  const docs = await alleDocs();
  const items = [];
  for (const d of docs) {
    try {
      items.push({ ...d, i: await ontsleutelJson(sleutel, d.info.iv, d.info.data) });
    } catch {
      /* hoort niet bij deze kluis */
    }
  }
  items.sort((a, b) => (a.i.categorie || '').localeCompare(b.i.categorie || '') || String(b.i.jaar || '').localeCompare(String(a.i.jaar || '')) || a.i.titel.localeCompare(b.i.titel));
  if (!items.length) return '<p class="subtiel">Nog geen documenten. Voeg je eerste toe met het formulier hierboven.</p>';
  const groepen = Object.keys(CATEGORIEEN).filter((k) => items.some((x) => x.i.categorie === k));
  return groepen.map((k) => `<h3>${CATEGORIEEN[k]}</h3><ul class="ab-lijst">${items.filter((x) => x.i.categorie === k).map((x) => {
    const tot = bewaarTot(x.i.categorie, x.i.jaar);
    return `<li><div class="ab-kop"><strong>${esc(x.i.titel)}</strong><span>${x.i.jaar ? `over ${esc(x.i.jaar)} · ` : ''}${grootte(x.i.grootte)}</span></div>${tot ? `<p class="subtiel">Bewaar tot ten minste ${datum(tot)}.</p>` : ''}<p class="mb-knoppen"><button type="button" class="knop-licht" data-kl-bekijk="${esc(x.id)}">Openen<span class="skip"> ${esc(x.i.titel)}</span></button><button type="button" class="knop-stil" data-kl-weg="${esc(x.id)}" aria-label="Verwijder ${esc(x.i.titel)}">Verwijderen</button></p></li>`;
  }).join('')}</ul>`).join('');
}

async function toonOpen() {
  const nu = new Date().getFullYear();
  scherm(`<div class="kl-balk"><h2 id="kl-kop" tabindex="-1">Je kluis is open</h2><button type="button" class="knop-licht" data-kl-slot>Vergrendel</button></div>
<form data-kl-toevoegen class="bm-app" novalidate>
<h3>Document toevoegen</h3>
<div class="mb-velden">
<div class="mb-veld"><label for="kl-bestand">Bestand (pdf of foto, tot ${MAX_BESTAND / 1048576} MB)</label><input id="kl-bestand" type="file" accept="application/pdf,image/*" required></div>
<div class="mb-veld"><label for="kl-titel">Naam</label><input id="kl-titel" maxlength="80" autocomplete="off" placeholder="bijv. Definitieve berekening zorgtoeslag"></div>
<div class="mb-veld"><label for="kl-cat">Soort</label><select id="kl-cat">${Object.entries(CATEGORIEEN).map(([k, t]) => `<option value="${k}">${t}</option>`).join('')}</select></div>
<div class="mb-veld"><label for="kl-jaar">Over welk jaar? <small>(optioneel)</small></label><input id="kl-jaar" inputmode="numeric" maxlength="4" placeholder="${nu - 1}"></div>
</div>
<p><button class="knop" type="submit">Versleutel en bewaar</button></p>
</form>
<div data-kl-lijst>${await lijstHtml()}</div>
<details class="mb-meer"><summary>Kopie maken of naar een ander apparaat</summary>
<p>De kopie is ook versleuteld: zonder je wachtwoord kan niemand hem openen. Open hem op je andere apparaat met “Zet een kopie terug”.</p>
<p class="mb-knoppen"><button type="button" class="knop-licht" data-kl-kopie>Maak een kopie</button></p></details>`);
}

async function toon() {
  meta = await leesMeta();
  if (!meta) scherm(maakHtml);
  else if (!sleutel) scherm(openHtml);
  else await toonOpen();
}

async function verversLijst() {
  const el = app.querySelector('[data-kl-lijst]');
  if (el) el.innerHTML = await lijstHtml();
}

if (app) {
  if (!window.indexedDB || !globalThis.crypto?.subtle) {
    app.querySelector('[data-kl-scherm]').innerHTML = '<p class="melding">Je browser ondersteunt de kluis niet. Probeer een recente versie van Chrome, Safari, Firefox of Edge, buiten de privémodus.</p>';
  } else {
    toon().catch(() => status('De kluis kan in deze browser niet worden geopend. In de privémodus werkt opslaan vaak niet.', 'fout'));
    ['click', 'keydown', 'input'].forEach((t) => app.addEventListener(t, bijActiviteit));
    navigator.storage?.persist?.().catch(() => {});
  }

  app.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = e.target;
    const knop = f.querySelector('button[type=submit]');
    if (f.matches('[data-kl-maak]')) {
      const w1 = f.querySelector('#kl-w1').value;
      const fout = wachtwoordFout(w1, f.querySelector('#kl-w2').value) || (!f.querySelector('#kl-begrip').checked ? 'Vink aan dat je begrijpt dat een vergeten wachtwoord niet te herstellen is.' : null);
      if (fout) { status(fout, 'fout'); return; }
      bezig(knop, true, 'Bezig met beveiligen…');
      const k = await nieuweKluis(w1);
      await zetMeta(k.meta);
      sleutel = k.sleutel;
      bijActiviteit();
      await toon();
      status('Je kluis is klaar. Voeg je eerste document toe.');
      app.querySelector('#kl-kop').focus();
      try { window.goatcounter?.count?.({ path: 'rekenhulp-kluis', title: 'Documentenkluis gemaakt', event: true }); } catch { /* meten mag niets breken */ }
      return;
    }
    if (f.matches('[data-kl-open]')) {
      const w = f.querySelector('#kl-w');
      bezig(knop, true, 'Openen…');
      const k = await openKluis(w.value, meta);
      bezig(knop, false);
      if (!k) { status('Dat wachtwoord klopt niet.', 'fout'); w.select(); w.focus(); return; }
      sleutel = k;
      bijActiviteit();
      await toon();
      status('');
      app.querySelector('#kl-kop').focus();
      return;
    }
    if (f.matches('[data-kl-toevoegen]')) {
      const bestand = f.querySelector('#kl-bestand').files[0];
      const fout = bestandFout(bestand);
      if (fout) { status(fout, 'fout'); f.querySelector('#kl-bestand').focus(); return; }
      const jaar = f.querySelector('#kl-jaar').value.trim();
      if (jaar && !/^(19|20)\d{2}$/.test(jaar)) { status('Vul het jaar in met vier cijfers, bijvoorbeeld 2025.', 'fout'); f.querySelector('#kl-jaar').focus(); return; }
      bezig(knop, true, 'Versleutelen…');
      try {
        const titel = f.querySelector('#kl-titel').value.trim() || bestand.name.replace(/\.[a-z0-9]+$/i, '');
        const info = { titel: titel.slice(0, 80), categorie: f.querySelector('#kl-cat').value, jaar, type: bestand.type || 'application/octet-stream', naam: bestand.name.slice(0, 120), grootte: bestand.size };
        const doc = { id: nieuwId(), aangemaakt: new Date().toISOString(), info: await versleutelJson(sleutel, info), inhoud: await versleutel(sleutel, new Uint8Array(await bestand.arrayBuffer())) };
        await zetDoc(doc);
        f.reset();
        await verversLijst();
        status(`${esc(info.titel)} staat versleuteld in je kluis.`);
        f.querySelector('#kl-bestand').focus();
      } catch {
        status('Opslaan lukte niet. Misschien is de opslag van je browser vol.', 'fout');
      } finally {
        bezig(knop, false);
      }
    }
  });

  app.addEventListener('change', async (e) => {
    const terug = e.target.closest('[data-kl-terug]');
    if (!terug?.files[0]) return;
    try {
      const k = vanKopie(await terug.files[0].text());
      const huidig = await leesMeta();
      if (huidig && !zelfdeKluis(huidig, k.meta)) { status('Op dit apparaat staat al een andere kluis. Wis die eerst, of zet de kopie op een ander apparaat terug.', 'fout'); return; }
      if (!huidig) await zetMeta(k.meta);
      const al = new Set((await alleDocs()).map((d) => d.id));
      for (const d of k.docs) if (!al.has(d.id)) await zetDoc(d);
      sleutel = null;
      await toon();
      status(`De kopie is teruggezet (${k.docs.length} ${k.docs.length === 1 ? 'document' : 'documenten'}). Open de kluis met het wachtwoord van die kopie.`);
      app.querySelector('#kl-kop').focus();
    } catch {
      status('Dit bestand is geen kopie van een ToeslagBuddy-kluis.', 'fout');
    } finally {
      terug.value = '';
    }
  });

  app.addEventListener('click', async (e) => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.matches('[data-kl-slot]')) { await vergrendel(); app.querySelector('#kl-kop').focus(); return; }
    if (t.matches('[data-kl-wis]')) {
      if (!window.confirm('De kluis en alle documenten op dit apparaat wissen? Dit kan niet ongedaan worden gemaakt.')) return;
      try {
        await wisAlles();
      } catch {
        status('Wissen lukt nu niet. Sluit andere tabbladen met de kluis en probeer het opnieuw.', 'fout');
        return;
      }
      sleutel = null;
      await toon();
      status('De kluis is gewist.');
      app.querySelector('#kl-kop').focus();
      return;
    }
    if (!sleutel) return;
    if (t.matches('[data-kl-bekijk]')) {
      const d = (await alleDocs()).find((x) => x.id === t.dataset.klBekijk);
      if (!d) return;
      const info = await ontsleutelJson(sleutel, d.info.iv, d.info.data);
      const bytes = await ontsleutel(sleutel, d.inhoud.iv, d.inhoud.data);
      const url = URL.createObjectURL(new Blob([bytes], { type: TYPES.includes(info.type) ? info.type : 'application/octet-stream' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = info.naam || `${info.titel}`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status(`${esc(info.titel)} is geopend als download.`);
      return;
    }
    if (t.matches('[data-kl-weg]')) {
      const d = (await alleDocs()).find((x) => x.id === t.dataset.klWeg);
      if (!d) return;
      const info = await ontsleutelJson(sleutel, d.info.iv, d.info.data);
      if (!window.confirm(`${info.titel} uit je kluis verwijderen?`)) return;
      await wisDoc(d.id);
      await verversLijst();
      status(`${esc(info.titel)} is verwijderd.`);
      app.querySelector('#kl-bestand')?.focus();
      return;
    }
    if (t.matches('[data-kl-kopie]')) {
      const tekst = naarKopie(meta, await alleDocs());
      const url = URL.createObjectURL(new Blob([tekst], { type: 'application/json' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `toeslagbuddy-kluis-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      status('Je kopie is gedownload. Bewaar hem op een veilige plek.');
    }
  });
}
