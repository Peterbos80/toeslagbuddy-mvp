// De saleshunter: zoekt redacties die zelf om nieuws vragen, stuurt ze echt nieuws over hun regio,
// leest de antwoorden en reageert. Draait in GitHub Actions (agents.yml) na de gewone run.
//   node agents/post.js            lezen, zoeken en versturen
//   WAT=post LEES_SLEUTEL=…        alleen kijken, uitkomst versleuteld (scripts/post.js)
// Regels die niet in deze code staan maar in de database: noodstop, rustig opbouwen van 5 naar 30 nieuwe berichten per 24 uur,
// alleen met bewijs van een uitnodiging, nooit meer na 'stop'. Het log is openbaar: geen aantallen, namen of adressen.
import { constants, generateKeyPairSync, privateDecrypt, createDecipheriv } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { q, j, maakOpslag } from './opslag.js';
import { domein } from './kern.js';
import { gegevens, verzender, lezer } from './postvak.js';
import { nieuwsbericht } from './nieuwsbericht.js';
import { aanvullen } from './media.js';
import { leesRedactie, zoekRedactie } from './uitnodiging.js';
import { metSlot, nieuwDeel, reactie, soortVan } from './antwoord.js';
import { mailfouten, NEPMAIL, pauze } from './veiligemail.js';

const lees = (pad) => JSON.parse(readFileSync(new URL(`../${pad}`, import.meta.url), 'utf8'));
export const MEDIA = lees('data/agents/media.json');
const FEITEN = lees('data/gemeente-feiten.json');
/** Elke dag tussen 8 en 17 uur Nederlandse tijd (wens van de eigenaar: ook in het weekend). */
export function overdag(nu) {
  const uur = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Amsterdam', hour: '2-digit', hour12: false }).format(nu));
  return uur >= 8 && uur < 17;
}

/** Hoeveel nieuwe berichten in deze ronde? Is het aanbod klein, dan precies het doel per dag: zo is er langer elke dag iets te versturen. */
export const ronde = ({ aanbod, vandaag, doel }) => (aanbod < doel * 30 ? Math.max(0, doel - vandaag) : 15);
/** Hoeveel redacties kunnen nu een bericht krijgen, en hoeveel gingen er vandaag al uit? */
export const AANBOD = `select (select count(*)::int from agents.contacten c where c.status in ('klaar', 'benaderd', 'antwoord') and c.adres is not null and c.gezien > now() - interval '60 days'
    and not exists (select 1 from agents.post o where o.contact = c.id and o.richting = 'uit' and o.klasse = 'nieuws')) as aanbod,
  (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and status <> 'mislukt' and (op at time zone 'Europe/Amsterdam')::date = (now() at time zone 'Europe/Amsterdam')::date) as vandaag`;
/** Raakt het aanbod op, dan krijgt de werksessie één opdracht per maand om nieuwe te vinden. */
export const aanvulTaak = ({ aanbod, doel, nu }) => (aanbod >= doel * 7 ? [] : [{ sleutel: `mailaanbod:${nu.toISOString().slice(0, 7)}`, soort: 'verkoop.aanbod', agent: 'verkoop', uitvoerder: 'claude', prioriteit: 9, invoer: { titel: 'Vind meer redacties en organisaties die zelf om nieuws vragen, en maak een nieuw persthema', reden: 'er zijn te weinig adressen met een uitnodiging voor het doel per dag', openbaar: 'nieuwe openbare bronnen met redacties toevoegen in agents/media.js en een tweede onderwerp met echte cijfers in agents/nieuwsbericht.js; nooit een adres zonder uitnodiging' } }]);

/** Zou dit bewijs vandaag nog steeds dit adres opleveren? */
export const bewijsKlopt = (c) => leesRedactie(c.bewijs || '', c.bewijs_url || 'https://x.invalid')?.adres === c.adres;

