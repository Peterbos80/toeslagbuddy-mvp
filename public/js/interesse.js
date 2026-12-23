// Prijsproef zonder verkoop: "Zou je hiervoor betalen?" We tellen alleen de
// gekozen knop (anoniem, via GoatCounter). Er wordt niets verkocht of bewaard.
for (const blok of document.querySelectorAll('[data-interesse]')) {
  blok.addEventListener('click', (e) => {
    const knop = e.target.closest('button[data-keuze]');
    if (!knop) return;
    try {
      if (window.goatcounter && window.goatcounter.count) window.goatcounter.count({ path: `interesse-${blok.dataset.interesse}-${knop.dataset.keuze}`, title: 'Interesse', event: true });
    } catch (err) {
      /* statistieken mogen nooit de pagina breken */
    }
    blok.querySelector('[data-interesse-vraag]').hidden = true;
    const dank = blok.querySelector('[data-interesse-dank]');
    dank.hidden = false;
    dank.focus();
  });
}
