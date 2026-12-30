// Verkoop, deel 2: elk kantoor door de gratis maand helpen, zonder dat de eigenaar iets hoeft te doen.
// Vier vaste mails over het eigen account, elk hoogstens één keer (agents.kantoormails_klaarzetten):
// welkom, hulp als er na vijf dagen nog niets in staat, een week van tevoren, en als de maand voorbij is.
// De inhoud van het CRM kunnen we niet lezen; we tellen alleen hoeveel cliënten er versleuteld in staan.
import { CONTROLEPAGINA, EERLIJK } from '../veiligemail.js';
import { PRIJS } from '../prijzen.js';

const SITE = 'https://www.toeslagbuddy.nl', CRM = `${SITE}/crm/kantoor/`;
const datum = (d) => new Date(d).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Europe/Amsterdam' });
const voet = `

Groet,
Peter Bos
ToeslagBuddy
info@toeslagbuddy.nl

Je krijgt deze mail omdat je kantoor een account heeft bij ToeslagBuddy. We sturen er hoogstens vier.
${EERLIJK}
Is deze mail echt van ons? Dat zie je op ${CONTROLEPAGINA}`;

export function kantoormail({ stap, naam, eind, clienten = 0 }) {
  const T = {
    welkom: ['Je CRM is open', `Het CRM van ${naam} is open. Je gebruikt het gratis tot en met ${datum(eind)}.

Zo begin je:
1. Ga naar ${CRM}
2. Kies het kantoorwachtwoord en bewaar de herstelcode. Zonder die twee kan niemand erbij, ook wij niet.
3. Klik op "Lijst uit Excel inlezen". Je cliënten staan er dan in één keer in, met wat ze nu mislopen.`],
    hulp: ['Lukt het met je lijst?', `Er staan nog geen cliënten in het CRM van ${naam}. Meestal zit het lastigste stukje in de export uit je huidige programma.

Begin klein: zet drie cliënten in Excel met een nummer, leeftijd en inkomen. Lees dat bestand in en kijk wat je ziet:
${CRM}

Loop je ergens vast? Antwoord even wat je op je scherm ziet.`],
    bijna: ['Je gratis maand loopt bijna af', `Je gebruikt het CRM gratis tot en met ${datum(eind)}. Daarna stopt het vanzelf. Je hoeft niets op te zeggen.${clienten ? ` Er ${clienten === 1 ? 'staat nu 1 cliënt' : `staan nu ${clienten} cliënten`} in.` : ''}

Wil je verder? Klik in het CRM op "Kantoor beheren" en dan op "Ik wil doorgaan":
${CRM}

Het kost € ${PRIJS.klein} per maand tot ${PRIJS.tot} cliënten, of € ${PRIJS.kantoor} voor je hele kantoor, met al je collega's.

Stop je liever? Download dan eerst je gegevens, op dezelfde plek.`],
    voorbij: ['Je gratis maand is voorbij', `Het CRM van ${naam} staat nu op alleen lezen. Tot 30 dagen na ${datum(eind)} kun je alles nog downloaden of wissen. Daarna halen wij het weg:
${CRM}

Toch verder? Dat kan met één klik bij "Kantoor beheren".

Eén vraag: wat hield je tegen? Eén zin is genoeg, daar leer ik van. Dit is mijn laatste mail hierover.`],
  };
  const [onderwerp, tekst] = T[stap];
  return { onderwerp, tekst: `Hallo,\n\n${tekst}${voet}` };
}

/** Hoe staan de kantoren ervoor? Alleen aantallen, zonder namen. */
export function stand(rijen, nu) {
  const uit = { getekend: rijen.length, gratis: 0, gevuld: 0, stil: 0, wil_door: 0, gestopt: 0, actief: 0, clienten: 0 };
  for (const r of rijen) {
    uit.clienten += Number(r.clienten) || 0;
    if (r.soort === 'actief') uit.actief++;
    else if (r.wil_door) uit.wil_door++;
    else if (new Date(r.eind) <= nu) uit.gestopt++;
    else { uit.gratis++; if (r.clienten > 0) { uit.gevuld++; if (nu - new Date(r.laatst) > 10 * 86400000) uit.stil++; } }
  }
  return uit;
}

export async function kantoren({ opslag, verstuur, nu }) {
  const s = stand(await opslag.sql('select * from agents.kantoren_nu()'), nu);
  await opslag.onthoud('kantoren', { op: nu.toISOString(), ...s });
  const besluiten = s.wil_door ? [{ sleutel: 'kvk-kantoor', soort: 'dienst', vraag: `${s.wil_door === 1 ? 'Een kantoor wil' : `${s.wil_door} kantoren willen`} betalen voor het CRM. Schrijf je je in bij de KvK?`,
    toelichting: 'Dit is het bewijs waar we op wachtten. Zonder inschrijving mag je geen factuur sturen. Het kantoor werkt twee maanden gratis door, dus je hebt tijd.', invoer: { kantoren: s.wil_door } }] : [];
  let goed = 0, fout = 0;
  if (verstuur) for (const k of await opslag.sql('select * from agents.kantoormails_klaarzetten(10)')) {
    const waar = `organisatie = '${String(k.organisatie).replace(/[^0-9a-f-]/g, '')}' and stap = '${String(k.stap).replace(/[^a-z]/g, '')}'`;
    const r = await verstuur({ adres: k.adres, ...kantoormail(k) });
    // Zeker geweigerd: later opnieuw. Onzeker: laten staan, liever niet dan dubbel.
    if (r === 'ok') { goed++; await opslag.sql(`update agents.kantoormails set status = 'verstuurd', op = now() where ${waar}`); }
    else { fout++; if (r === 'geweigerd') await opslag.sql(`delete from agents.kantoormails where ${waar} and status = 'bezig'`); }
  }
  const zin = s.getekend ? `${s.getekend} kantoren: ${s.gratis} in de gratis maand (${s.gevuld} met cliënten), ${s.wil_door} willen door, ${s.gestopt} gestopt.` : 'Nog geen kantoor met een getekende overeenkomst.';
  return { samenvatting: `${zin}${goed ? ` ${goed} mails verstuurd.` : ''}`, nieuw: goed + s.wil_door, besluiten, let_op: fout ? `${fout} mails aan kantoren niet verstuurd.` : '' };
}
