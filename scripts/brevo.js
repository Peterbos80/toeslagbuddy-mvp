// Brevo (EU) voor de herinneringen per e-mail: lijsten en het
// bevestigingssjabloon inrichten (idempotent, op naam) en een herinnering
// als campagne versturen. Alleen namen en id's in het log, nooit adressen.
import { EERLIJK } from '../agents/veiligemail.js';
import { LIJSTEN, campagneNaam, mailHtml } from '../src/calc/herinneringen.js';

const API = 'https://api.brevo.com/v3';
export const MAP = 'ToeslagBuddy';
export const SJABLOON = 'ToeslagBuddy: bevestig je aanmelding voor herinneringen';

export function maakBrevo({ sleutel, haal = fetch }) {
  if (!sleutel) throw new Error('BREVO_API_KEY ontbreekt');
  return async function roep(methode, pad, body) {
    const r = await haal(`${API}${pad}`, {
      method: methode,
      headers: { 'api-key': sleutel, Accept: 'application/json', ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const tekst = await r.text();
    let data = null;
    try {
      data = tekst ? JSON.parse(tekst) : null;
    } catch {
      data = null;
    }
    if (!r.ok) {
      const code = String(data?.code ?? '').slice(0, 60);
      const uitleg = String(data?.message ?? '').replace(/[^\s@]+@[^\s@]+/g, '[adres]').slice(0, 200);
      throw new Error(`Brevo ${methode} ${pad.split('?')[0]}: HTTP ${r.status} ${code} ${uitleg}`.trim());
    }
    return data;
  };
}

// Alle items van een lijst-endpoint (Brevo geeft hoogstens 50 per keer)
async function alle(roep, pad, sleutel) {
  const uit = [];
  for (let offset = 0; offset < 5000; offset += 50) {
    const d = await roep('GET', `${pad}${pad.includes('?') ? '&' : '?'}limit=50&offset=${offset}`);
    const deel = d?.[sleutel] ?? [];
    uit.push(...deel);
    if (deel.length < 50) break;
  }
  return uit;
}

/** Hoeveel mensen gaven zich zelf op voor herinneringen, per onderwerp? Maakt niets aan. */
export async function aanmeldingen(roep) {
  const bestaand = await alle(roep, '/contacts/lists', 'lists'), uit = [];
  for (const l of Object.values(LIJSTEN)) {
    const id = bestaand.find((x) => x.name === l.lijst)?.id, d = id && await roep('GET', `/contacts/lists/${id}`);
    uit.push([l.naam, Number(d?.uniqueSubscribers ?? d?.totalSubscribers ?? 0)]);
  }
  return uit;
}

export async function zorgVoorLijsten(roep) {
  const mappen = await alle(roep, '/contacts/folders', 'folders');
  const map = mappen.find((m) => m.name === MAP)?.id ?? (await roep('POST', '/contacts/folders', { name: MAP })).id;
  const bestaand = await alle(roep, '/contacts/lists', 'lists');
  const ids = {};
  for (const [sleutel, l] of Object.entries(LIJSTEN)) {
    ids[sleutel] = bestaand.find((x) => x.name === l.lijst)?.id ?? (await roep('POST', '/contacts/lists', { name: l.lijst, folderId: map })).id;
  }
  return ids;
}

export function sjabloonHtml(basis = 'https://www.toeslagbuddy.nl') {
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bevestig je aanmelding</title></head>
<body style="margin:0;padding:0;background:#f4f7f6;font-family:Arial,Helvetica,sans-serif;color:#1d2b28">
<div style="max-width:560px;margin:0 auto;padding:24px 16px">
<p style="margin:0 0 16px;font-weight:bold;color:#1f6b59">ToeslagBuddy</p>
<div style="background:#ffffff;border-radius:12px;padding:24px">
<h1 style="font-size:22px;line-height:1.3;margin:0 0 12px">Bevestig je aanmelding</h1>
<p style="font-size:16px;line-height:1.6;margin:0 0 20px">Je hebt je op toeslagbuddy.nl aangemeld voor herinneringen per e-mail. Met de knop bevestig je dat. Pas daarna sturen we je iets.</p>
<p style="margin:0 0 20px"><a href="{{ doubleoptin }}" style="display:inline-block;background:#1f6b59;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px">Ja, stuur me herinneringen</a></p>
<p style="font-size:14px;line-height:1.6;margin:0">Heb je je niet aangemeld? Dan hoef je niets te doen: zonder bevestiging krijg je geen mail van ons.</p>
</div>
<p style="font-size:13px;line-height:1.5;color:#4a5a56;margin:16px 0 0">${EERLIJK} <a href="${basis}/over/#mail" style="color:#1f6b59">Zo zie je of een mail echt van ons is</a>.</p>
<p style="font-size:13px;line-height:1.5;color:#4a5a56;margin:16px 0 0">ToeslagBuddy is een gratis particulier initiatief. Meer over je gegevens: <a href="${basis}/privacy/" style="color:#1f6b59">${basis.replace(/^https:\/\//, '')}/privacy/</a></p>
</div>
</body></html>`;
}

export async function zorgVoorSjabloon(roep, { afzender, basis }) {
  const bestaand = await alle(roep, '/smtp/templates?templateStatus=true', 'templates');
  const al = bestaand.find((t) => t.name === SJABLOON);
  // Is de tekst bij ons aangepast? Dan ook bij Brevo
  if (al && al.htmlContent !== undefined && al.htmlContent !== sjabloonHtml(basis)) await roep('PUT', `/smtp/templates/${al.id}`, { htmlContent: sjabloonHtml(basis), sender: afzender, isActive: true });
  if (al) return al.id;
  const d = await roep('POST', '/smtp/templates', {
    templateName: SJABLOON,
    subject: 'Bevestig je aanmelding voor herinneringen van ToeslagBuddy',
    sender: afzender,
    htmlContent: sjabloonHtml(basis),
    tag: 'optin',
    isActive: true,
  });
  return d.id;
}

// Verstuurt één herinnering naar één lijst, hoogstens één keer (op naam)
export async function verstuur(roep, m, lijstId, { afzender, basis, beheerder, contact }) {
  const naam = campagneNaam(m);
  // Nog niemand op de lijst (of nog niet bevestigd)? Dan niets versturen
  const lijst = await roep('GET', `/contacts/lists/${lijstId}`);
  if (!Number(lijst?.uniqueSubscribers ?? lijst?.totalSubscribers ?? 0)) return { naam, status: 'geen ontvangers' };
  const eerder = await alle(roep, '/emailCampaigns?sort=desc', 'campaigns');
  const al = eerder.find((c) => c.name === naam);
  if (al && al.status !== 'draft') return { naam, status: 'al verstuurd' };
  const id = al?.id ?? (await roep('POST', '/emailCampaigns', {
    name: naam,
    subject: m.titel,
    sender: afzender,
    htmlContent: mailHtml(m, { basis, beheerder, contact }),
    recipients: { listIds: [lijstId] },
    inlineImageActivation: false,
  })).id;
  await roep('POST', `/emailCampaigns/${id}/sendNow`);
  return { naam, status: 'verstuurd' };
}
