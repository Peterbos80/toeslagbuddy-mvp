// Dossier van een cliënt: budget, schulden, termijnen, bankafschriften en stukken (src/calc/dossier.js, afschrift.js, stukken.js)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { budget, budgetSignalen, dagenTot, INKOMSTEN, isDatum, klachtenlijst, nuDoen, plusMaanden, schuldTotaal, startlijst, teLaat, termijnen, toestemming, UITGAVEN, vulAan } from '../src/calc/dossier.js';
import { bedragCent, datumVan, leesAfschrift, postVan, sleutelVan, verantwoording, voegSamen } from '../src/calc/afschrift.js';
import { brief, BRIEVEN, stuk, STUKKEN } from '../src/calc/stukken.js';
import { checkClient } from '../src/calc/pro.js';

const nu = new Date('2027-05-10T10:00:00');
test('posten: precies die van het formulier van de Rechtspraak, zonder dubbele namen', () => {
  assert.equal(INKOMSTEN.length, 25); assert.equal(UITGAVEN.length, 46);
  assert.equal(new Set([...INKOMSTEN, ...UITGAVEN].map(([id]) => id)).size, 71);
});
test('budget: week, vier weken, kwartaal en jaar tellen goed om naar een maand', () => {
  assert.deepEqual(budget([{ post: 'uitkering', bedrag: 1300, per: 'vier' }, { post: 'leefgeld', bedrag: 60, per: 'week' }, { post: 'water', bedrag: 45, per: 'kwartaal' }, { post: 'gemeente', bedrag: 240, per: 'jaar' }, { post: 'sparen', bedrag: 25, per: 'maand' }]), { in: 1408.33, uit: 295, sparen: 25, over: 1088.33 });
  assert.deepEqual(budget(), { in: 0, uit: 0, sparen: 0, over: 0 });
});
test('budget: neemt over wat we al weten en ziet een toeslag die mist', () => {
  const s = { leeftijd: '45', inkomen: '18000', huurt: 'ja', kale_huur: '650,50', personen: '1', volwassenen: '1', vermogen: '0', voorschot_zorgtoeslag: '0', voorschot_huurtoeslag: '300' }, c = checkClient({ clientnr: '1', ...s }, { jaar: 2027 });
  const r = vulAan([{ post: 'uitkering', bedrag: 1200, per: 'maand' }], s, c);
  assert.deepEqual(r.map((x) => [x.post, x.bedrag]), [['uitkering', 1200], ['huurtoeslag', 300], ['huur', 650.5]]);
  assert.equal(vulAan(r, s, c).length, 3, 'nooit dubbel');
  const m = budgetSignalen(r, c); assert.match(m.find((x) => x.soort === 'toeslag').tekst, /recht op zorgtoeslag/); assert.ok(m.some((x) => /zorgverzekering/.test(x.tekst)));
  assert.match(budgetSignalen([{ post: 'huur', bedrag: 700, per: 'maand' }])[0].tekst, /€ 700 meer uit/);
});
test('termijnen: vier maanden voor de boedelbeschrijving, ook aan het eind van de maand', () => {
  assert.equal(plusMaanden('2026-10-31', 4), '2027-02-28'); assert.equal(plusMaanden('2027-10-31', 4), '2028-02-29'); assert.equal(plusMaanden('2027-08-15', 5), '2028-01-15');
  assert.ok(!isDatum('2027-02-30')); assert.equal(dagenTot('2027-05-11', nu), 1);
  const t = termijnen({ start: '2027-01-15', schulden: [{ status: 'nieuw' }], klaar: { banken: true } }, nu);
  assert.deepEqual(t.map((x) => [x.id, x.datum]), [['banken', '2027-01-15'], ['boedel', '2027-05-15'], ['plan', '2027-05-15'], ['rv-2027', '2028-01-01'], ['aangifte-2027', '2028-04-30']]);
  assert.deepEqual(nuDoen(t).map((x) => x.id), ['boedel', 'plan']); assert.equal(t.filter(teLaat).length, 0);
  assert.ok(termijnen({ start: '2027-01-01' }, nu).some((x) => x.id === 'boedel' && teLaat(x)));
  assert.ok(termijnen({ start: '2022-06-01' }, nu).some((x) => x.id === 'evaluatie-2027' && x.datum === '2027-06-01'));
  assert.deepEqual(termijnen({ start: '2027-01-15', maatregel: 'schuldhulp' }, nu), []); assert.deepEqual(termijnen({}, nu), []);
  const e = termijnen({ start: '2024-03-01', einde: '2027-03-31' }, nu); assert.equal(e.find((x) => x.id === 'eind').datum, '2027-05-31'); assert.ok(!e.some((x) => x.id === 'rv-2027'));
});
test('startlijst: bij bewind met schulden meer stappen, en alle stappen hebben een termijn', () => {
  const a = startlijst({ maatregel: 'bewind', schulden: [{ status: 'nieuw' }] }), b = startlijst({ maatregel: 'bewind' }), c = startlijst({ maatregel: 'schuldhulp' });
  assert.equal(a.length, b.length + 1); assert.ok(c.length < b.length); assert.ok([...a, ...c].every(([t, n]) => t.length > 8 && n >= 0 && n <= 30)); assert.doesNotMatch(JSON.stringify(c), /bewindregister|Kadaster/);
});
test('klachtenregister: alleen het gevraagde jaar, met dossiernummers en zonder namen', () => {
  const r = klachtenlijst([{ title: 'D-1', first_name: 'Jan', dossier: { klachten: [{ datum: '2027-02-03', wat: 'A' }, { datum: '2026-02-03', wat: 'B' }] } }, { title: 'D-2' }], '2027');
  assert.match(r.tekst, /Aantal klachten: 1\nNog open: 1/); assert.doesNotMatch(r.tekst, /Jan|Klacht: B/);
});
test('toestemming: grens van € 2.000 per doel', () => {
  assert.equal(toestemming({ bedrag: 2000 }).nodig, false); assert.equal(toestemming({ bedrag: 2001 }).van, 'rechter'); assert.equal(toestemming({ bedrag: 2001, wilsbekwaam: true }).van, 'client'); assert.equal(toestemming({ soort: 'huur' }).nodig, true);
});
test('schulden: wat betaald is telt niet mee', () => assert.deepEqual(schuldTotaal([{ bedrag: 500, status: 'bekend' }, { bedrag: '120.5', status: 'regeling', aflossing: 20 }, { bedrag: 900, status: 'betaald' }, { status: 'nieuw' }]), { aantal: 3, bedrag: 620.5, aflossing: 20, opvragen: 1, onbekend: 1 }));

