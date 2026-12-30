// Sales: aanvragen verwerken, voorstellen klaarzetten en kansen opvolgen.
// Reclame per e-mail mag alleen met toestemming vooraf (Telecommunicatiewet art. 11.7). Daarom:
//  - wie zelf iets aanvraagt of aan de telefoon ja zegt, krijgt automatisch hoogstens drie mails;
//  - voor alle anderen maakt deze agent een belbriefje en een brief op papier.
import { CONTROLEPAGINA, EERLIJK } from '../veiligemail.js';
import { rechtsvorm } from '../kern.js';
import { GRATIS_TEKST, PLANNEN, PLANVRAAG, PRIJS } from '../prijzen.js';

const SITE = 'https://www.toeslagbuddy.nl';

const veld = (tekst, naam) => String(tekst || '').match(new RegExp(`^${naam}[^:\\n]*:\\s*(.+)$`, 'im'))?.[1]?.trim() || '';

export function antwoord({ organisatie }) {
  return `Beste lezer,

Dank voor je aanmelding${organisatie ? ` namens ${organisatie}` : ''}. Je kunt direct beginnen: ${SITE}/hulpverleners/

1. Zet een export van je cliëntenlijst klaar (Excel of CSV). Namen zijn niet nodig, een nummer is genoeg.
2. De controle gebeurt in je eigen browser. Er gaat niets naar ons toe.
3. Je krijgt een lijst met gemiste toeslagen en te hoge voorschotten.

De controle is gratis en je zit nergens aan vast. Zo test je hem vier weken met je team: ${SITE}/hulpverleners/pilot/
Mag ik je over twee weken vragen wat het opleverde en wat er mist?

Wil je met je hele kantoor in het CRM werken? Dat kost € ${PRIJS.klein} per maand tot ${PRIJS.tot} cliënten, of € ${PRIJS.kantoor} per maand voor het hele kantoor. Al je collega's horen erbij. ${GRATIS_TEKST[0].toUpperCase()}${GRATIS_TEKST.slice(1)} en daarna stopt het vanzelf, tenzij je zelf ja zegt. Bekijk het hier: ${SITE}/hulpverleners/#crm

Groet,
Peter Bos
ToeslagBuddy`;
}

// Vaste antwoorden uit het formulier; iets anders tellen we niet
const BUDGET = [[/^alleen als het gratis/i, 'gratis'], [/^tot € 15/i, 'tot-15'], [/^€ 15 tot € 35/i, '15-35'], [/^meer dan € 35/i, '35-plus'], [/^weet ik niet/i, 'weet-niet']];
// Een gekozen prijs is een aanwijzing, geen betaling: dezelfde vakken als de oude vraag, zodat de meting doorloopt
const PLAN = Object.fromEntries(PLANNEN.map((p, i) => [p, ['gratis', 'tot-15', '15-35', 'weet-niet'][i]]));
export const budgetVan = (tekst) => PLAN[veld(tekst, PLANVRAAG.replace(/[?]/g, '\\?'))] || BUDGET.find(([re]) => re.test(veld(tekst, 'Wat mag een versie')))?.[1] || null;

// De evaluatie na de pilot (/hulpverleners/pilot/): alleen vaste antwoorden tellen, vrije tekst blijft in het berichtenoverzicht
const EVALUATIE = {
  gevonden: ['Bij hoeveel cliënten vond je iets', { 'bij niemand': 'niemand', 'bij 1': '1', 'bij 2 tot 5': '2-5', 'bij meer dan 5': '5-plus' }],
  klopte: ['Klopten de meldingen', { 'ja, bijna allemaal': 'ja', 'ongeveer de helft': 'half', 'meestal niet': 'nee', 'niet vergeleken': 'niet-vergeleken' }],
  opnieuw: ['Gebruik je het volgend kwartaal', { ja: 'ja', misschien: 'misschien', nee: 'nee' }],
};
export function evaluaties(teksten) {
  const uit = { aantal: teksten.length, budget: {} };
  const tel = (o, k) => { if (k) o[k] = (o[k] || 0) + 1; };
  for (const k of Object.keys(EVALUATIE)) uit[k] = {};
  for (const t of teksten) {
    for (const [k, [vraag, opties]] of Object.entries(EVALUATIE)) tel(uit[k], opties[veld(t, vraag).toLowerCase()]);
    tel(uit.budget, budgetVan(t));
  }
  return uit;
}