/** Zet de openbare lijst in de database en leest per keer een deel van de websites opnieuw. */
export async function zoeken({ opslag, haal, media = MEDIA.media, max = 40 }) {
  const rijen = media.map((m) => ({ sleutel: domein(m.website), naam: m.naam, website: m.website }));
  await opslag.sql(`insert into agents.contacten (sleutel, naam, website) select sleutel, naam, website from jsonb_to_recordset(${j(rijen)}) as x(sleutel text, naam text, website text) on conflict (sleutel) do nothing`);
  // Het bewaarde bewijs moet ook aan de regels van nu voldoen. Zo niet: adres weg en de website meteen opnieuw lezen.
  const oud = await opslag.sql(`select id, adres, bewijs, bewijs_url from agents.contacten where adres is not null and status in ('klaar', 'benaderd')`);
  const fout = oud.filter((c) => !bewijsKlopt(c)).map((c) => Number(c.id));
  if (fout.length) await opslag.sql(`update agents.contacten set adres = null, bewijs = null, bewijs_url = null, gezien = null, bekeken = null, status = case when status = 'klaar' then 'zoeken' else status end where id in (${fout.join(', ')})`);
  const lijst = await opslag.sql(`select id, website from agents.contacten where status in ('zoeken', 'klaar', 'benaderd', 'antwoord') and (bekeken is null or bekeken < now() - interval '30 days') order by bekeken nulls first, id limit ${Number(max)}`);
  let i = 0;
  await Promise.all(Array.from({ length: 8 }, async () => {
    while (i < lijst.length) {
      const c = lijst[i++];
      let r; try { r = await zoekRedactie(c.website, haal); } catch { r = { stand: 'fout' }; }
      // Staat de uitnodiging er niet meer, dan vervalt ook het adres; een storing op de website verandert niets
      await opslag.sql(r.stand === 'gevonden'
        ? `update agents.contacten set bekeken = now(), gezien = now(), adres = ${q(r.adres)}, bewijs = ${q(r.bewijs)}, bewijs_url = ${q(r.bewijs_url)}, status = case when status = 'zoeken' then 'klaar' else status end where id = ${Number(c.id)}`
        : ['geen', 'robots'].includes(r.stand)
          ? `update agents.contacten set bekeken = now(), adres = null, bewijs = null, bewijs_url = null, gezien = null, status = case when status = 'klaar' then 'zoeken' else status end where id = ${Number(c.id)}`
          : `update agents.contacten set bekeken = now() where id = ${Number(c.id)}`);
    }
  }));
  return lijst.length;
}

/** Alle berichten die klaarstaan: één per redactie, belangrijkste (meeste lezers) eerst, zoals in media.json. */
export const berichten = (media = MEDIA.media, feiten = FEITEN) => media.map((m) => { const b = nieuwsbericht(m, { feiten, provincies: MEDIA.provincies }); return b && { sleutel: domein(m.website), ...b }; }).filter(Boolean);
/** Ook de redacties die de agent zelf vond (agents/media.js), na die uit de vaste lijst. */
export async function alleBerichten(opslag) {
  const vast = new Set(MEDIA.media.map((m) => domein(m.website)));
  const eigen = (await opslag.sql(`select naam, website, sleutel, gebied from agents.contacten where gebied is not null and adres is not null and status in ('klaar', 'benaderd', 'antwoord') order by id`)).filter((m) => !vast.has(m.sleutel));
  return [...berichten(), ...berichten(eigen.map((m) => ({ naam: m.naam, website: m.website, gebied: m.gebied })))];
}

const TIJDELIJK = (e) => !(e?.responseCode >= 500 && e.responseCode < 600) || /auth/i.test(e?.code || '');
export async function versturen({ opslag, post, van, lijst: alle = berichten(), max = 10, wacht = pauze }) {
  // Wat op phishing lijkt, komt niet eens in de rij
  const lijst = alle.filter((b) => !mailfouten(b).length), tegen = alle.length - lijst.length;
  const klaar = await opslag.sql(`select * from agents.post_pakken(${j(lijst)}, ${Number(max)})`);
  let goed = 0;
  for (const b of klaar) {
    try {
      const r = await post.sendMail({ from: { name: 'ToeslagBuddy', address: van }, to: b.adres, subject: b.onderwerp, text: b.tekst, headers: { 'List-Unsubscribe': `<mailto:${van}?subject=stop>` } });
      await opslag.sql(`update agents.post set status = 'verstuurd', bericht_id = ${q(r.messageId || '')} where id = ${Number(b.id)}`);
      await opslag.sql(`update agents.contacten set status = 'benaderd' where status = 'klaar' and id = (select contact from agents.post where id = ${Number(b.id)})`);
      goed++;
    } catch (e) {
      if (TIJDELIJK(e)) {
        // Niet verstuurd: vrijgeven en stoppen, de volgende run probeert het opnieuw
        await opslag.sql(`delete from agents.post where status = 'bezig' and klasse = 'nieuws' and id in (${klaar.slice(klaar.indexOf(b)).map((x) => Number(x.id)).join(',')})`);
        return { goed, tegen, fout: 'tijdelijk' };
      }
      await opslag.sql(`update agents.post set status = 'mislukt' where id = ${Number(b.id)}`);
      await opslag.sql(`update agents.contacten set status = 'onbestelbaar' where id = (select contact from agents.post where id = ${Number(b.id)})`);
    }
    if (wacht && b !== klaar[klaar.length - 1]) await new Promise((r) => setTimeout(r, typeof wacht === 'function' ? wacht() : wacht));
  }
  return { goed, tegen, fout: null };
}

