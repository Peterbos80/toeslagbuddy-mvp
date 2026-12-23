// Rekenhulp vrijwillig eigen risico: premiekorting tegen extra risico.
import { eigenRisico, VERPLICHT } from './eigenrisico.js';
import { euro } from './toeslagen.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bedrag = (n) => euro(n, Number.isInteger(n) ? 0 : 2);
const form = document.querySelector('[data-eigen-risico]');

function reken() {
  const uit = form.querySelector('[data-er-uitkomst]');
  const r = eigenRisico({ zorgkosten: form.kosten.value, extra: Number(form.extra.value), kortingPerMaand: form.korting.value });
  if (r.fout) {
    uit.innerHTML = `<p class="melding" role="alert">${esc(r.fout)}</p>`;
    return;
  }
  const oordeel = r.voordeel
    ? `<p class="er-oordeel winst"><strong>Bij ${bedrag(r.zorgkosten)} zorgkosten win je ${bedrag(-r.verschil)}</strong> met € ${r.extra} vrijwillig eigen risico.</p>`
    : r.verschil === 0
      ? `<p class="er-oordeel"><strong>Bij ${bedrag(r.zorgkosten)} zorgkosten speel je quitte.</strong></p>`
      : `<p class="er-oordeel verlies"><strong>Bij ${bedrag(r.zorgkosten)} zorgkosten kost het je ${bedrag(r.verschil)} extra</strong> met € ${r.extra} vrijwillig eigen risico.</p>`;
  uit.innerHTML = `<div class="er-uit">${oordeel}
<ul>
<li>Premiekorting per jaar: <strong>${bedrag(r.korting)}</strong></li>
<li>Je wint zolang je zorgkosten onder <strong>${bedrag(r.omslagpunt)}</strong> blijven.</li>
<li>Meeste winst: <strong>${bedrag(r.maxWinst)}</strong> (als je geen zorg nodig hebt). Meeste verlies: <strong>${bedrag(r.maxVerlies)}</strong>.</li>
<li>In het slechtste geval betaal je <strong>${bedrag(r.maxBetalen)}</strong> eigen risico in één jaar, in plaats van ${bedrag(VERPLICHT)}.</li>
</ul>
<p class="subtiel">Kun je ${bedrag(r.maxBetalen)} niet in één keer missen? Kies dan geen vrijwillig eigen risico.</p></div>`;
}

if (form) {
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    reken();
  });
  form.addEventListener('click', (e) => {
    const k = e.target.closest('[data-kosten]');
    if (!k) return;
    form.kosten.value = k.dataset.kosten;
    if (form.korting.value) reken();
    else form.korting.focus();
  });
  form.addEventListener('change', (e) => {
    if (e.target.name === 'extra' && form.korting.value) reken();
  });
}
