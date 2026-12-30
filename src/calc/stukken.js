// Brieven en stukken uit het dossier van een cliënt. Vaste, nagekeken zinnen met de feiten uit het dossier;
// er komt geen AI aan te pas en er wordt niets verzonnen. Wat ontbreekt, staat tussen [haken].
import { BRON, budget, datumTekst, euro, INKOMSTEN, isDatum, isInkomst, MAATREGELEN, perMaand, postNaam, SCHULDSTATUS, schuldTotaal, SPAREN, termijnen, UITGAVEN, vandaag } from './dossier.js';

const of = (v, leeg) => String(v ?? '').trim() || leeg;
const naamVan = (c) => of([c.first_name, c.last_name].filter(Boolean).join(' '), '[naam van de cliënt]');
const kop = (t) => ['', t.toUpperCase(), ''];
const rij = (a, b) => `${a}: ${b}`;

// ── Brieven aan schuldeisers en instanties ──
export const BRIEVEN = {
  bewind: { titel: 'Bewind melden en post ontvangen', uitleg: 'Voor banken, verhuurder, energie, verzekeraar en schuldeisers.', velden: ['wie', 'kenmerk'] },
  saldo: { titel: 'Opgave van de schuld vragen', uitleg: 'Je vraagt een actuele opgave, met de opbouw van het bedrag.', velden: ['wie', 'kenmerk'] },
  regeling: { titel: 'Betaling in delen voorstellen', uitleg: 'Een vast bedrag per maand, met een begindatum.', velden: ['wie', 'kenmerk', 'bedrag', 'termijnbedrag', 'vanaf'] },
  pauze: { titel: 'Om een pauze vragen', uitleg: 'Even geen incasso, zodat je alle schulden op een rij kunt zetten.', velden: ['wie', 'kenmerk', 'tot'] },
  bezwaar: { titel: 'Bezwaar maken tegen een besluit', uitleg: 'Voor besluiten van de overheid. Kijk in het besluit hoelang je de tijd hebt.', velden: ['wie', 'kenmerk', 'besluitdatum', 'reden'] },
};
export function brief(soort, g = {}, c = {}, kantoor = {}, nu = new Date()) {
  const b = BRIEVEN[soort];
  if (!b) throw new Error(`onbekende brief: ${soort}`);
  const d = c.dossier || {}, wie = naamVan(c), bewind = d.maatregel !== 'schuldhulp', rol = d.maatregel === 'curatele' ? 'curator' : bewind ? 'bewindvoerder' : 'hulpverlener', datum = (s, leeg) => (isDatum(s) ? datumTekst(s) : leeg);
  const wij = bewind ? `Wij zijn ${rol} van ${wie}.` : `Wij helpen ${wie} met geldzaken. De machtiging is bijgevoegd.`, kenmerk = of(g.kenmerk, '[kenmerk]');
  const lijf = {
    bewind: [bewind ? `Sinds ${datum(d.start, '[startdatum]')} staat ${wie} onder ${d.maatregel === 'curatele' ? 'curatele' : 'bewind'}. De rechtbank heeft ons benoemd tot ${rol}. De beschikking is bijgevoegd.` : wij, '', 'Wij vragen u het volgende:', '- Stuur alle post en rekeningen vanaf nu naar ons adres.', '- Maak zonder ons geen nieuwe afspraken over betalen.', '- Laat ons weten of er nog bedragen openstaan.'],
    saldo: [wij, '', 'Wij brengen alle schulden in kaart. Wilt u ons een actuele opgave sturen? Wij ontvangen graag:', '- het oorspronkelijke bedrag en waar het over gaat;', '- de rente en de kosten die daarbij zijn gekomen;', '- wat er al is betaald;', '- het bedrag dat nu openstaat;', '- het rekeningnummer en het kenmerk voor betalingen.', '', 'Heeft een deurwaarder of incassobureau de zaak overgenomen? Laat ons dan weten welk bureau dat is.'],
    regeling: [wij, '', `Volgens onze gegevens staat er ${Number(g.bedrag) > 0 ? euro(g.bedrag) : '[bedrag]'} open. Dat bedrag kan niet in één keer worden betaald.`, '', `Wij stellen voor om ${Number(g.termijnbedrag) > 0 ? euro(g.termijnbedrag) : '[bedrag per maand]'} per maand te betalen, vanaf ${datum(g.vanaf, '[begindatum]')}.`, '', 'Wilt u dit voorstel schriftelijk bevestigen? En wilt u zolang wij betalen geen extra kosten in rekening brengen?'],
    pauze: [wij, '', `Wij zetten alle inkomsten, uitgaven en schulden op een rij. Daar hebben wij tijd voor nodig. Wij vragen u om tot ${datum(g.tot, '[datum]')} geen verdere stappen te nemen en geen extra kosten te rekenen.`, '', 'Voor die datum hoort u van ons hoe het verder gaat.'],
    bezwaar: [`Namens ${wie} maken wij bezwaar tegen uw besluit van ${datum(g.besluitdatum, '[datum van het besluit]')} met kenmerk ${kenmerk}. ${wij}${bewind ? ' De beschikking van de rechtbank is bijgevoegd.' : ''}`, '', 'Wij zijn het niet eens met dit besluit, omdat:', of(g.reden, '[leg uit wat er niet klopt]'), '', 'Wij vragen u het besluit te herzien. Wilt u de ontvangst van dit bezwaar bevestigen?'],
  }[soort];
  const onderwerp = { bewind: bewind ? `${d.maatregel === 'curatele' ? 'Curatele' : 'Bewind'} over ${wie}` : `Hulp bij geldzaken van ${wie}`, saldo: 'Verzoek om opgave van de schuld', regeling: 'Voorstel voor betaling in delen', pauze: 'Verzoek om uitstel', bezwaar: `Bezwaar tegen uw besluit met kenmerk ${kenmerk}` }[soort];
  return { titel: b.titel, tekst: [of(kantoor.naam, '[naam van je kantoor]'), of(kantoor.adres, '[adres]'), of(kantoor.plaats, '[postcode en plaats]'), ...(kantoor.telefoon ? [`Telefoon: ${kantoor.telefoon}`] : []), '', 'Aan:', of(g.wie, '[naam van de organisatie]'), '', datumTekst(vandaag(nu)), '',
    `Betreft: ${onderwerp}`, `Uw kenmerk: ${kenmerk}`, `Ons kenmerk: ${of(c.title, '[dossiernummer]')}`, '', 'Geachte heer of mevrouw,', '', ...lijf, '', 'Met vriendelijke groet,', '', '', '[handtekening]', of(kantoor.naam, '[naam van je kantoor]')].join('\n') };
}