/** Berichten van de laatste drie weken uit het postvak, in een eenvoudige vorm. */
export async function ophalen(client, nu = new Date()) {
  const { simpleParser } = await import('mailparser');
  const uit = [];
  await client.connect();
  try {
    await client.mailboxOpen('INBOX', { readOnly: true });
    for await (const m of client.fetch({ since: new Date(nu - 21 * 864e5) }, { uid: true, source: { maxLength: 400000 } })) {
      const p = await simpleParser(m.source, { skipImageLinks: true });
      uit.push({ id: p.messageId || `uid-${m.uid}`, van: (p.from?.value?.[0]?.address || '').toLowerCase(), onderwerp: p.subject || '', tekst: p.text || '', verwijst: [p.inReplyTo, ...[].concat(p.references || [])].filter(Boolean),
        koppen: Object.fromEntries((p.headerLines || []).map((h) => [h.key, h.line.slice(h.line.indexOf(':') + 1).trim()])) });
    }
  } finally { await client.logout().catch(() => {}); }
  return uit.slice(-300);
}

/** Wat ouder is dan een jaar gaat naar de prullenbak (privacyverklaring); Google wist die na 30 dagen. */
export async function opruimen(client, nu = new Date()) {
  await client.connect();
  try {
    const mappen = await client.list(), map = (s) => mappen.find((m) => m.specialUse === s)?.path;
    if (!map('\\All') || !map('\\Trash')) return 0;
    await client.mailboxOpen(map('\\All'));
    const oud = await client.search({ before: new Date(nu - 365 * 864e5) }, { uid: true });
    if (oud?.length) await client.messageMove(oud, map('\\Trash'), { uid: true });
    return oud?.length || 0;
  } finally { await client.logout().catch(() => {}); }
}

/** Bij welk contact hoort dit bericht? Een onbekende afzender hoort nergens bij en bewaren we niet. */
export function hoortBij(mail, { contacten, post }) {
  const via = post.find((p) => p.bericht_id && mail.verwijst.includes(p.bericht_id));
  if (via) return Number(via.contact);
  const mis = String(mail.koppen['x-failed-recipients'] || '').toLowerCase();
  if (mis) return Number(contacten.find((c) => c.adres && mis.includes(c.adres))?.id) || null;
  if (/^(mailer-daemon|postmaster)@/.test(mail.van)) return Number(contacten.find((c) => c.adres && mail.tekst.toLowerCase().includes(c.adres))?.id) || null;
  const d = mail.van.split('@')[1] || '';
  return Number(contacten.find((c) => c.adres === mail.van || (d && (d === c.sleutel || d.endsWith(`.${c.sleutel}`))))?.id) || null;
}

export async function antwoorden({ opslag, mails, post, van }) {
  const contacten = await opslag.sql(`select id, sleutel, adres from agents.contacten where exists (select 1 from agents.post p where p.contact = contacten.id and p.richting = 'uit')`);
  const verstuurd = await opslag.sql(`select contact, bericht_id from agents.post where richting = 'uit' and bericht_id is not null`);
  const open = [];
  for (const m of mails) {
    if (m.van === van) continue;
    const contact = hoortBij(m, { contacten, post: verstuurd });
    if (!contact) continue;
    const soort = soortVan(m);
    if (NEPMAIL.test(nieuwDeel(m.tekst))) await opslag.sql(`select agents.stop('mail', 'Iemand noemde een bericht van ons nep. Bekijk het postvak.')`);
    const [{ id }] = await opslag.sql(`select agents.post_binnen(${contact}, ${q(m.id)}, ${q(soort)}) as id`);
    if (!id) continue;
    const tekst = reactie(soort);
    if (tekst) await reageer({ opslag, post, van, binnen: id, onderwerp: m.onderwerp, tekst, automatisch: true });
    else if (soort === 'anders') open.push(id);
  }
  return open.length;
}