export async function aanvragen({ opslag, nu }) {
  const rijen = await opslag.sql(`select b.id, b.soort, b.tekst, b.aangemaakt from public.berichten b
    where (b.soort like '%pilot%' or b.soort like '%organisatie%' or b.soort like '%zakelijk%') and b.aangemaakt > now() - interval '90 days'
      and not exists (select 1 from agents.leads l where l.bericht = b.id) order by b.aangemaakt limit 50`);
  // Alleen de naam van de organisatie gaat mee; naam en e-mailadres van de aanvrager blijven in het
  // berichtenoverzicht (en worden daar na 90 dagen gewist)
  const leads = rijen.map((b) => {
    const organisatie = veld(b.tekst, 'Organisatie').slice(0, 200);
    return {
      sleutel: `aanvraag:${b.id}`, organisatie: organisatie.length > 1 ? organisatie : 'Aanvraag via de site', segment: /kinderopvang/i.test(b.soort) ? 'kinderopvang' : /organisatie/i.test(b.soort) ? 'organisaties' : 'bewindvoerders',
      kanaal: 'site', status: 'interesse', toestemming: 'zelf_contact', koopintentie: 90, score: 90, productfit: 90, bron: 'Aanvraagformulier op de site', bericht: b.id, ...(budgetVan(b.tekst) ? { kenmerken: { budget: budgetVan(b.tekst) } } : {}), voorstel: antwoord({ organisatie }),
      vervolgactie: 'Krijgt automatisch mail; bellen mag ook', onderzocht: nu.toISOString(),
    };
  });
  return { samenvatting: leads.length ? `${leads.length} nieuwe aanvraag/aanvragen.` : 'Geen nieuwe aanvragen.', leads, nieuw: leads.length, vervolg: leads.length ? [{ sleutel: 'verkoop.mailen', soort: 'verkoop.mailen', agent: 'verkoop' }] : [] };
}

