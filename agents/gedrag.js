// Wat doen bezoekers, en waar haken ze af? De lus per pagina (taken/inzichten.js) heeft honderd
// weergaven per pagina nodig; een jonge site haalt dat nog niet. Daarom kijken we ook per route
// (data/agents/reizen.json): dan zijn er eerder genoeg tellingen om iets te leren.
// Alleen vaste namen en aantallen uit de eigen teller: geen personen, geen antwoorden, geen teksten.
// Niet in het openbare log: in de mail aan de eigenaar, in /beheer/, of versleuteld (bezoek.js).
import { uitslag } from './taken/groei.js';

const VANDAAG = `(now() at time zone 'Europe/Amsterdam')::date`;
/** Alle tellingen van de laatste 56 dagen die we nodig hebben, per dag. */
export const VRAAG_RIJEN = `select to_char(dag, 'YYYY-MM-DD') as dag, soort, naam, pagina, aantal from agents.teller
  where dag > ${VANDAAG} - 56 and soort in ('pagina', 'gebeurtenis', 'bron') and naam !~ '^(beeld-|snelheid-|fout-|chat-)'`;

export const dagen = (dag, n) => new Date(Date.parse(`${dag}T12:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
const MIN = 20; // daaronder zegt een percentage niets
const GENOEG = 100;

/** Aantal per stap in een periode (beide dagen tellen mee). Een stap kan nooit groter zijn dan de vorige. */
function stappen(reis, rijen, van, tot) {
  const paginas = reis.stappen[0].paginas;
  let vorige = Infinity;
  return reis.stappen.map((s) => {
    const re = s.daad && new RegExp(s.daad);
    let n = 0;
    for (const r of rijen) {
      if (r.dag < van || r.dag > tot) continue;
      if (re ? r.soort === 'gebeurtenis' && re.test(r.naam) && (!paginas || paginas.includes(r.pagina)) : r.soort === 'pagina' && paginas.includes(r.naam)) n += Number(r.aantal);
    }
    return (vorige = Math.min(vorige, n));
  });
}
export const reizen = (def, rijen, van, tot) => def.map((r) => ({ id: r.id, naam: r.naam, stappen: stappen(r, rijen, van, tot).map((n, i) => ({ naam: r.stappen[i].naam, n })) }));

/** Per stap: haalt hij het doel, hoe zeker is dat, en hielp de laatste aanpassing? */
export function oordelen(def, rijen, vandaag) {
  const vroegst = dagen(vandaag, -27), uit = [];
  for (const r of def) for (let i = 1; i < r.stappen.length; i++) {
    const s = r.stappen[i], sinds = s.verbeterd && s.verbeterd.dag > vroegst && s.verbeterd.dag <= vandaag ? s.verbeterd.dag : vroegst;
    const meet = (van, tot) => { const t = stappen(r, rijen, van, tot); return { k: t[i], n: t[i - 1] }; };
    const nu = meet(sinds, vandaag), voor = sinds !== vroegst ? meet(dagen(sinds, -28), dagen(sinds, -1)) : null;
    const u = uitslag({ teller: nu.k, noemer: nu.n, drempel: s.doel, minimaal: MIN });
    uit.push({ reis: r.id, naam: r.naam, stap: i, van: r.stappen[i - 1].naam, naar: s.naam, ...nu, doel: s.doel, aanpak: s.aanpak, wat: s.verbeterd?.wat || null, sinds: voor ? sinds : null, voor,
      uitkomst: u.klaar ? u.uitkomst : 'te-weinig', zeker: nu.n < MIN ? 'te weinig' : nu.n < GENOEG ? 'eerste aanwijzing' : 'meting' });
  }
  return uit;
}
/** De stap die het verst onder zijn doel blijft en waar genoeg tellingen voor zijn; null = geen. */
export const zwakste = (o) => o.filter((x) => x.uitkomst === 'nee').sort((a, b) => a.k / a.n / a.doel - b.k / b.n / b.doel || b.n - a.n)[0] || null;

const getal = (n) => Number(n).toLocaleString('nl-NL');
const top = (rijen, soort, van, tot, max) => {
  const t = {};
  for (const r of rijen) if (r.soort === soort && r.dag >= van && r.dag <= tot) t[r.naam] = (t[r.naam] || 0) + Number(r.aantal);
  return Object.entries(t).sort((a, b) => b[1] - a[1]).slice(0, max);
};
const som = (rijen, soort, van, tot, re = /./) => rijen.reduce((a, r) => a + (r.soort === soort && r.dag >= van && r.dag <= tot && re.test(r.naam) ? Number(r.aantal) : 0), 0);

/** In gewone woorden voor het dagverslag. */
export function gedragTekst(def, rijen, vandaag) {
  const van = dagen(vandaag, -6), o = oordelen(def, rijen, vandaag), slecht = zwakste(o);
  const weg = reizen(def, rijen, van, vandaag).filter((r) => r.stappen[0].n).map((r) => [r.naam, r.stappen.map((s) => `${getal(s.n)} ${s.naam}`).join(' → ')]);
  const bezig = o.filter((x) => x.sinds && x.sinds <= vandaag).sort((a, b) => (a.sinds < b.sinds ? 1 : -1)).slice(0, 4).map((x) => `${x.naam}: ${x.wat.replace(/^./, (c) => c.toLowerCase())}. ${x.n < MIN ? `Nog te weinig bezoek om te zien of het helpt (${getal(x.n)} van ${MIN}).` : `Nu gaan ${getal(x.k)} van de ${getal(x.n)} verder, daarvoor ${getal(x.voor.k)} van de ${getal(x.voor.n)}.`}`);
  return {
    weg,
    bronnen: top(rijen, 'bron', van, vandaag, 6), paginas: top(rijen, 'pagina', van, vandaag, 6),
    zwak: slecht ? `${slecht.naam}: van de ${getal(slecht.n)} keer '${slecht.van}' ${slecht.k === 1 ? 'kwam' : 'kwamen'} er ${getal(slecht.k)} bij '${slecht.naar}' (${slecht.zeker}). Aanpak: ${slecht.aanpak}` : 'Geen stap blijft aantoonbaar achter bij het doel.',
    bezig,
    partner: { gezien: som(rijen, 'gebeurtenis', van, vandaag, /^partnerplek-gezien$/), kliks: som(rijen, 'gebeurtenis', van, vandaag, /^partner-/) },
  };
}
