// Draait ín het afgeschermde venster van een vergelijker (/vergelijker/…), vóór het script
// van Daisycon. De sandbox geeft geen toegang tot opslag en cookies; de vergelijker verwacht
// die wel. Daarom een lege versie in het geheugen: alles is weg zodra het venster sluit.
(() => {
  const geheugen = () => {
    const m = new Map();
    return {
      getItem: (k) => (m.has(String(k)) ? m.get(String(k)) : null),
      setItem: (k, v) => void m.set(String(k), String(v)),
      removeItem: (k) => void m.delete(String(k)),
      clear: () => m.clear(),
      key: (i) => [...m.keys()][i] ?? null,
      get length() {
        return m.size;
      },
    };
  };
  for (const n of ['localStorage', 'sessionStorage']) Object.defineProperty(window, n, { value: geheugen(), configurable: true });
  Object.defineProperty(document, 'cookie', { get: () => '', set: () => {}, configurable: true });

  // De pagina eromheen de juiste hoogte geven (geen scrollbalk in een scrollbalk)
  const zeg = (soort) => window.parent.postMessage({ soort }, '*');
  let laatst = 0, klaar = false;
  const meld = () => {
    // Staat de vergelijker er echt? Ook als hij pas later hoogte krijgt
    if (!klaar && document.querySelector('.dc-tool')?.getBoundingClientRect().height > 40) { klaar = true; zeg('vergelijker-klaar'); }
    const h = Math.ceil(document.querySelector('main')?.getBoundingClientRect().height || 0);
    if (h && Math.abs(h - laatst) > 4) {
      laatst = h;
      window.parent.postMessage({ soort: 'vergelijker-hoogte', hoogte: h }, '*');
    }
  };
  // Alleen het script van de vergelijker zelf telt: een geblokkeerd bijscript (statistiek) maakt hem niet stuk
  addEventListener('error', (e) => e.target?.dataset?.hoofd !== undefined && zeg('vergelijker-mis'), true);
  addEventListener('DOMContentLoaded', () => {
    new ResizeObserver(meld).observe(document.querySelector('main'));
    meld();
  });
})();
