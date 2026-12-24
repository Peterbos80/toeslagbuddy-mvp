// /afmelden/#code: stopt de mails aan een organisatie. Pas na een klik, zodat een
// mailscanner die de link opent niemand per ongeluk afmeldt.
import { CONFIG } from './config.js';

const knop = document.querySelector('[data-afmelden-knop]'), status = document.querySelector('[data-afmelden-status]');
const code = location.hash.slice(1);
const mail = 'Lukt het niet? Mail dan naar info@toeslagbuddy.nl, dan stoppen we het voor je.';
if (!/^[0-9a-f-]{36}$/.test(code)) {
  knop.hidden = true;
  status.textContent = `Deze link is niet compleet. Open hem opnieuw vanuit de mail. ${mail}`;
}
knop.addEventListener('click', async () => {
  knop.disabled = true;
  status.textContent = 'Even geduld…';
  try {
    const r = await fetch(`${CONFIG.supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/mail_afmelden`, { method: 'POST', headers: { apikey: CONFIG.supabaseAnonKey, 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) });
    if (!r.ok || (await r.json()) !== true) throw new Error();
    knop.hidden = true;
    status.textContent = 'Gelukt. Je krijgt geen e-mail meer over je aanvraag.';
  } catch {
    knop.disabled = false;
    status.textContent = mail;
  }
});
