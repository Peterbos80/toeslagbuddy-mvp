// Laadt de postcodetabel en de lokale regels pas als iemand ze nodig heeft.
const versie = new URL(import.meta.url).searchParams.get('v') || '';
const haal = (naam) => fetch(`/js/${naam}.json?v=${versie}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
let pc = null;
let lk = null;
let ft = null;
export const postcodes = () => (pc ||= haal('postcodes').catch((e) => { pc = null; throw e; }));
export const lokaal = () => (lk ||= haal('lokaal').catch((e) => { lk = null; throw e; }));
// Bedragen van de individuele inkomenstoeslag: { norm, gemeenten, paginas }
let hp = null;
/** Kwijtschelding per gemeente (klein bestand, zie build.js). */
export const hulp = () => (hp ||= haal('gemeente-hulp').catch((e) => { hp = null; throw e; }));
export const feiten = () => (ft ||= haal('gemeente-feiten').catch((e) => { ft = null; throw e; }));
