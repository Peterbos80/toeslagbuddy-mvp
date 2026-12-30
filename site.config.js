// Instellingen van de site. Pas dit bestand aan voordat je live gaat.
// Lege waarden ('') betekenen: uitgeschakeld. Er wordt dan niets getoond of geladen.

const config = {
  naam: 'ToeslagBuddy',
  // Je eigen domein bij TransIP, zonder slash aan het eind.
  url: 'https://www.toeslagbuddy.nl',
  contactEmail: 'info@toeslagbuddy.nl',
  // Waar de site draait: 'github-pages' of 'transip'. Staat in de privacyverklaring.
  hosting: 'github-pages',

  // Bedrijfsgegevens. Wettelijk verplicht op de site (art. 3:15d BW) en
  // gebruikt in de footer, de colofon, de privacyverklaring en de Pro-voorwaarden.
  // Een leeg KvK-nummer geeft een waarschuwing bij het bouwen.
  bedrijf: {
    // true = particulier initiatief zonder KvK-inschrijving (geen bedrijf). Dan geen
    // KvK/btw/vestiging op de site, maar wel de naam van de beheerder (AVG: wie is
    // verantwoordelijk voor de gegevens). Betaalde abonnementen (Pro, Familie)
    // kunnen dan niet: daarvoor vraagt een betaaldienst als Mollie een KvK-nummer.
    particulier: true,
    naam: 'Peter Bos', // beheerder (particulier) of naam zoals ingeschreven bij de KvK
    handelsnaam: 'ToeslagBuddy',
    vestigingsplaats: '', // bijv. 'Utrecht'
    adres: '', // optioneel: volledig vestigingsadres (straat, postcode, plaats); zie docs/compliance-checklist.md
    kvk: '', // KvK-nummer (8 cijfers)
    btwId: '', // btw-identificatienummer (NL…B..), NIET je omzetbelastingnummer
    // Doorgestuurd adres; NOOIT je privé-adres. Alleen info@, privacy@ en security@
    // op toeslagbuddy.nl mogen op de site staan (dat controleert een test).
    email: 'info@toeslagbuddy.nl',
  },

  // Vindbaarheid. De IndexNow-sleutel is openbaar (hij staat als bestand op de
  // site): daarmee melden we gewijzigde pagina's na elke publicatie bij Bing,
  // Yandex, Seznam en Naver. Voor Google en Bing Webmaster Tools: plak hier
  // de verificatiecode uit je eigen account (alleen de code, niet de hele tag).
  vindbaar: {
    indexnowSleutel: '32a0a0b283390f0207c2e4ff52850c18',
    google: '_cxvcMJdG-eH64iHGru2SlNocNiMWsetwad0n1HzAEw', // Search Console → HTML-tag → de waarde van content="…"
    bing: 'F72FF4C8311F35E3F5ACE9E0629CA2AD', // Bing Webmaster Tools → de waarde van content="…"
    // Overige verificatie-meta-tags (bijv. van een partnernetwerk), op de startpagina
    extra: [
      { name: '7a487fee3dd8d74', content: '1379a1855ad3155a2c71bd281ccd3445' }, // partnernetwerk, 22-12-2026
      { name: 'google-site-verification', content: 'wnQW9dIfIJ6QlgSWD9Q_LmJw2z82I7SOYXp4z-LVNAU' }, // serviceaccount dat de zoekcijfers leest, 27-12-2026: laten staan
    ],
  },

  // Statistieken zonder cookies (geen cookiebanner nodig).
  // Vul bijvoorbeeld je Plausible-domein in, of je GoatCounter-code.
  analytics: {
    plausibleDomain: '',
    goatcounterCode: 'toeslagbuddy',
  },

  // Google AdSense. Laat leeg tot je account is goedgekeurd.
  // Let op: voor advertenties in de EU is een door Google gecertificeerde
  // toestemmingsmelding (CMP) verplicht. Zet in AdSense onder
  // 'Privacy en berichten' de Europese toestemmingsmelding aan.
  adsense: {
    client: 'ca-pub-8075619682136205', // AdSense-uitgevers-ID (niet geheim)
    slotInhoud: '', // advertentieblok halverwege de pagina
    slotOnder: '', // advertentieblok onder de uitleg
  },

  // Partnerlinks (affiliate). Aanmelden via bijv. Daisycon, TradeTracker of Awin.
  // Een blok wordt alleen getoond als de url is ingevuld.
  partners: {
    zorgverzekering: {
      url: '',
      titel: 'Bespaar op je zorgverzekering',
      tekst: 'Vergelijk de premie en wat er vergoed wordt. Overstappen kan elk jaar tot en met 31 december.',
      knop: 'Vergelijk zorgverzekeringen',
      punten: ['Het basispakket is bij elke verzekeraar hetzelfde', 'Je nieuwe verzekeraar zegt je oude verzekering voor je op', 'Vergelijken is gratis en zonder verplichtingen'],
      voet: 'Kies je ook een ander eigen risico? Reken het eerst na met onze rekenhulp eigen risico.',
    },
    energie: {
      url: '',
      titel: 'Energierekening omlaag',
      tekst: 'Vergelijk de prijzen van energieleveranciers op je eigen adres en zie of overstappen voor jou loont.',
      knop: 'Vergelijk energie',
      punten: ['Vergelijken is gratis en zonder verplichtingen', 'Je nieuwe leverancier zegt je oude contract voor je op', 'Je stroom en gas lopen gewoon door'],
      voet: 'Heb je een vast contract? Kijk eerst of er een opzegvergoeding geldt.',
    },
    verduurzamen: {
      url: '',
      titel: 'Vergelijk offertes voor je woning',
      titelEen: 'Offerte voor je woning',
      tekst: 'Vraag meer dan één offerte aan voor isolatie of een warmtepomp. Zo zie je wat een normale prijs is.',
      knop: 'Vergelijk offertes',
      punten: ['Offertes aanvragen is gratis', 'Vraag of het bedrijf aan de eisen voor de ISDE-subsidie voldoet'],
      voet: 'Check eerst of je gemeente ook subsidie geeft. Die moet je soms vóór de opdracht aanvragen.',
    },
    internet: {
      url: '',
      titel: 'Goedkoper internet en tv',
      tekst: 'Check of je bij een andere aanbieder minder betaalt voor hetzelfde abonnement.',
      knop: 'Vergelijk internet',
      punten: ['Vergelijken is gratis en zonder verplichtingen', 'Je nieuwe aanbieder regelt de overstap', 'Let op de prijs na de actieperiode'],
    },
    mobiel: {
      url: '',
      titel: 'Goedkoper bellen en internetten',
      tekst: 'Is je toestel afbetaald? Vergelijk sim only: dan betaal je alleen voor je bundel.',
      knop: 'Vergelijk sim only',
      punten: ['Je nummer kun je houden', 'Er zijn ook bundels die je elke maand kunt opzeggen'],
      voet: 'Kijk eerst in de app van je aanbieder hoeveel data je echt gebruikt.',
    },
    verzekeringen: {
      url: '',
      titel: 'Betaal je te veel voor je verzekeringen?',
      tekst: 'Vergelijk je auto-, inboedel- of aansprakelijkheidsverzekering. Let op dezelfde dekking.',
      knop: 'Vergelijk verzekeringen',
      punten: ['Na het eerste jaar kun je meestal elke maand opzeggen', 'Kijk ook of je niet dubbel verzekerd bent'],
    },
    laadpaal: {
      url: '',
      titel: 'Laadpaal aan huis',
      tekst: 'Voor de vergoeding voor thuisladen moet je laadpaal een eigen goedgekeurde meter hebben (MID). Vraag daar altijd naar.',
      knop: 'Vergelijk laadpalen',
      punten: ['Vraag om een laadpaal met MID-meter', 'Laat de prijs inclusief installatie noemen'],
    },
    verhuizen: {
      url: '',
      titel: 'Hulp bij je verhuizing',
      tekst: 'Vraag meer dan één offerte aan, dan zie je wat een normale prijs is.',
      knop: 'Vergelijk verhuizers',
      punten: ['Offertes aanvragen is gratis', 'Vraag of het bedrijf verzekerd is voor schade'],
    },
    belastinghulp: {
      url: '',
      titel: 'Hulp bij je aangifte',
      tekst: 'Laat je aangifte en toeslagen controleren, zodat je niet hoeft terug te betalen.',
      knop: 'Bekijk hulp bij aangifte',
    },
    boekhouden: {
      url: '',
      titel: 'Boekhouding die je inkomen bijhoudt',
      tekst: 'Met een boekhoudprogramma zie je elke maand je winst. Zo schat je je jaarinkomen voor je toeslagen beter.',
      knop: 'Bekijk boekhoudprogramma’s',
    },
    kinderopvang: {
      url: '',
      titel: 'Kinderopvang vergelijken',
      tekst: 'Zoek opvang in de buurt en vergelijk uurprijzen met het maximum van de toeslag.',
      knop: 'Vergelijk kinderopvang',
    },
  },

  // Supabase (EU, Frankfurt): Pro-accounts, /beheer/ én de formulieren op de
  // site (contact, pilot, abonnement, wachtlijst). Formulieren schrijven naar de
  // tabel berichten; een Edge Function stuurt ze door naar je privé-adres, dat
  // alleen als geheim in Supabase staat. Zie docs/pro-accounts.md en docs/email.md.
  // Leeg = formulieren tonen "mail naar info@toeslagbuddy.nl" en Pro draait
  // alleen als demo (?demo=1). De 'anon key' is bedoeld om publiek te zijn; de
  // beveiliging zit in de databaseregels. Zet hier NOOIT de service_role key.
  pro: {
    supabaseUrl: 'https://iirpclnddwdeoptbbhul.supabase.co', // bijv. 'https://abcdefgh.supabase.co'
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImlpcnBjbG5kZHdkZW9wdGJiaHVsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc5NTQ0OTgsImV4cCI6MjExMzUzMDQ5OH0.OlluUHqpQ9LN-vZ3Nvq2vrGEwn2VBaI5Z-cTy3R4UkA',
    proefDagen: 7,
    prijsPerMaand: 99, // minimumprijs per kantoor excl. btw (voor de MRR-schatting in /beheer/)
  },

  // Realistische AI-presentatoren (HeyGen). Kies per persona een stock-avatar
  // en een Nederlandse stem; zie docs/ai-video.md. Leeg = getekende persona.
  video: {
    avatars: {
      buddy: { avatarId: '', voiceId: '' },
      sanne: { avatarId: '', voiceId: '' },
      dani: { avatarId: '', voiceId: '' },
      mo: { avatarId: '', voiceId: '' },
      ilse: { avatarId: '', voiceId: '' },
      karin: { avatarId: '', voiceId: '' },
      henk: { avatarId: '', voiceId: '' },
    },
  },

  // Instagram. De posts worden gemaakt door social/render.js en dagelijks
  // geplaatst door .github/workflows/instagram.yml (zie docs/instagram.md).
  instagram: {
    account: '', // je Instagram-gebruikersnaam zonder @, bijv. 'toeslagbuddy'
    startDatum: '2026-10-05', // maandag waarop de kalender begint
    weken: 6, // 3 posts per week; na 6 weken nieuwe feiten/persona's toevoegen in social/
  },

  // Nieuwsbrief (bijv. MailerLite, Brevo of Laposta). Vul de form-action URL in.
  nieuwsbrief: {
    formAction: '',
    emailVeld: 'email',
  },

  // Beoordelingen (/beoordelingen/). Vul bij trustpilot het adres van je eigen
  // Trustpilot-pagina in (https://nl.trustpilot.com/review/toeslagbuddy.nl); de
  // link verschijnt dan voor iedereen, ongeacht de score. Een gemiddelde tonen
  // we pas vanaf `minimum` beoordelingen.
  // BriefBuddy met AI-model. supabase-installeren.yml zet dit zelf op true zodra de sleutel
  // van Cloudflare er is; dan verschijnen de knop, de uitleg en de privacytekst tegelijk.
  briefAi: true,
  reviews: {
    trustpilot: '',
    minimum: 5,
  },
};

// De tests draaien altijd op een site zónder Supabase; waar een test Supabase
// nodig heeft, bootst hij het zelf na. Zet TB_ZONDER_SUPABASE=1 (zie package.json).
if (typeof process !== 'undefined' && process.env && process.env.TB_ZONDER_SUPABASE === '1') {
  config.pro.supabaseUrl = '';
  config.pro.supabaseAnonKey = '';
}

export default config;