export async function reageer({ opslag, post, van, binnen, onderwerp, tekst, automatisch }) {
  const kop = `Re: ${String(onderwerp || 'uw bericht').replace(/^((re|antw|fw):\s*)+/i, '').replace(/[\r\n]+/g, ' ')}`.slice(0, 200);
  if (mailfouten({ onderwerp: kop, tekst, antwoord: true }).length) return false;
  const [r] = await opslag.sql(`select * from agents.post_reactie(${Number(binnen)}, ${q(kop)}, ${q(tekst)}, ${automatisch ? 'true' : 'false'})`);
  if (!r) return false;
  try {
    const s = await post.sendMail({ from: { name: 'ToeslagBuddy', address: van }, to: r.adres, subject: kop, text: tekst, inReplyTo: r.antwoord_op, references: r.antwoord_op, headers: { 'Auto-Submitted': 'auto-replied' } });
    await opslag.sql(`update agents.post set status = 'verstuurd', bericht_id = ${q(s.messageId || '')} where id = ${Number(r.id)}`);
    await opslag.sql(`update agents.post set status = 'klaar' where id = ${Number(binnen)}`);
    return true;
  } catch {
    await opslag.sql(`delete from agents.post where id = ${Number(r.id)} and status = 'bezig'`);
    return false;
  }
}

