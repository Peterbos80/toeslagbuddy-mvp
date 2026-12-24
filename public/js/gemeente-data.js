// Laadt de postcodetabel en de lokale regels pas als iemand ze nodig heeft.
const versie = new URL(import.meta.url).searchParams.get('v') || '';
const haal = (naam) => fetch(`/js/${naam}.json?v=${versie}`).then((r) => { if (!r.ok) throw new Error(r.status); return r.json(); });
let pc = null;
let lk = null;
export const postcodes = () => (pc ||= haal('postcodes').catch((e) => { pc = null; throw e; }));
export const lokaal = () => (lk ||= haal('lokaal').catch((e) => { lk = null; throw e; }));