// ── Stukken ──
const lijstPosten = (regels, bij) => {
  const per = {}; for (const r of regels) if (isInkomst(r.post) === bij && r.post !== SPAREN[0]) per[r.post] = (per[r.post] || 0) + perMaand(r);
  return (bij ? INKOMSTEN : UITGAVEN).filter(([id]) => per[id]).map(([id, naam]) => rij(naam, euro(per[id])));
};
const lijstSchulden = (s = []) => (s.length ? s.map((x) => `${of(x.wie, 'Onbekend')}${x.kenmerk ? ` (${x.kenmerk})` : ''}: ${Number(x.bedrag) > 0 ? euro(x.bedrag) : 'bedrag nog niet bekend'}, ${(SCHULDSTATUS[x.status] || SCHULDSTATUS.nieuw).toLowerCase()}${Number(x.aflossing) > 0 ? `, ${euro(x.aflossing)} per maand` : ''}`) : ['Geen schulden bekend.']);
const basis = (c) => [rij('Cliënt', naamVan(c)), rij('Dossier', of(c.title, '–')), rij('Maatregel', MAATREGELEN[c.dossier?.maatregel] || MAATREGELEN.bewind), ...(c.dossier?.bm ? [rij('Nummer van de rechtbank', c.dossier.bm)] : []), ...(isDatum(c.dossier?.start) ? [rij('Gestart op', datumTekst(c.dossier.start))] : [])];
const samen = (d) => { const b = budget(d.budget); return [rij('Inkomsten', euro(b.in)), rij('Uitgaven', euro(b.uit)), ...(b.sparen ? [rij('Opzij voor later', euro(b.sparen))] : []), rij(b.over < 0 ? 'Tekort' : 'Over', euro(Math.abs(b.over)))]; };