// De mailreeks: vaste teksten, kort en in gewone taal. Geen prijs, geen aanbod, geen valse claims.
const voet = (afmeld) => `

Groet,
Peter Bos
ToeslagBuddy
info@toeslagbuddy.nl

Deze mail gaat automatisch, omdat je hierom vroeg op toeslagbuddy.nl of aan de telefoon. Antwoorden lees ik zelf.
${EERLIJK}
Is deze mail echt van ons? Dat zie je op ${CONTROLEPAGINA}

Liever geen mail meer? Op deze pagina stop je het meteen:
${afmeld}`;
export function mail({ stap, segment, organisatie, afmeldcode }) {
  const lijst = ['bewindvoerders', 'sociale-diensten'].includes(segment);
  const pagina = `${SITE}${lijst ? '/hulpverleners/' : segment === 'kinderopvang' ? '/voor-organisaties/kinderopvang/' : '/voor-organisaties/'}?ref=mail`;
  const voor = organisatie && organisatie !== 'Aanvraag via de site' ? ` voor ${organisatie}` : '';
  const T = lijst ? {
    1: ['Je kunt meteen beginnen', `Leuk dat je mee wilt doen. Je kunt direct aan de slag${voor}:\n${pagina}\n\nZo werkt het:\n1. Maak een export van je cliëntenlijst (Excel of CSV). Een nummer is genoeg, namen hoeven niet.\n2. Open het bestand op de pagina. Het blijft in je eigen browser, wij zien niets.\n3. Je ziet per cliënt of er een toeslag mist of een voorschot te hoog is.\n\nKom je er niet uit? Antwoord op deze mail met wat je ziet.`],
    2: ['Lukt het met de export?', `Een paar dagen geleden stuurde ik je de controle voor je cliëntenlijst. Bij de meeste mensen zit het lastigste stukje in de export: welke kolommen heb je nodig?\n\nOp de pagina staat een voorbeeld dat je kunt openen:\n${pagina}\n\nLoop je ergens vast? Antwoord even wat je ziet.`],
    3: ['Eén vraag over de controle', `Twee weken geleden vroeg je de controle aan. Ik ben benieuwd naar één ding: wat leverde het op, of wat hield je tegen?\n\nEen zin is genoeg. Daarmee bepaal ik wat ik als eerste verbeter. Dit is mijn laatste mail hierover.`],
  } : {
    1: ['De rekenhulp voor je website', `Hier is de rekenhulp waar je om vroeg${voor}:\n${pagina}\n\nOp die pagina kopieer je één regel code. Die plak je op je website in een HTML-blok. Meer is het niet: geen account, geen cookies en elk jaar vanzelf de nieuwe bedragen.\n\nHeb je iemand die de website beheert? Stuur deze mail dan gerust door.`],
    2: ['Staat de rekenhulp er al op?', `Een paar dagen geleden stuurde ik je de rekenhulp. Lukte het plakken?\n\nIn WordPress kies je het blok ‘Aangepaste HTML’. In Wix heet het ‘HTML insluiten’, in Squarespace ‘Code’. Werkt het niet, antwoord dan met de naam van je websiteprogramma.\n\nDe code staat hier:\n${pagina}`],
    3: ['Eén vraag over de rekenhulp', `Twee weken geleden vroeg je de rekenhulp aan. Wat zou hem voor jullie nuttiger maken: jullie eigen kleuren, eigen teksten of iets anders?\n\nEen zin is genoeg. Dit is mijn laatste mail hierover.`],
  };
  const [onderwerp, tekst] = T[stap];
  return { onderwerp, tekst: `Hallo,\n\n${tekst}${voet(`${SITE}/afmelden/#${afmeldcode}`)}` };
}

export const MAX_MAILS = 40;
export async function mailen({ opslag, verstuur }) {
  if (!verstuur) return { samenvatting: 'Mailen staat uit: de Brevo-sleutel ontbreekt.', nieuw: 0, let_op: 'BREVO_API_KEY ontbreekt bij de agents.' };
  // Ruimte overlaten voor inlogcodes en herinneringen: samen nooit boven 80% van het gratis aantal
  const vandaag = Number((await opslag.sql(`select ((select count(*) from agents.mails where op > now() - interval '1 day') + (select count(*) from public.berichten where aangemaakt > now() - interval '1 day'))::int as n`))[0].n);
  const lijst = await opslag.sql(`select * from agents.mails_klaarzetten(${Math.max(0, Math.min(MAX_MAILS, 240 - vandaag))})`);
  let goed = 0, fout = 0;
  for (const l of lijst) {
    const m = mail(l);
    const r = await verstuur({ adres: l.adres, ...m, afmelden: `${SITE}/afmelden/#${l.afmeldcode}` });
    // Zeker geweigerd: later opnieuw. Onzeker (tijd verlopen): laten staan, liever niet dan dubbel.
    if (r === 'ok') { goed++; await opslag.sql(`update agents.mails set status = 'verstuurd', op = now() where lead = ${Number(l.lead)} and stap = ${Number(l.stap)}`); }
    else { fout++; if (r === 'geweigerd') await opslag.sql(`delete from agents.mails where lead = ${Number(l.lead)} and stap = ${Number(l.stap)} and status = 'bezig'`); }
  }
  return { samenvatting: lijst.length ? `${goed} mails verstuurd aan organisaties die daarom vroegen${fout ? `, ${fout} niet gelukt` : ''}.` : 'Niemand is aan de beurt voor een mail.', nieuw: goed, let_op: fout ? `${fout} mails niet verstuurd.` : '' };
}

const AANBOD = {
  kinderopvang: { wat: 'een rekenhulp voor ouders: zij zien op uw eigen website wat de opvang netto kost, met uw eigen uurtarief en de officiële bedragen van dit jaar', vraag: 'Hoe vaak vragen ouders jullie vóór de inschrijving wat de opvang netto kost?', link: '/voor-organisaties/kinderopvang/' },
  corporaties: { wat: 'een toeslagen-snelcheck voor huurders en uitleg bij brieven, om te gebruiken bij beginnende huurachterstand', vraag: 'Wat doen jullie nu als een huurder zijn huurtoeslag misloopt?', link: '/voor-organisaties/' },
  gemeenten: { wat: 'een toeslagen-snelcheck voor inwoners in begrijpelijke taal, met doorverwijzing naar uw eigen regelingen', vraag: 'Hoe weten inwoners nu welke regelingen zij missen?', link: '/voor-organisaties/' },
  'sociale-diensten': { wat: 'een controle van een hele cliëntenlijst op gemiste toeslagen, in de eigen browser en zonder dat gegevens het pand verlaten', vraag: 'Hoeveel tijd kost de toeslagencontrole bij een intake?', link: '/hulpverleners/' },
  onderwijs: { wat: 'een toeslagen-snelcheck voor studenten, met uitleg voor wie 18 wordt', vraag: 'Waar verwijzen jullie studenten met geldzorgen nu naar?', link: '/voor-organisaties/' },
};

export function voorstel(l) {
  const a = AANBOD[l.segment] || AANBOD.gemeenten;
  const vorm = rechtsvorm(l.organisatie), bellen = vorm === 'rechtspersoon' || ['gemeenten', 'sociale-diensten', 'corporaties', 'onderwijs'].includes(l.segment);
  return `${bellen ? `BELBRIEFJE (bel het algemene nummer op de contactpagina, ±3 minuten)
1. "Goedemiddag, met Peter Bos van ToeslagBuddy, een gratis site over toeslagen. Wie gaat er bij u over de informatie op de website?"
2. "${a.vraag}"
3. "Ik heb ${a.wat}. Gratis en zonder cookies. Mag ik u de link mailen?"
4. Ja: vul het mailadres in bij deze lead. De mail met de link gaat dan vanzelf. Nee: zet de lead op 'niet meer benaderen'.` : `NIET BELLEN
${vorm === 'personenzaak' ? 'Dit is een eenmanszaak, vof of maatschap.' : 'De rechtsvorm is niet bekend.'} Een eenmanszaak, vof of maatschap bellen mag alleen met toestemming. Een brief op papier mag wel.`}

BRIEF OP PAPIER (mag zonder toestemming vooraf)
Geachte heer, mevrouw,

ToeslagBuddy maakt gratis hulpmiddelen waarmee mensen zien op welke toeslagen zij recht hebben. Voor ${l.organisatie} heb ik ${a.wat}.

U kunt het bekijken op ${SITE}${a.link}. Er zijn geen kosten en u zit nergens aan vast. Ik hoor graag wat u nodig heeft om het te gebruiken, via info@toeslagbuddy.nl.

Wilt u geen post meer van ons? Laat het weten, dan schrijven wij niet meer.

Met vriendelijke groet,
Peter Bos, ToeslagBuddy`;
}

export async function voorstellen({ opslag }) {
  const staat = Number((await opslag.sql(`select count(*)::int as n from agents.leads where soort = 'klant' and status = 'gekwalificeerd' and voorstel is not null`))[0].n);
  // Nooit meer klaarzetten dan de eigenaar in een halfuur kan doen
  if (staat >= 5) return { samenvatting: `Er liggen nog ${staat} voorstellen klaar; geen nieuwe gemaakt.`, nieuw: 0 };
  const rijen = await opslag.sql(`select l.sleutel, l.soort, l.organisatie, l.website, l.segment, l.bron, l.kanaal from agents.leads l
    where l.status = 'gekwalificeerd' and l.voorstel is null and l.toestemming <> 'uitgeschreven' and l.contactroute is not null and l.soort = 'klant' order by l.koopintentie desc, l.organisatie ~* '\\m(stichting|vereniging|gemeente|b\\.?v|co.peratie)\\M' desc, l.score desc, l.id limit ${5 - staat}`);
  const leads = rijen.map((l) => { const v = voorstel(l); return { ...l, voorstel: v, vervolgactie: v.startsWith('NIET BELLEN') ? 'Alleen de brief op papier; bellen mag niet zonder toestemming' : 'Bellen (3 minuten) of de brief versturen' }; });
  return { samenvatting: leads.length ? `${leads.length} voorstellen klaargezet (belbriefje en brief).` : 'Geen gekwalificeerde leads zonder voorstel.', leads, nieuw: leads.length };
}

export async function opvolgen({ opslag }) {
  const stil = await opslag.sql(`select status, count(*)::int as n from agents.leads where status in ('interesse', 'demo', 'pilot', 'benaderd') and gewijzigd < now() - case when status = 'benaderd' then interval '14 days' else interval '7 days' end group by status`);
  const n = stil.reduce((a, r) => a + r.n, 0);
  const pilots = Number((await opslag.sql(`select count(*)::int as n from agents.leads where status in ('pilot', 'klant')`))[0].n);
  const besluiten = pilots >= 3 ? [{ sleutel: 'kvk', soort: 'dienst', vraag: 'Drie of meer organisaties doen mee aan de pilot. Wil je een betaald abonnement aanbieden?', toelichting: 'Betaald aanbieden betekent inschrijven bij de KvK (eenmalig ongeveer € 85) en facturen sturen. Tot je ja zegt blijft alles gratis.', invoer: { bij_ja: [{ titel: 'Bereid het betaalde abonnement voor', reden: 'de eigenaar zei ja: maak een stappenplan voor KvK en facturen, voorwaarden en een prijs op basis van wat deelnemers zeiden; niets live voordat de inschrijving rond is' }], bij_nee: [{ titel: 'Zoek een andere inkomstenbron bij de deelnemers', reden: 'geen abonnement: onderzoek sponsoring of doorverwijzing zonder KvK' }] } }] : [];
  const ev = evaluaties((await opslag.sql(`select tekst from public.berichten where soort = 'evaluatie-hulpverleners' and aangemaakt > now() - interval '90 days'`)).map((r) => r.tekst));
  await opslag.onthoud('opvolgen', { stil: Object.fromEntries(stil.map((r) => [r.status, r.n])), pilots, evaluatie: ev });
  return { samenvatting: n ? `${n} kansen wachten op een volgende stap (${stil.map((r) => `${r.n}× ${r.status}`).join(', ')}).` : 'Geen kansen die blijven liggen.', nieuw: n, besluiten };
}