// ── Meekijken en antwoorden door de werksessie, versleuteld in beide richtingen ──
const oaep = (key) => ({ key, padding: constants.RSA_PKCS1_OAEP_PADDING, oaepHash: 'sha256' });
/** Openbare sleutel waarmee de werksessie een antwoord naar ons versleutelt; de geheime helft blijft in de database. */
export async function eigenSleutel(opslag) {
  let s = await opslag.geheugen('post-sleutel');
  if (!s?.geheim) {
    const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 3072, publicKeyEncoding: { type: 'spki', format: 'der' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
    s = { openbaar: publicKey.toString('base64'), geheim: privateKey };
    await opslag.onthoud('post-sleutel', s);
  }
  return s;
}
export function openAntwoord(regel, geheim) {
  const [k, iv, tag, t] = String(regel).split('.').map((x) => Buffer.from(x, 'base64'));
  const d = createDecipheriv('aes-256-gcm', privateDecrypt(oaep(geheim), k), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(t), d.final()]).toString('utf8'));
}
export async function overzicht({ opslag, mails }) {
  const contacten = await opslag.sql(`select c.naam, c.sleutel, c.status, c.adres, c.bewijs, c.bewijs_url, to_char(c.bekeken, 'YYYY-MM-DD') as bekeken from agents.contacten c order by c.status, c.naam`);
  const open = await opslag.sql(`select p.id, p.bericht_id, p.klasse, c.naam from agents.post p join agents.contacten c on c.id = p.contact where p.richting = 'in' and p.status = 'open' order by p.id`);
  const verstuurd = await opslag.sql(`select to_char(p.op, 'YYYY-MM-DD HH24:MI') as op, c.naam, p.klasse, p.status, p.onderwerp from agents.post p join agents.contacten c on c.id = p.contact where p.richting = 'uit' order by p.op desc limit 40`);
  const klaar = new Set(contacten.filter((c) => c.status === 'klaar').map((c) => c.sleutel));
  return {
    schakelaars: await opslag.sql('select naam, dicht, reden from agents.schakelaars order by naam'),
    open: open.map((o) => { const m = mails.find((x) => x.id === o.bericht_id); return { id: Number(o.id), naam: o.naam, onderwerp: m?.onderwerp || '', tekst: m ? nieuwDeel(m.tekst).slice(0, 2500) : '(niet meer in het postvak)' }; }),
    contacten: contacten.map((c) => ({ ...c, bewijs: c.bewijs?.slice(0, 260) })), verstuurd,
    voorbeeld: (await alleBerichten(opslag)).filter((b) => klaar.has(b.sleutel)).slice(0, 12).map((b, i) => (i < 3 ? b : { sleutel: b.sleutel, onderwerp: b.onderwerp })),
    sleutel: (await eigenSleutel(opslag)).openbaar,
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { maakApi } = await import('../scripts/supabase-installeren.js');
  const { haal } = await import('./net.js');
  const kijken = process.env.WAT === 'post', beantwoorden = process.env.WAT === 'post-antwoord';
  try {
    const g = gegevens();
    if (g.fout) { console.log(`– Post: ${g.fout}`); process.exit(0); }
    const api = maakApi({ token: process.env.SUPABASE_ACCESS_TOKEN, ref: process.env.SUPABASE_PROJECT_REF });
    const opslag = maakOpslag(async (query) => { const r = await api.sql(query); return Array.isArray(r) ? r : []; });
    opslag.namens('post');
    const client = async () => { const l = await lezer(g); l.on?.('error', () => {}); return l; };
    if (kijken) {
      const { versleutel } = await import('./bezoek.js');
      versleutel({}, process.env.LEES_SLEUTEL);
      if (process.env.ZOEK === '1') await zoeken({ opslag, haal, max: 100 });
      console.log(`VERSLEUTELD ${versleutel(await overzicht({ opslag, mails: await ophalen(await client()) }), process.env.LEES_SLEUTEL)}`);
    } else if (beantwoorden) {
      const a = openAntwoord(process.env.BERICHT, (await eigenSleutel(opslag)).geheim);
      const [b] = await opslag.sql(`select bericht_id from agents.post where id = ${Number(a.id)} and richting = 'in' and status = 'open'`);
      const m = b && (await ophalen(await client())).find((x) => x.id === b.bericht_id);
      const gelukt = m && (a.tekst ? await reageer({ opslag, post: await verzender(g), van: g.adres, binnen: a.id, onderwerp: m.onderwerp, tekst: metSlot(a.tekst), automatisch: false }) : (await opslag.sql(`update agents.post set status = 'klaar' where id = ${Number(a.id)} returning id`)).length);
      console.log(gelukt ? '✓ Antwoord verwerkt' : '✗ Niet verwerkt: het bericht is er niet meer, de noodstop staat aan, of de phishingtoets hield het antwoord tegen');
    } else {
      const post = await verzender(g);
      const open = await antwoorden({ opslag, mails: await ophalen(await client()), post, van: g.adres });
      await aanvullen({ opslag });
      await zoeken({ opslag, haal, max: 60 });
      if (new Date().getUTCDate() === 1) await opruimen(await client()).catch(() => {});
      const plan = lees('data/agents/post.json');
      const mag = plan.versturen === true && new Date().toISOString().slice(0, 10) >= (plan.vanaf || '') && overdag(new Date());
      const doel = plan.doel_per_dag || 5, [stand] = await opslag.sql(AANBOD);
      await opslag.taken(aanvulTaak({ aanbod: stand.aanbod, doel, nu: new Date() }));
      const r = mag ? await versturen({ opslag, post, van: g.adres, lijst: await alleBerichten(opslag), max: ronde({ ...stand, doel }) }) : { goed: 0, tegen: 0, fout: null };
      if (r.tegen) console.log('✗ Post: de phishingtoets hield een bericht tegen');
      await opslag.log('verkoop', `Post: ${r.goed} nieuwsberichten verstuurd, ${open} antwoorden wachten op de werksessie.${r.fout ? ' Versturen lukte even niet.' : ''}`, { niveau: r.fout ? 'let-op' : 'info' });
      console.log(`✓ Post: gelezen${mag ? ' en verstuurd wat mocht' : ', er gaat nu niets uit'}`);
      post.close?.();
    }
  } catch (e) {
    // Meldingen van een mailserver of database kunnen adressen bevatten: alleen de soort fout
    console.log(`✗ Post stopte: ${/relation|schema|function/.test(e.message) ? 'de database is nog niet bijgewerkt' : e.name}`);
    process.exit(kijken || beantwoorden ? 1 : 0);
  }
  process.exit(0);
}
