// BriefBuddy: brieven van verschillende afzenders herkennen, met termijnen,
// bedragen en vervolgstappen. Alles lokaal; vaste teksten.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leesBrief, datumsIn, bedragenIn, kenmerkenIn, binnenTermijn, SOORTEN, AFZENDERS } from '../src/calc/brieflezer.js';

const NU = new Date(2026, 11, 23);
const VOORBEELDEN = [
  ['toeslagen', 'toeslagen-definitief', 'Belastingdienst/Toeslagen\nDatum 2 december 2026\nBeschikkingsnummer 1234.56.789\nDefinitieve berekening zorgtoeslag 2025\nU moet € 412 terugbetalen.'],
  ['toeslagen', 'toeslagen-aanmaning', 'Dienst Toeslagen\nDatum 1 december 2026\nAanmaning\nU heeft het bedrag van € 230 nog niet betaald. Betaal vóór 15 december 2026.'],
  ['belastingdienst', 'ib-voorlopig', 'Belastingdienst\nDatum: 15 december 2026\nVoorlopige aanslag inkomstenbelasting 2027\nAanslagnummer 1234.56.789.H.76\nU moet € 1.200,00 betalen in 11 termijnen. Eerste termijn vóór 28 februari 2027.'],
  ['belastingdienst', 'ib-aanslag', 'Belastingdienst\nDagtekening 4 november 2026\nAanslag inkomstenbelasting 2025\nAanslagnummer 9876.54.321.H.56\nTe betalen € 340,00. Uiterste betaaldatum vóór 4 januari 2027.'],
  ['cjib', 'cjib-aanmaning', 'CJIB Centraal Justitieel Incassobureau\nDatum 1 december 2026\nEerste aanmaning\nEr is een verhoging van 50% bijgekomen. Te betalen: € 165,00. Betaal vóór 29 december 2026.'],
  ['cjib', 'cjib-boete', 'CJIB\nDatum 10 december 2026\nBeschikking verkeersboete, kenteken AB-123-C. Boete € 110,00. Betaal vóór 21 januari 2027.'],
  ['gemeente', 'gemeente-aanslag', 'Gemeente Utrecht\nAanslagbiljet gemeentelijke belastingen 2027\nDagtekening 28 februari 2027\nOZB, afvalstoffenheffing, rioolheffing. WOZ-waarde € 310.000. Totaal te betalen € 812,40'],
  ['zorgverzekeraar', 'zorg-achterstand', 'Zilveren Kruis\nDatum 10-12-2026\nHerinnering: u heeft een achterstand in de betaling van uw zorgverzekering van € 286,50. Betaal uiterlijk 24-12-2026.'],
  ['zorgverzekeraar', 'zorg-polis', 'CZ\nUw nieuwe polis voor 2027. Uw premie wordt in 2027 € 148,95 per maand. Uw eigen risico is € 385.'],
  ['zorgverzekeraar', 'zorg-eigen-risico', 'VGZ zorgverzekering\nDatum 1 december 2026\nNota eigen risico: wij hebben € 120,00 van uw eigen risico verrekend voor ziekenhuiszorg. Betaal vóór 31 december 2026.'],
  ['incasso', 'incasso', 'Incassobureau Voorbeeld BV\nDatum 5 december 2026\nVordering namens Telefoonbedrijf. Openstaand € 89,95 plus buitengerechtelijke kosten € 40,00. Uiterlijk 19 december 2026 betalen.'],
  ['incasso', 'deurwaarder', 'Gerechtsdeurwaarderskantoor Jansen\nDatum 8 december 2026\nDagvaarding. U wordt opgeroepen te verschijnen voor de kantonrechter op 20 januari 2027.'],
  ['energie', 'energie-achterstand', 'Eneco\nDatum 20 december 2026\nHerinnering: uw energierekening is nog niet betaald. Openstaand bedrag € 240,00. Anders sluiten wij uw energie af.'],
  ['energie', 'energie-achterstand', 'Essent\nAanmaning. Wij gaan uw aansluiting afsluiten. Openstaand bedrag € 300,00'],
  ['warmte', 'warmte-achterstand', 'Vattenfall Warmte\nBetalingsherinnering\nU heeft uw warmterekening van € 180,00 nog niet betaald. Betaal voor 3 januari 2027.'],
  ['energie', 'energie-jaarafrekening', 'Energieleverancier Stroomt\nJaarafrekening elektriciteit en gas\nUw verbruik: 2.450 kWh en 980 m3. U moet € 145,20 bijbetalen. Uw nieuwe termijnbedrag is € 132 per maand.'],
  ['cak', 'cak-eigen-bijdrage', 'Het CAK\nDatum 3 november 2026\nEigen bijdrage Wmo huishoudelijke hulp. U betaalt € 21,80 per vier weken.'],
  ['cak', 'cak-wanbetaler', 'Het CAK\nDatum 1 december 2026\nU betaalt een bestuursrechtelijke premie omdat uw zorgverzekeraar u heeft aangemeld.'],
  ['duo', 'duo-aflossen', 'DUO Dienst Uitvoering Onderwijs\nDatum 1 november 2026\nU gaat uw studieschuld terugbetalen. Uw maandbedrag is € 94,12.'],
  ['uwv', 'uwv-besluit', 'UWV\nDatum 20 november 2026\nBesluit over uw WW-uitkering. U krijgt vanaf 1 december 2026 een uitkering.'],
  ['svb', 'svb-kinderbijslag', 'Sociale Verzekeringsbank\nDatum 1 december 2026\nUw kinderbijslag voor het eerste kwartaal 2027 is € 291,66.'],
  ['pensioen', 'pensioen-overzicht', 'Pensioenfonds Zorg\nUniform pensioenoverzicht 2026. Uw opgebouwd pensioen is € 4.210 per jaar.'],
];

