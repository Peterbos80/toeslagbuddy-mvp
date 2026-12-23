// Aanmelden voor herinneringen per e-mail. Het adres gaat via de Edge
// Function herinnering-aanmelden rechtstreeks naar Brevo (EU), dat eerst een
// bevestigingsmail stuurt. ToeslagBuddy bewaart het adres zelf niet.
import { CONFIG } from './config.js';

const form = document.querySelector('form[data-herinneringen]');
const MIN_INVULTIJD = 3000;
const FOUT = {
  email: 'Dit lijkt geen geldig e-mailadres. Controleer het en probeer het opnieuw.',
  onderwerpen: 'Kies minstens één onderwerp.',
  te_snel: 'Dat ging erg snel. Probeer het over een paar seconden opnieuw.',
  te_veel: 'Er zijn net al aanmeldingen voor dit adres verstuurd. Kijk in je mail (ook bij spam), of probeer het over een uur opnieuw.',
  offline: 'Geen verbinding. Je invoer staat er nog; probeer het opnieuw.',
  anders: 'Aanmelden lukt nu niet. Probeer het later opnieuw, of mail naar info@toeslagbuddy.nl.',
};

if (form) {
  const status = form.querySelector('[data-hr-status]');
  const knop = form.querySelector('button[type=submit]');
  const url = form.dataset.url || (CONFIG.supabaseUrl ? `${CONFIG.supabaseUrl.replace(/\/$/, '')}/functions/v1/herinnering-aanmelden` : '');
  if (!url) {
    form.querySelector('[data-hr-velden]').hidden = true;
    status.innerHTML = '<p class="melding">Herinneringen per e-mail zijn hier nog niet beschikbaar. Zet de momenten intussen in je eigen agenda via <a href="/mijn-buddy/">Mijn Buddy</a>.</p>';
  }
  let gestart = 0;
  const start = () => {
    if (!gestart) gestart = Date.now();
  };
  form.addEventListener('focusin', start);
  form.addEventListener('input', start);

  const toon = (html, rol = 'status') => {
    status.innerHTML = `<p class="${rol === 'alert' ? 'melding' : 'bh-ok'}" role="${rol}">${html}</p>`;
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!url) return;
    const email = form.elements.email;
    const onderwerpen = [...form.querySelectorAll('input[name=onderwerp]:checked')].map((x) => x.value);
    email.removeAttribute('aria-invalid');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email.value.trim())) {
      email.setAttribute('aria-invalid', 'true');
      toon(FOUT.email, 'alert');
      email.focus();
      return;
    }
    if (!onderwerpen.length) {
      toon(FOUT.onderwerpen, 'alert');
      form.querySelector('input[name=onderwerp]').focus();
      return;
    }
    start();
    knop.disabled = true;
    toon('Even geduld…');
    const wacht = gestart + MIN_INVULTIJD + 200 - Date.now();
    if (wacht > 0) await new Promise((r) => setTimeout(r, wacht));
    try {
      const r = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.value.trim(), onderwerpen, gestart_op: gestart, website: form.elements.website.value }),
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        toon(FOUT[d.fout] || FOUT.anders, 'alert');
        if (d.fout === 'email') email.focus();
        return;
      }
      form.querySelector('[data-hr-velden]').hidden = true;
      toon('<strong>Bijna klaar: kijk in je mail.</strong> We hebben je een mail gestuurd met een knop om je aanmelding te bevestigen. Pas daarna krijg je herinneringen. Niets ontvangen? Kijk ook bij spam of ongewenst.');
      status.querySelector('p').setAttribute('tabindex', '-1');
      status.querySelector('p').focus();
      try { window.goatcounter?.count?.({ path: 'herinnering-aangemeld', title: onderwerpen.join(','), event: true }); } catch { /* meten mag niets breken */ }
    } catch {
      toon(FOUT.offline, 'alert');
    } finally {
      knop.disabled = false;
    }
  });
}
