// BriefBuddy en CRM: een foto of pdf van een brief lezen, helemaal op het eigen apparaat. De leeshulpen
// (Tesseract en Pdf.js, open source) komen van onze eigen site en laden pas als iemand een bestand kiest.
// Het bestand wordt niet verstuurd en niet bewaard. Is hij niet scherp genoeg, dan zeggen we dat
// en nemen we niets over: een verkeerd bedrag of een verkeerde datum is erger dan geen.
const GENOEG = 60; // zekerheid van 0 tot 100; proef: goede en gewone foto's 79-94, slechte 21-43
const LANGSTE_ZIJDE = 3000;
const MAX_FOTOS = 4;
const MAX_PDF = 8; // bladzijden per pdf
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

const isPdf = (f) => f.type === 'application/pdf' || /\.pdf$/i.test(f.name || '');
/** Staat er echte tekst in de pdf? Bij een scan is die leeg, en soms staan er alleen vreemde tekens. */
function leesbaar(tekst) {
  const kaal = tekst.replace(/\s/g, '');
  return kaal.length > 40 && kaal.replace(/[^\p{L}\p{N}.,:;€%()/@'’"“”+&!?*–-]/gu, '').length > kaal.length * 0.9;
}
/** Bladzijden van een pdf: meestal zit de tekst erin. Bij een scan maken we er plaatjes van voor de leeshulp. */
async function vanPdf(bestand, meld) {
  meld('De pdf wordt geopend.');
  const pdfjs = await import(`${MAP}pdf.min.js`);
  pdfjs.GlobalWorkerOptions.workerSrc = `${MAP}pdf.worker.min.js`;
  const taak = pdfjs.getDocument({ data: new Uint8Array(await bestand.arrayBuffer()), wasmUrl: MAP, verbosity: 0 });
  try {
    const doc = await taak.promise, uit = [];
    for (let nr = 1; nr <= Math.min(doc.numPages, MAX_PDF); nr++) {
      const p = await doc.getPage(nr), { items } = await p.getTextContent();
      const tekst = items.map((x) => (x.str || '') + (x.hasEOL ? '\n' : '')).join('').trim();
      if (leesbaar(tekst)) { uit.push({ tekst }); continue; }
      const maat = p.getViewport({ scale: 1 }), viewport = p.getViewport({ scale: 2400 / Math.max(maat.width, maat.height) }), doek = document.createElement('canvas');
      doek.width = Math.round(viewport.width);
      doek.height = Math.round(viewport.height);
      await p.render({ canvas: doek, viewport }).promise;
      uit.push({ doek });
    }
    return uit;
  } catch (e) {
    if (e && e.name === 'PasswordException') throw Object.assign(new Error('wachtwoord'), { uitleg: 'Deze pdf heeft een wachtwoord. Open hem en bewaar hem zonder wachtwoord, of maak een foto.' });
    throw e;
  } finally {
    taak.destroy();
  }
}

/**
 * Lees een of meer foto's of pdf's. meld(tekst) krijgt de voortgang in gewone taal.
 * Geeft { tekst, onscherp, uitFoto }: onscherp = nummers van bladzijden die niet te lezen waren,
 * uitFoto = er is van een plaatje gelezen, dus vergelijk de bedragen en datums met de brief.
 */
export async function leesFotos(bestanden, meld = () => {}) {
  const bladen = [];
  for (const f of bestanden) bladen.push(...(isPdf(f) ? await vanPdf(f, meld) : [{ foto: f }]));
  let plaatjes = 0;
  const lees = bladen.filter((b) => b.tekst || ++plaatjes <= MAX_FOTOS), teksten = [], onscherp = [];
  let lezer = null, blad = 0;
  try {
    for (const b of lees) {
      blad += 1;
      if (b.tekst) { teksten.push(b.tekst); continue; }
      if (!lezer) lezer = await maakLezer(meld, () => (lees.length > 1 ? `bladzijde ${blad}` : 'je brief'));
      const { data } = await lezer.recognize(b.doek || (await naarCanvas(b.foto)), { rotateAuto: true });
      if (data.confidence >= GENOEG && data.text.trim().length > 40) teksten.push(data.text.trim());
      else onscherp.push(blad);
    }
    return { tekst: teksten.join('\n\n'), onscherp, uitFoto: plaatjes > 0 };
  } finally {
    if (lezer) await lezer.terminate();
  }
}
async function maakLezer(meld, wat) {
  meld('De leeshulp wordt geladen. De eerste keer is dat ongeveer 5 MB.');
  const { createWorker } = (await import(`${MAP}tesseract.esm.min.js`)).default;
  const lezer = await createWorker('nld', 1, {
    workerPath: `${MAP}worker.min.js`,
    corePath: MAP.replace(/\/$/, ''),
    langPath: MAP.replace(/\/$/, ''),
    workerBlobURL: false,
    cacheMethod: 'none',
    logger: (m) => {
      if (m.status === 'recognizing text') meld(`BriefBuddy leest ${wat()}: ${Math.round(m.progress * 100)}%`);
    },
  });
  // Methode 2 (Sauvola) kijkt per stukje papier naar licht en donker: beter bij schaduw
  await lezer.setParameters({ thresholding_method: '2', debug_file: '/dev/null' });
  return lezer;
}