test('herkent afzender en soort van 19 voorbeeldbrieven', () => {
  for (const [afzender, soort, tekst] of VOORBEELDEN) {
    const r = leesBrief(tekst, NU);
    assert.equal(r.afzender?.id, afzender, `afzender bij ${soort}`);
    assert.equal(r.soort?.id, soort, `soort bij ${soort}`);
    assert.ok(r.soort.doen.length >= 2, `acties bij ${soort}`);
    assert.ok(r.soort.betekenis.length > 40);
  }
});

test('termijnen: bezwaar 6 weken na de datum van de brief, betalen op de datum in de brief', () => {
  const def = leesBrief(VOORBEELDEN[0][2], NU);
  assert.deepEqual(def.termijnen.map((t) => t.datum), ['2027-01-13']);
  assert.equal(def.termijnen[0].dagenOver, 21);
  const ib = leesBrief(VOORBEELDEN[3][2], NU);
  assert.deepEqual(ib.termijnen.map((t) => t.datum), ['2026-12-16', '2027-01-04']); // bezwaar en betalen
  const cjib = leesBrief(VOORBEELDEN[4][2], NU);
  assert.equal(cjib.termijnen[0].datum, '2026-12-29');
  const incasso = leesBrief(VOORBEELDEN[10][2], NU);
  assert.ok(incasso.termijnen[0].dagenOver < 0, 'verlopen datum wordt herkend');
});

test('toeslagbrieven leiden door naar de brievenmaker en de brieven-uitleg', () => {
  const r = leesBrief(VOORBEELDEN[0][2], NU);
  assert.ok(r.acties.some(([u]) => u === '/brief-maken/?wat=klopt&brief=definitief'));
  const a = leesBrief(VOORBEELDEN[1][2], NU);
  assert.ok(a.soort.links.every(([u]) => !u.startsWith('#')), 'geen losse ankers buiten de toeslagpagina');
  assert.ok(a.acties.some(([u]) => u === '/toeslag-terugbetalen/'));
});

test('datums, bedragen en kenmerken', () => {
  const d = datumsIn('op 3 december 2026 en 04-01-2027, niet 31-02-2027').map((x) => x.iso).sort();
  assert.deepEqual(d, ['2026-12-03', '2027-01-04']);
  const b = bedragenIn('Totaal te betalen € 1.234,56. Je krijgt terug € 12. Bedrag 99,00 euro.');
  assert.deepEqual(b.map((x) => x.bedrag), [1234.56, 12, 99]);
  assert.equal(b[0].label, 'te betalen');
  assert.equal(kenmerkenIn('Burgerservicenummer 123456789\nBetalingskenmerk 1234 5678 9012 3456')[0].waarde, '1234 5678 9012 3456');
  assert.ok(!kenmerkenIn('BSN kenmerk 123456789').some((k) => k.waarde === '123456789'), 'BSN wordt niet als kenmerk getoond');
});

test('onbekende brief: algemene tips, geen gok', () => {
  const r = leesBrief('Beste meneer, hierbij sturen wij u informatie over onze nieuwe dienstverlening. Met vriendelijke groet.', NU);
  assert.equal(r.soort, null);
  assert.equal(r.zekerheid, 'laag');
  assert.ok(r.algemeen.some((t) => /6 weken/.test(t)));
  assert.ok(leesBrief('kort', NU).leeg);
});

test('alle soorten hebben een afzender, bronlinks zonder http en zonder losse ankers', () => {
  const ids = new Set(AFZENDERS.map((a) => a.id));
  for (const s of SOORTEN) {
    assert.ok(ids.has(s.afzender), s.id);
    for (const [u] of s.links) assert.ok(u.startsWith('https://') || u.startsWith('/'), `${s.id}: ${u}`);
  }
});