export const STUKKEN = {
  client: { titel: 'Overzicht voor de cliënt', uitleg: 'In gewone taal: wat komt binnen, wat gaat eruit en wat loopt er nog. Je bent verplicht de cliënt inzicht te geven.' },
  boedel: { titel: 'Concept voor de boedelbeschrijving', uitleg: 'Met de posten van het formulier. Neem het over in Mijn CBM.' },
  plan: { titel: 'Concept voor het plan van aanpak', uitleg: 'Bij problematische schulden, uiterlijk tegelijk met de boedelbeschrijving.' },
  machtiging: { titel: 'Concept voor een machtigingsverzoek', uitleg: 'Voor een uitgave boven € 2.000 of een andere grote beslissing.', velden: ['doel', 'bedrag', 'waarom'] },
  verantwoording: { titel: 'Rekening en verantwoording', uitleg: 'De totalen per post, in de volgorde van het formulier.', velden: ['jaar'] },
  overdracht: { titel: 'Overdracht aan een collega of ander kantoor', uitleg: 'Alles van deze cliënt op een rij.' },
};
/** extra: { acties, taken, notities, toeslagen } — wat er verder in het dossier staat. */
export function stuk(soort, c = {}, g = {}, extra = {}, nu = new Date()) {
  const s = STUKKEN[soort], d = c.dossier || {}, regels = d.budget || [], b = budget(regels), t = schuldTotaal(d.schulden);
  if (!s) throw new Error(`onbekend stuk: ${soort}`);
  const uit = [];
  if (soort === 'client') {
    const leef = regels.filter((r) => r.post === 'leefgeld');
    uit.push(`Beste ${of(c.first_name, '[naam]')},`, '', 'Dit is jouw overzicht. Zo staat het er nu voor.', ...kop('Dit komt er elke maand binnen'), ...lijstPosten(regels, true), rij('Samen', euro(b.in)), ...kop('Dit gaat er elke maand uit'), ...lijstPosten(regels, false), rij('Samen', euro(b.uit)));
    if (b.sparen) uit.push('', `We zetten elke maand ${euro(b.sparen)} opzij voor later.`);
    if (leef.length) uit.push(...kop('Jouw leefgeld'), ...leef.map((r) => `Je krijgt ${euro(r.bedrag)} ${({ week: 'per week', vier: 'per 4 weken', maand: 'per maand', kwartaal: 'per kwartaal', jaar: 'per jaar' })[r.per] || 'per maand'}${d.leefgelddag ? `, op ${d.leefgelddag}` : ''}.`), 'Hiervan betaal je je boodschappen en andere kleine dingen.');
    uit.push(...kop('Jouw schulden'), ...(t.aantal ? [`Je hebt nu ${t.aantal === 1 ? '1 schuld' : `${t.aantal} schulden`}. Samen is dat ${euro(t.bedrag)}${t.onbekend ? `. Van ${t.onbekend} weten we het bedrag nog niet` : ''}.`, ...(t.aflossing ? [`We betalen daar elke maand ${euro(t.aflossing)} van terug.`] : [])] : ['Je hebt geen schulden die wij kennen.']));
    if (extra.acties?.length) uit.push(...kop('Hier zijn we mee bezig'), ...extra.acties.map((a) => `- ${a}`));
    uit.push('', 'Klopt er iets niet? Of heb je een vraag? Laat het ons weten.');
  } else if (soort === 'boedel' || soort === 'plan') {
    uit.push(...basis(c));
    if (soort === 'boedel') uit.push(...kop('Inkomsten per maand'), ...lijstPosten(regels, true), rij('Totaal', euro(b.in)), ...kop('Uitgaven per maand'), ...lijstPosten(regels, false), rij('Totaal', euro(b.uit)), ...kop('Bank- en spaarrekeningen op de startdatum'), of(d.bezit, '[rekening, saldo op de startdatum]'), ...kop('Schulden'), ...lijstSchulden(d.schulden), rij('Totaal', euro(t.bedrag)), ...kop('Nog toevoegen als het er is'), '- Waardevolle spullen, aandelen en verzekeringen met een waarde', '- Eigen woning: WOZ-beschikking en stand van de hypotheek', '- Vorderingen: geld dat de cliënt nog krijgt', '- Persoonsgebonden budget: de beschikking', '- Een kopie van elk bankafschrift met het saldo op de startdatum');
    else uit.push(...kop('Situatie'), ...samen(d), ...kop('Schulden'), ...lijstSchulden(d.schulden), rij('Totaal', euro(t.bedrag)), ...kop('Aanpak'), `1. Inkomen op orde: ${of(extra.toeslagen, '[toeslagen en regelingen nakijken]')}`, `2. Schulden in beeld: ${t.opvragen ? `van ${t.opvragen} schulden vragen we de opgave nog op` : 'alle opgaven zijn opgevraagd'}.`, `3. Schuldhulp: ${of(g.route, '[aangemeld bij de gemeente op … / de gemeente voert de schuldhulp uit]')}`, '4. Geen nieuwe schulden: vaste lasten gaan direct van de beheerrekening, met leefgeld op een vaste dag.', '5. Naar zelfstandigheid: [wat kan de cliënt zelf, wat leert de cliënt]');
  } else if (soort === 'machtiging') {
    uit.push(...basis(c), ...kop('Verzoek'), `Wij vragen toestemming voor: ${of(g.doel, '[wat wil je kopen of regelen]')}`, rij('Bedrag', Number(g.bedrag) > 0 ? euro(g.bedrag) : '[bedrag]'), ...kop('Waarom'), of(g.waarom, '[waarom is dit nodig en waarom nu]'), ...kop('Financiële situatie'), ...samen(d), rij('Openstaande schulden', euro(t.bedrag)), rij('Vermogen onder bewind', of(d.bezit, '[saldo van de rekeningen]')), ...kop('Bijlagen'), '- Offerte of overeenkomst', '- Akkoord van de cliënt, als dat kan', '', 'Dien bij de volgende rekening en verantwoording de factuur in.');
  } else if (soort === 'verantwoording') {
    const j = d.jaren?.[g.jaar];
    uit.push(...basis(c), rij('Periode', j?.van ? `${datumTekst(j.van)} tot en met ${datumTekst(j.tot)}` : `${of(g.jaar, '[jaar]')}`));
    if (!j) uit.push('', 'Lees eerst de bankafschriften van dit jaar in, bij Afschriften.');
    else {
      const deel = (lijst, o) => lijst.filter(([id]) => o[id]).map(([id, naam]) => rij(naam, euro(o[id])));
      uit.push(...kop('Netto-inkomen (A)'), ...deel(INKOMSTEN, j.in), rij('Totaal A', euro(j.totaalIn)), ...kop('Uitgaven (B)'), ...deel(UITGAVEN, j.uit), rij('Totaal B', euro(j.totaalUit)), ...kop('Rekeningen'), rij('Saldo aan het begin', j.begin == null ? '[vul in]' : euro(j.begin)), rij('Saldo aan het eind', j.eind == null ? '[vul in]' : euro(j.eind)), rij('Verschil tussen A en B', euro(j.totaalIn - j.totaalUit)),
        ...(j.eigen ? [rij('Van of naar eigen rekeningen die niet zijn ingelezen', euro(j.eigen))] : []), ...kop('Schulden aan het eind'), ...lijstSchulden(d.schulden));
    }
  } else {
    uit.push(...basis(c), ...(c.background ? [rij('Achtergrond', c.background)] : []), ...kop('Budget per maand'), ...lijstPosten(regels, true), ...lijstPosten(regels, false), ...samen(d), ...kop('Schulden'), ...lijstSchulden(d.schulden), ...kop('Toeslagen'), of(extra.toeslagen, 'Nog niet nagekeken.'),
      ...kop('Termijnen'), ...termijnen(d, nu).map((x) => `${x.titel}: ${x.klaar ? 'klaar' : datumTekst(x.datum)}`), ...kop('Lopende acties'), ...(extra.acties?.length ? extra.acties : ['Geen.']), ...kop('Open taken'), ...(extra.taken?.length ? extra.taken : ['Geen.']), ...kop('Laatste notities'), ...(extra.notities?.length ? extra.notities : ['Geen.']));
  }
  return { titel: `${s.titel}${soort === 'verantwoording' && g.jaar ? ` ${g.jaar}` : ''}`, tekst: uit.join('\n').trim(), bron: soort === 'client' ? BRON.aanbevelingen : BRON.formulieren };
}
