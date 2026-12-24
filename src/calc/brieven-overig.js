// Brieven aan je energie- of warmtebedrijf. De tekst volgt de rechten die de ACM
// noemt (gecontroleerd 24 december 2026). Er wordt niets verstuurd of bewaard.
const schoon = (s, max = 120) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, max);
const bedragTekst = (n) => `€ ${Number(n).toLocaleString('nl-NL', { minimumFractionDigits: Number(n) % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;

export const ENERGIE_BRIEVEN = {
  regeling: 'Ik wil in delen betalen',
  schuldhulp: 'Ik heb schuldhulp aangevraagd',
  uitleg: 'De rekening klopt niet of is onduidelijk',
};

export function energieBrief({ soort = 'regeling', warmte = false, bedrijf, klantnummer, bedrag, perMaand, naam, plaats, nu = new Date() }) {
  const wat = warmte ? 'warmterekening' : 'energierekening';
  const levering = warmte ? 'warmte' : 'stroom en gas';
  const datum = nu.toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric' });
  const b = Number(String(bedrag ?? '').replace(',', '.'));
  const m = Number(String(perMaand ?? '').replace(',', '.'));
  const heeftB = Number.isFinite(b) && b > 0;
  const heeftM = Number.isFinite(m) && m > 0;
  const kern = {
    regeling: {
      onderwerp: `verzoek om een betalingsregeling voor mijn ${wat}`,
      tekst: [
        `Ik kan mijn ${wat}${heeftB ? ` van ${bedragTekst(b)}` : ''} niet in één keer betalen. Ik wil de rekening wel betalen en vraag u daarom om een betalingsregeling.`,
        heeftM ? `Ik kan ${bedragTekst(m)} per maand betalen, naast mijn gewone maandbedrag.` : 'Ik bespreek graag met u welk bedrag per maand voor mij haalbaar is.',
        'Wilt u mij schriftelijk laten weten of u akkoord bent, en tot die tijd geen extra kosten rekenen?',
        `Omdat ik met u in overleg ben over een betalingsregeling, ga ik ervan uit dat u mijn ${levering} niet afsluit.`,
      ],
    },
    schuldhulp: {
      onderwerp: `aanmelding bij schuldhulpverlening, ${wat}`,
      tekst: [
        `Ik kan mijn ${wat}${heeftB ? ` van ${bedragTekst(b)}` : ''} nu niet betalen. Ik heb mij aangemeld voor schuldhulpverlening bij mijn gemeente. Het bewijs van die aanmelding stuur ik mee.`,
        `Wilt u mijn ${levering} niet afsluiten zolang mijn aanvraag loopt, en mij dit schriftelijk bevestigen?`,
        'Heeft u meer informatie nodig? Neem dan contact met mij op.',
      ],
    },
    uitleg: {
      onderwerp: `klacht over mijn ${wat}`,
      tekst: [
        `Ik ben het niet eens met mijn ${wat}${heeftB ? ` van ${bedragTekst(b)}` : ''}, of ik begrijp niet hoe u aan dit bedrag komt.`,
        'Wilt u mij een duidelijke berekening sturen, met de meterstanden, de tarieven en de vaste kosten?',
        ...(warmte ? ['Wilt u daarbij ook laten zien dat uw tarieven niet hoger zijn dan de maximumtarieven van de Autoriteit Consument en Markt (ACM)?'] : []),
        `Zolang u mijn klacht behandelt, vraag ik u om geen extra kosten te rekenen en mijn ${levering} niet af te sluiten.`,
      ],
    },
  }[soort] || null;
  if (!kern) throw new Error(`onbekende brief: ${soort}`);
  return {
    onderwerp: kern.onderwerp,
    tekst: [
      `Aan: ${schoon(bedrijf) || `[naam van je ${warmte ? 'warmtebedrijf' : 'energieleverancier'}]`}`,
      `Klantnummer: ${schoon(klantnummer, 40) || '[je klantnummer]'}`,
      '',
      `${schoon(plaats, 60) || '[je woonplaats]'}, ${datum}`,
      '',
      `Onderwerp: ${kern.onderwerp}`,
      '',
      'Geachte heer, mevrouw,',
      '',
      ...kern.tekst.flatMap((t) => [t, '']),
      'Met vriendelijke groet,',
      '',
      schoon(naam, 80) || '[je naam]',
      '[je adres en telefoonnummer]',
    ].join('\n'),
  };
}