test('de datum van de brief is nooit een betaaldatum, geboortedatum, ingangsdatum of periode', () => {
  const lees = (t) => { const r = leesBrief(t, NU); return [r.dagtekening, r.uiterst, r.zoekBriefdatum]; };
  const basis = 'Dienst Toeslagen. Definitieve berekening zorgtoeslag 2025. ';
  assert.deepEqual(lees(`${basis}U moet € 312 terugbetalen vóór 15 februari 2027.`), [null, '2027-02-15', true]);
  assert.deepEqual(lees(`${basis}Vervaldatum: 15 februari 2027. U moet terugbetalen.`), [null, '2027-02-15', true]);
  assert.deepEqual(lees(`${basis}Geboortedatum: 3 mei 1980. Datum: 18 december 2026.`), ['2026-12-18', null, false]);
  assert.deepEqual(lees(`${basis}Over de periode 1 januari 2025 tot en met 31 december 2025.`), [null, null, true]);
  assert.deepEqual(lees('UWV. Beslissing over uw WW-uitkering. Ingangsdatum: 1 januari 2027. U kunt bezwaar maken.'), [null, null, true]);
  assert.deepEqual(lees(`Dienst Toeslagen, Utrecht, 18 december 2026. ${basis}`), ['2026-12-18', null, false]);
  assert.deepEqual(lees('Dienst Toeslagen. Voorschotbeschikking zorgtoeslag voor u. Datum: 20 december 2026.').slice(0, 2), ['2026-12-20', null]);
  // Zonder datum rekenen we geen bezwaartermijn uit, maar de betaaldatum tonen we wel
  assert.deepEqual(leesBrief(`${basis}U moet € 312 terugbetalen vóór 15 februari 2027.`, NU).termijnen.map((t) => t.datum), ['2027-02-15']);
});

test('een geplakte brief met veel witregels geeft dezelfde datums', () => {
  const r = leesBrief('Dienst Toeslagen\n\n\n\nPostbus 4510\n\n\n   6401 JA   Heerlen\n\n\n\nDatum\n\n\n18 december 2026\n\n\n\nBetreft: Definitieve berekening zorgtoeslag 2025\n\n\nU moet € 312 terugbetalen.\n\n\nBetaal   uiterlijk    15 februari 2027.', NU);
  assert.deepEqual([r.dagtekening, r.uiterst], ['2026-12-18', '2027-02-15']);
  assert.deepEqual(r.termijnen.map((t) => t.datum), ['2027-01-29', '2027-02-15']);
});

test('een incassobureau dat met een deurwaarder dreigt, is zelf geen deurwaarder', () => {
  const incasso = 'Incassobureau Van Dalen\nLaatste aanmaning\nDatum: 9 december 2026\nDossiernummer: 88213-441\nNamens onze opdrachtgever verzoeken wij u het openstaande bedrag van € 264,18 binnen 14 dagen te betalen, inclusief € 40,00 incassokosten. Betaalt u niet, dan geven wij het dossier over aan de deurwaarder.';
  const r = leesBrief(incasso, NU);
  assert.equal(r.soort.id, 'incasso');
  assert.deepEqual(r.termijnen.map((t) => [t.datum, /binnen 14 dagen/.test(t.label)]), [['2026-12-23', true]]);
  const echt = leesBrief('Gerechtsdeurwaarders en Incassobureau Jansen\nDatum 8 december 2026\nExploot van dagvaarding. U moet verschijnen voor de kantonrechter op 20 januari 2027.', NU);
  assert.equal(echt.soort.id, 'deurwaarder');
});

test('binnen een aantal dagen: alleen als het over betalen of reageren gaat, en nooit werkdagen', () => {
  assert.equal(binnenTermijn('U moet dit bedrag binnen veertien dagen betalen.').dagen, 14);
  assert.equal(binnenTermijn('Betaal het bedrag binnen 2 weken.').dagen, 14);
  assert.equal(binnenTermijn('U krijgt binnen 14 dagen een nieuwe pas.'), null);
  assert.equal(binnenTermijn('Betaal binnen 10 werkdagen.'), null);
});

