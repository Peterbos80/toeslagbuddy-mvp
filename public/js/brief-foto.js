// BriefBuddy: een foto van je brief lezen, helemaal op het eigen apparaat. De leeshulp
// (Tesseract, open source) komt van onze eigen site en laadt pas als iemand een foto kiest.
// De foto wordt niet verstuurd en niet bewaard. Is hij niet scherp genoeg, dan zeggen we dat
// en nemen we niets over: een verkeerd bedrag of een verkeerde datum is erger dan geen.
const GENOEG = 60; // zekerheid van 0 tot 100; proef: goede en gewone foto's 79-94, slechte 21-43
const LANGSTE_ZIJDE = 3000;
const MAX_FOTOS = 4;
const MAP = new URL('../lezer/', import.meta.url).href;

/** Foto als plaatje op ware stand, niet groter dan nodig. */
async function naarCanvas(bestand) {
  let beeld;
  try {
    beeld = await createImageBitmap(bestand, { imageOrientation: 'from-image' });
  } catch {
    const url = URL.createObjectURL(bestand);
    try {
      beeld = new Image();
      beeld.src = url;
      await beeld.decode();
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const b = beeld.naturalWidth || beeld.width;
  const h = beeld.naturalHeight || beeld.height;
  const s = Math.min(1, LANGSTE_ZIJDE / Math.max(b, h));
  const doek = document.createElement('canvas');
  doek.width = Math.round(b * s);
  doek.height = Math.round(h * s);
  doek.getContext('2d').drawImage(beeld, 0, 0, doek.width, doek.height);
  if (beeld.close) beeld.close();
  return doek;
}

/**
 * Lees een of meer foto's. meld(tekst) krijgt de voortgang in gewone taal.
 * Geeft { tekst, onscherp } met onscherp = nummers van bladzijden die niet te lezen waren.
 */
export async function leesFotos(bestanden, meld = () => {}) {
  const fotos = [...bestanden].slice(0, MAX_FOTOS);
  meld('De leeshulp wordt geladen. De eerste keer is dat ongeveer 5 MB.');
  const { createWorker } = (await import(`${MAP}tesseract.esm.min.js`)).default;
  let blad = 0;
  const lezer = await createWorker('nld', 1, {
    workerPath: `${MAP}worker.min.js`,
    corePath: MAP.replace(/\/$/, ''),
    langPath: MAP.replace(/\/$/, ''),
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (m) => {
      if (m.status === 'recognizing text' && blad) meld(`BriefBuddy leest ${fotos.length > 1 ? `bladzijde ${blad}` : 'je brief'}: ${Math.round(m.progress * 100)}%`);
    },
  });
  try {
    // Methode 2 (Sauvola) kijkt per stukje papier naar licht en donker: beter bij schaduw
    await lezer.setParameters({ thresholding_method: '2', debug_file: '/dev/null' });
    const teksten = [];
    const onscherp = [];
    for (const f of fotos) {
      blad += 1;
      const { data } = await lezer.recognize(await naarCanvas(f), { rotateAuto: true });
      if (data.confidence >= GENOEG && data.text.trim().length > 40) teksten.push(data.text.trim());
      else onscherp.push(blad);
    }
    return { tekst: teksten.join('\n\n'), onscherp };
  } finally {
    await lezer.terminate();
  }
}
