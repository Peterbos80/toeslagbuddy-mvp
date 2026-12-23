// VerhuisBuddy: de data die bij een verhuizing horen, uitgerekend vanaf de
// verhuisdatum. Bronnen: Wet basisregistratie personen art. 2.39 (gemeente:
// vanaf 4 weken vooraf, uiterlijk 5 dagen erna) en Dienst Toeslagen
// (wijzigingen binnen 4 weken doorgeven).
const DAG = 86400000;
const isoDatum = (s) => (/^\d{4}-\d{2}-\d{2}$/.test(String(s || '')) ? s : null);
const plus = (iso, n) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAG).toISOString().slice(0, 10);

export function verhuisdata(datum, vandaag = new Date().toISOString().slice(0, 10)) {
  const d = isoDatum(datum);
  if (!d || Number.isNaN(Date.parse(`${d}T12:00:00Z`))) return { fout: 'datum' };
  const momenten = [
    { id: 'gemeente-vanaf', datum: plus(d, -28), titel: 'Verhuizing doorgeven aan de nieuwe gemeente (kan vanaf vandaag)', tekst: 'Geef je verhuizing door aan je nieuwe gemeente, meestal online met DigiD. Dat kan vanaf 4 weken voor de verhuizing.' },
    { id: 'energie-internet', datum: plus(d, -21), titel: 'Energie en internet regelen voor je nieuwe adres', tekst: 'Neem je contract mee, of kies een nieuw contract. Check of internet op het nieuwe adres beschikbaar is.' },
    { id: 'meterstanden', datum: d, titel: 'Meterstanden noteren (oude en nieuwe woning)', tekst: 'Noteer of fotografeer de meterstanden van stroom, gas en water in je oude en je nieuwe woning.' },
    { id: 'gemeente-uiterlijk', datum: plus(d, 5), titel: 'Uiterste dag: verhuizing doorgeven aan de gemeente', tekst: 'Je moet je verhuizing uiterlijk 5 dagen erna doorgeven aan je nieuwe gemeente.' },
    { id: 'toeslagen-uiterlijk', datum: plus(d, 28), titel: 'Uiterste dag: nieuwe huur en medebewoners doorgeven aan Dienst Toeslagen', tekst: 'Je adres krijgt Dienst Toeslagen van de gemeente. Je nieuwe huur, medebewoners of een nieuwe toeslagpartner geef je zelf door in Mijn toeslagen, binnen 4 weken.' },
  ];
  return {
    datum: d,
    momenten: momenten.map((m) => ({ ...m, verleden: m.datum < vandaag })),
  };
}