test('een verhuurder of winkel die met een deurwaarder dreigt, is geen deurwaarder of incassobureau', () => {
  const huur = leesBrief('Ymere\nDatum 14 december 2026\nBetreft: huurachterstand\nU heeft een huurachterstand van € 1.420,00. Betaal dit bedrag uiterlijk 4 januari 2027. Doet u dit niet, dan schakelen wij een deurwaarder in.', NU);
  assert.equal(huur.soort.id, 'huur-achterstand');
  assert.equal(huur.termijnen[0].datum, '2027-01-04');
  const winkel = leesBrief('Odido\nDatum 18 december 2026\nUw factuur van € 42,50 is nog niet betaald. Betaal binnen 14 dagen, anders komen er incassokosten bij.', NU);
  assert.equal(winkel.afzender, null);
  const bureau = leesBrief('Flanderijn Incasso\nDatum 17 december 2026\nHoofdsom € 86,20, incassokosten € 40,00. Betaal binnen 14 dagen. Anders geven wij de zaak uit handen aan de gerechtsdeurwaarder.', NU);
  assert.equal(bureau.soort.id, 'incasso');
  const verhoging = leesBrief('Woonstichting De Goede Woning\nDatum 10 december 2026\nHuurverhoging per 1 juli 2027. Uw huur gaat van € 684,12 naar € 712,30 per maand.', NU);
  assert.equal(verhoging.soort.id, 'huur-verhoging');
  assert.ok(verhoging.bedragen.every((b) => b.label !== 'boete'), 'een huurverhoging is geen boete');
});

test('dagvaarding: van de deurwaarder, en de zitting is niet de datum van de brief', () => {
  const r = leesBrief('Heden heb ik, mr. A. Jansen, gerechtsdeurwaarder te Utrecht, op verzoek van Woningstichting X gedagvaard om op dinsdag 19 januari 2027 om 9.30 uur te verschijnen ter zitting van de kantonrechter. Huurachterstand € 2.310,00.', NU);
  assert.equal(r.soort.id, 'deurwaarder');
  assert.equal(r.dagtekening, null);
  assert.deepEqual(r.termijnen.map((t) => [t.label, t.datum]), [['Zitting bij de rechter op', '2027-01-19']]);
});

test('meer dan één datum: de vroegste telt en we zeggen het erbij', () => {
  const r = leesBrief('Belastingdienst\nDagtekening 18 december 2026\nAanslag inkomstenbelasting 2025\nBetaal vóór 29 januari 2027. Let op: betaal uiterlijk 15 januari 2027. Datum brief 10 december 2026. Te betalen € 640,00', NU);
  assert.equal(r.dagtekening, '2026-12-10');
  assert.equal(r.uiterst, '2027-01-15');
  assert.deepEqual(r.twijfel, ['briefdatums', 'uiterste-datums']);
  // Een aanmaning noemt vaak de oude datum: die is niet de nieuwe uiterste datum
  const a = leesBrief('CJIB\nDatum 14 december 2026\nEerste aanmaning. U had vóór 1 november 2026 moeten betalen. Betaal € 165,00 nu vóór 11 januari 2027.', NU);
  assert.equal(a.uiterst, '2027-01-11');
  assert.deepEqual(a.twijfel, []);
});

test('onzin, Engels, reclame en nepberichten; en onbekend met een eigen termijn', () => {
  const t = (tekst) => leesBrief(tekst, NU).twijfel;
  assert.deepEqual(t('asdf qwer zxcv lkjh poiu mnbv asdfgh qwerty uiop'), ['geen-brief']);
  assert.deepEqual(t('Dear Sir, You have to pay the amount of € 340.00 before 4 January 2027. If you disagree with this decision you can file an objection.'), ['engels']);
  assert.deepEqual(t('Stap nu over en krijg € 200 welkomstbonus op uw energie. Alleen geldig tot en met 31 januari 2027. Actievoorwaarden op onze website.'), ['reclame']);
  assert.deepEqual(t('CJIB. Uw boete van € 188,00 is niet voldaan. Betaal direct via onderstaande link https://cjib-betaal.top/x'), ['nep']);
  assert.deepEqual(t('Belastingdienst. Dagtekening 4 november 2026. Aanslag inkomstenbelasting. Te betalen € 340,00 vóór 4 januari 2027. Kijk op https://www.belastingdienst.nl/betalen hoe u betaalt.'), []);
  const ind = leesBrief('IND Immigratie- en Naturalisatiedienst\nDatum 10 december 2026\nUw aanvraag is afgewezen. U kunt binnen vier weken bezwaar maken.', NU);
  assert.equal(ind.soort, null);
  assert.equal(ind.termijnen[0].datum, '2027-01-07');
  assert.ok(ind.algemeen.some((x) => /4 weken/.test(x)) && !ind.algemeen.some((x) => /6 weken/.test(x)));
});

test('niets uit de brief komt in een webadres', () => {
  const r = leesBrief('Belastingdienst/Toeslagen\nDatum 2 december 2026\nDefinitieve berekening huurtoeslag 2025. Kenmerk 1234.56.782. U moet € 412 terugbetalen.', NU);
  for (const [u] of r.acties) assert.doesNotMatch(u, /datum=|412|1234/);
});