test('bedragen en datums van elke bank', () => {
  assert.deepEqual(['1.234,56', '1,234.56', '-12,5', '+3', '1.234', '12.50', '€ 7', 'x', '45-'].map(bedragCent), [123456, 123456, -1250, 300, 123400, 1250, 700, null, -4500]);
  assert.deepEqual(['20270102', '2027-01-02', '2-1-2027', '02/01/2027', 'onzin'].map(datumVan), ['2027-01-02', '2027-01-02', '2027-01-02', '2027-01-02', '']);
});
const ING = `"Datum";"Naam / Omschrijving";"Rekening";"Tegenrekening";"Code";"Af Bij";"Bedrag (EUR)";"Mutatiesoort";"Mededelingen";"Saldo na mutatie";"Tag"
"20270205";"Stichting Woonstede";"NL01INGB0000000001";"NL02RABO0000000002";"IC";"Af";"650,00";"Incasso";"Huur februari";"660,00";""
"20270204";"Winkel";"NL01INGB0000000001";"NL09ABNA0000000009";"BA";"Af";"40,00";"Betaalautomaat";"Pas 1";"1310,00";""
"20270125";"BELASTINGDIENST";"NL01INGB0000000001";"NL86INGB0002445588";"OV";"Bij";"150,00";"Overschrijving";"Zorgtoeslag februari";"1350,00";""
"20270123";"UWV";"NL01INGB0000000001";"NL03INGB0000000003";"OV";"Bij";"1.200,00";"Overschrijving";"WIA januari";"1200,00";""`;
test('ING: nieuwste bovenaan, komt goed uit met begin- en eindsaldo', () => {
  const v = verantwoording(voegSamen([leesAfschrift(ING).lijst]), 2027);
  assert.deepEqual(v.in, { zorgtoeslag: 150, uitkering: 1200 }); assert.deepEqual(v.uit, { huur: 650 });
  assert.deepEqual([v.totaalIn, v.totaalUit, v.begin, v.eind, v.klopt, v.van, v.tot], [1350, 690, 0, 660, true, '2027-01-23', '2027-02-05']);
  assert.deepEqual(v.open.map((o) => [o.naam, o.bedrag, o.bij]), [['Winkel', 40, false]]);
  const w = verantwoording(voegSamen([leesAfschrift(ING).lijst]), 2027, { [v.open[0].sleutel]: 'kleding' }); assert.deepEqual([w.open.length, w.uit.kleding], [0, 40]);
});
test('hetzelfde bestand twee keer telt één keer; twee gelijke betalingen op één dag tellen allebei', () => {
  const kop = ING.split('\n')[0], r = '"20270301";"Kiosk";"NL01INGB0000000001";"";"BA";"Af";"5,00";"Betaalautomaat";"Pas 1";"";""', l = leesAfschrift([kop, r, r].join('\n')).lijst;
  assert.equal(verantwoording(voegSamen([l, l]), 2027).totaalUit, 10);
});
test('overboeking tussen twee ingelezen rekeningen telt niet mee; leefgeld wel', () => {
  const rabo = `"IBAN/BBAN","Munt","BIC","Volgnr","Datum","Rentedatum","Bedrag","Saldo na trn","Tegenrekening IBAN/BBAN","Naam tegenpartij","Omschrijving-1","Omschrijving-2"
"NL02RABO0000000002","EUR","RABONL2U","1","2027-01-03","2027-01-03","-100,00","+900,00","NL05RABO0000000005","J Test","naar spaargeld",""
"NL02RABO0000000002","EUR","RABONL2U","2","2027-01-04","2027-01-04","-60,00","+840,00","NL06RABO0000000006","J Test","Leefgeld week 1",""
"NL05RABO0000000005","EUR","RABONL2U","1","2027-01-03","2027-01-03","+100,00","+100,00","NL02RABO0000000002","J Test","naar spaargeld",""`;
  const v = verantwoording(voegSamen([leesAfschrift(rabo).lijst]), 2027);
  assert.deepEqual([v.uit, v.in, v.eigen, v.begin, v.eind, v.klopt], [{ leefgeld: 60 }, {}, 0, 1000, 940, true]);
});
const CAMT = `<?xml version="1.0"?><ns2:Document xmlns:ns2="urn:iso:std:iso:20022:tech:xsd:camt.053.001.02"><ns2:BkToCstmrStmt><ns2:Stmt><ns2:Acct><ns2:Id><ns2:IBAN>NL01INGB0000000001</ns2:IBAN></ns2:Id></ns2:Acct>
<ns2:Bal><ns2:Tp><ns2:CdOrPrtry><ns2:Cd>OPBD</ns2:Cd></ns2:CdOrPrtry></ns2:Tp><ns2:Amt Ccy="EUR">100.00</ns2:Amt><ns2:CdtDbtInd>CRDT</ns2:CdtDbtInd><ns2:Dt><ns2:Dt>2027-01-01</ns2:Dt></ns2:Dt></ns2:Bal>
<ns2:Bal><ns2:Tp><ns2:CdOrPrtry><ns2:Cd>CLBD</ns2:Cd></ns2:CdOrPrtry></ns2:Tp><ns2:Amt Ccy="EUR">72.50</ns2:Amt><ns2:CdtDbtInd>CRDT</ns2:CdtDbtInd><ns2:Dt><ns2:Dt>2027-01-31</ns2:Dt></ns2:Dt></ns2:Bal>
<ns2:Ntry><ns2:Amt Ccy="EUR">27.50</ns2:Amt><ns2:CdtDbtInd>DBIT</ns2:CdtDbtInd><ns2:BookgDt><ns2:Dt>2027-01-12</ns2:Dt></ns2:BookgDt><ns2:NtryDtls><ns2:TxDtls><ns2:RltdPties><ns2:Cdtr><ns2:Nm>Vitens &amp; Co</ns2:Nm></ns2:Cdtr><ns2:CdtrAcct><ns2:Id><ns2:IBAN>NL07INGB0000000007</ns2:IBAN></ns2:Id></ns2:CdtrAcct></ns2:RltdPties><ns2:RmtInf><ns2:Ustrd>Termijn januari</ns2:Ustrd></ns2:RmtInf></ns2:TxDtls></ns2:NtryDtls></ns2:Ntry></ns2:Stmt></ns2:BkToCstmrStmt></ns2:Document>`;
test('CAMT.053 en MT940 geven hetzelfde als de bank', () => {
  const c = leesAfschrift(CAMT).lijst; assert.deepEqual(c[0].rijen[0], { datum: '2027-01-12', bedrag: -2750, naam: 'Vitens & Co', tegen: 'NL07INGB0000000007', tekst: 'Termijn januari' });
  const v = verantwoording(voegSamen([c]), 2027); assert.deepEqual([v.uit, v.begin, v.eind, v.klopt], [{ water: 27.5 }, 100, 72.5, true]);
  const mt = [':20:P1', ':25:NL01INGB0000000001EUR', ':28C:1', ':60F:C261231EUR100,00', ':61:2701120112D27,50NTRFNONREF', ':86:/CNTP/NL07INGB0000000007/INGBNL2A/Vitens//', '/REMI/USTD//Termijn januari/', ':61:2701130113C10,NTRFNONREF', ':86:/CNTP/NL08INGB0000000008/INGBNL2A/A Bakker///REMI/USTD//Cadeau/', ':62F:C270131EUR82,50'].join('\r\n');
  const m = leesAfschrift(mt).lijst; assert.deepEqual(m[0].rijen.map((r) => [r.bedrag, r.naam, r.tegen, r.tekst]), [[-2750, 'Vitens', 'NL07INGB0000000007', 'Termijn januari'], [1000, 'A Bakker', 'NL08INGB0000000008', 'Cadeau']]);
  assert.deepEqual([verantwoording(voegSamen([m]), 2027).klopt, verantwoording(voegSamen([m]), 2027).eind], [true, 82.5]);
});
test('mist er een betaling, dan zeggen we dat het saldo niet klopt', () => {
  const r = ING.split('\n'); r.splice(2, 1); assert.equal(verantwoording(voegSamen([leesAfschrift(r.join('\n')).lijst]), 2027).klopt, false);
  assert.match(leesAfschrift('zomaar;een;bestand\n1;2;3').fout, /geen bankafschrift/); assert.match(leesAfschrift('').fout, /geen bankafschrift/);
});
test('herkennen: bekende namen goed, twijfel blijft open', () => {
  const p = (bedrag, naam, tekst = '') => postVan({ bedrag, naam, tekst, tegen: '' });
  assert.deepEqual([p(-1, 'Zilveren Kruis'), p(-1, 'CJIB'), p(-1, 'Eneco Services'), p(-1, 'DELA'), p(-1, 'Albert Heijn 1234'), p(1, 'SVB', 'Kinderbijslag 1e kwartaal'), p(1, 'SVB', 'AOW'), p(1, 'Belastingdienst', 'kindgebonden budget jan'), p(1, 'Belastingdienst', 'IB 2026'), p(1, 'Mw Jansen')],
    ['zorgverzekering', 'boetes', 'energie', 'uitvaart', '', 'kinderbijslag', 'uitkering', 'kgb', 'belastingteruggave', '']);
  assert.equal(sleutelVan({ bedrag: -5, naam: 'Winkel 00123 Ede', tekst: '' }), sleutelVan({ bedrag: -9, naam: 'WINKEL 98765 Ede', tekst: '' }));
});

const C = { title: 'D-101', first_name: 'Samira', last_name: 'Voorbeeld', background: 'Werkt in deeltijd.', dossier: { maatregel: 'bewind', start: '2027-01-15', leefgelddag: 'vrijdag', budget: [{ post: 'uitkering', bedrag: 1400, per: 'maand' }, { post: 'leefgeld', bedrag: 60, per: 'week' }, { post: 'huur', bedrag: 650, per: 'maand' }], schulden: [{ wie: 'Webwinkel', kenmerk: 'A1', bedrag: 300, status: 'bekend' }, { wie: 'Energie BV', status: 'nieuw' }], jaren: { 2027: verantwoording(voegSamen([leesAfschrift(ING).lijst]), 2027) } } };
test('brieven en stukken: compleet, zonder rare tekens, en nooit een BSN', () => {
  const alles = [...Object.keys(BRIEVEN).map((s) => brief(s, { wie: 'Webwinkel', kenmerk: 'A1', bedrag: 300, termijnbedrag: 25, vanaf: '2027-06-01', tot: '2027-07-01', besluitdatum: '2027-05-01', reden: 'Het inkomen klopt niet.' }, C, { naam: 'Kantoor X', adres: 'Straat 1', plaats: '1234 AB Plaats' }, nu).tekst), ...Object.keys(STUKKEN).map((s) => stuk(s, C, { jaar: 2027, doel: 'Een wasmachine', bedrag: 2400, waarom: 'De oude is stuk.', route: 'aangemeld' }, { acties: ['Zorgtoeslag aanvragen'], toeslagen: 'zorgtoeslag aanvragen' }, nu).tekst)];
  for (const t of alles) { assert.doesNotMatch(t, /undefined|null|NaN|\[object|burgerservice|BSN/); assert.doesNotMatch(t.replace(/\[handtekening\]|\[rekening, saldo[^\]]*\]|\[saldo van[^\]]*\]|\[wat kan[^\]]*\]/g, ''), /\[/, t.slice(0, 80)); }
  assert.match(stuk('client', C, {}, {}, nu).tekst, /Je krijgt € 60 per week, op vrijdag\./); assert.match(stuk('client', C, {}, {}, nu).tekst, /Je hebt nu 2 schulden\. Samen is dat € 300\. Van 1 weten we het bedrag nog niet\./);
  assert.match(stuk('verantwoording', C, { jaar: 2027 }, {}, nu).tekst, /Totaal A: € 1\.350[\s\S]*Totaal B: € 690[\s\S]*Saldo aan het eind: € 660/); assert.match(stuk('verantwoording', C, { jaar: 2025 }, {}, nu).tekst, /Lees eerst/);
  assert.match(brief('bewind', {}, {}, {}, nu).tekst, /\[naam van de cliënt\][\s\S]*\[startdatum\]/); assert.match(brief('saldo', {}, { dossier: { maatregel: 'schuldhulp' } }, {}, nu).tekst, /helpen .* met geldzaken/);
});
