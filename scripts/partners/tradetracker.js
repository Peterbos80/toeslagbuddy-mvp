// Partneragent voor TradeTracker: zoekt passende campagnes, meldt de site
// daarvoor aan, en zet de links van goedgekeurde campagnes in
// data/partners/tradetracker.json. De site gebruikt die links in de
// partnerblokken (een link die je zelf in site.config.js zet, gaat altijd voor).
//
// Gebruikt de officiële SOAP-API voor affiliates (https://ws.tradetracker.com/soap/affiliate).
// Geheimen (alleen als GitHub-secret): TRADETRACKER_CUSTOMER_ID, TRADETRACKER_PASSPHRASE.
// Optioneel: TRADETRACKER_SITE_ID (anders de eerste goedgekeurde site).
//
//   node scripts/partners/tradetracker.js [--droog] [--feeds] [--test]
//   --droog  alleen tonen wat het zou doen (niets aanmelden, niets schrijven)
//   --feeds  de url's van goedgekeurde productfeeds afdrukken (voor DealBuddy), één per regel
//   --test   alleen controleren of inloggen werkt en welke sites er zijn
//
// Bewust NIET: opbrengsten of transacties opslaan (de repository is openbaar),
// en nooit campagnes over leningen, gokken, crypto of beleggen (doelgroep: lage inkomens).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ontsnap } from '../deals/xml.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const NS = 'https://ws.tradetracker.com/soap/affiliate';
export const UIT = join(ROOT, 'data/partners/tradetracker.json');

// ── Welke campagnes passen bij welk partnerblok ──
export const ONDERWERPEN = {
  // past: moet in naam, url of categorie staan; staat het alleen in de omschrijving,
  // dan moet ook de categorie bij 'branche' passen (anders tellen webshops die
  // toevallig 'energie' of 'internet' noemen ook mee)
  zorgverzekering: { zoek: ['zorgverzekering', 'zorgverzekeringen', 'zorgverzekeraar'], past: /zorgverzeker|zorgpolis|ziektekosten|basisverzekering|zorgvergelijk/i, branche: /verzeker|insurance|zorg|financ|vergelijk/i },
  energie: { zoek: ['energie', 'energieleverancier'], past: /energie|stroom|energiecontract|groene stroom/i, branche: /energie|nuts|utilit|vergelijk|duurzaam/i },
  verduurzamen: { zoek: ['warmtepomp', 'isolatie', 'zonnepanelen'], past: /warmtepomp|isolatie|isoler|spouwmuur|verduurzam|zonnepane|thuisbatterij/i, niet: /lamp|clean|schoonma|tuin|camping|powerbank/i, branche: /energie|duurzaam|wonen|huis|bouw|klus|vergelijk/i },
  internet: { zoek: ['internet', 'glasvezel'], past: /internet|glasvezel|tv[- ]?abonnement|wifi|alles[- ]in[- ](?:1|een|één)|all[- ]in[- ]one/i, niet: /roam|e-?sim\b|reis|travel|japan|\busa\b|vakantie|opzeg/i, branche: /telecom|internet|mobiel|telefo|tv\b|vergelijk/i },
  mobiel: { zoek: ['sim only', 'mobiel abonnement'], past: /sim[- ]?only|mobiel(?:e)? abonnement|prepaid sim/i, niet: /roam|e-?sim\b|reis|travel|japan|\busa|vakantie|opzeg/i, branche: /telecom|mobiel|telefo|vergelijk/i },
  verzekeringen: { zoek: ['autoverzekering', 'woonverzekering', 'aansprakelijkheidsverzekering'], past: /autoverzeker|inboedelverzeker|woonverzeker|opstalverzeker|aansprakelijkheidsverzeker|verzekering(?:en)? vergelijk/i, branche: /verzeker|insurance|financ|vergelijk/i },
  laadpaal: { zoek: ['laadpaal', 'laadstation'], past: /laadpa(?:al|len)|laadstation|thuislade/i, branche: /energie|auto|duurzaam|elektr|wonen/i },
  verhuizen: { zoek: ['verhuizen', 'verhuisbedrijf'], past: /verhuisbedrij|verhuisoffert|verhuizer|verhuisdoz|verhuisservice|verhuizen/i, branche: /verhui|wonen|huis|dienst|vergelijk/i },
  kinderopvang: { zoek: ['kinderopvang'], past: /kinderopvang|gastouder|bso\b|buitenschoolse/i, branche: /kinderopvang|opvang|onderwijs|gezin/i },
  boekhouden: { zoek: ['boekhouden', 'boekhoudprogramma'], past: /boekhoud|facturatie|facturen|administratie/i, branche: /software|zakelijk|b2b|financ|administratie/i },
  belastinghulp: { zoek: ['belastingaangifte', 'aangifte'], past: /aangifte|belastingaangifte|belastinghulp|belastingadvies/i, branche: /financ|belasting|advies|dienst/i },
};
// Nooit, ook niet als de commissie hoog is. Let op: 'lening' zit ook in 'dienstverlening' en
// 'zorgverlening'; die mogen wél (daardoor vielen tot 24-12-2026 alle zorgverzekeraars af).
export const UITGESLOTEN = /casino|gokken|\bgok|\bwedden|betting|poker|loterij|(?<!ver)lening|krediet|geld lenen|creditcard|crypto|bitcoin|forex|trading|beleggen|aandelen|dating|erotiek|\badult|sexy/i;
// Staat het alleen in de lange omschrijving ('betaal met creditcard', 'ook leningen vergelijken'),
// dan tellen alleen de echt foute branches
export const UITGESLOTEN_TEKST = /casino|gokken|\bgokje|betting|poker|flitskrediet|minilening|geld lenen|crypto|forex|erotiek|sexy/i;
// Vergelijkers eerst: daar ziet de bezoeker meer dan één aanbieder
export const VERGELIJKER = /vergelijk|independer|pricewise|zorgkiezer|zorgwijzer|geld\.nl|poliswijzer|gaslicht\.com|overstappen\.nl|easyswitch|keuze\.nl|united consumers|bellen\.com|breedbandwinkel/i;
// Hoeveel aanmeldingen tegelijk lopen. Adverteerders keuren een nieuwe site vaak niet of laat goed,
// dus met 2 per onderwerp bleef alles wachten op die 2.
export const MAX_PER_ONDERWERP = 6;
export const MAX_AANMELDINGEN_PER_RUN = 25;
export const MAX_OPTIES = 3;

// ── SOAP ──
const xmlEsc = (s) => String(s).replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]);
function waarde(naam, v) {
  if (v === undefined || v === null) return '';
  if (typeof v === 'object') return `<${naam}>${Object.entries(v).map(([k, x]) => waarde(k, x)).join('')}</${naam}>`;
  return `<${naam}>${xmlEsc(v)}</${naam}>`;
}
// Twee SOAP-stijlen: de oude (SOAP 1.1 rpc/encoded) en de huidige
// (SOAP 1.2 document/literal wrapped, WS-I). Welke het is, lezen we uit de WSDL.
export function wsdlInfo(xml) {
  const t = String(xml);
  const tns = (t.match(/<(?:wsdl:)?definitions\b[^>]*\btargetNamespace="([^"]+)"/) || [])[1] || NS;
  const acties = Object.fromEntries([...t.matchAll(/<(?:wsdl:)?operation\s+name="(\w+)"\s*>\s*<soap(?:12)?:operation\s+soapAction="([^"]*)"/g)].map((m) => [m[1], m[2]]));
  return {
    soap12: /schemas\.xmlsoap\.org\/wsdl\/soap12\//.test(t) && /<soap12:binding/.test(t),
    document: /<soap(?:12)?:binding[^>]*style="document"/.test(t),
    tns,
    gekwalificeerd: /elementFormDefault="qualified"/.test(t),
    adres: (t.match(/<soap(?:12)?:address\s+location="([^"]+)"/) || [])[1] || null,
    acties,
  };
}

export function envelop(methode, params, info = null) {
  const inhoud = Object.entries(params).map(([k, v]) => waarde(k, v)).join('');
  if (!info || !info.document) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<SOAP-ENV:Envelope xmlns:SOAP-ENV="http://schemas.xmlsoap.org/soap/envelope/" xmlns:ns1="${NS}" xmlns:xsd="http://www.w3.org/2001/XMLSchema" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xmlns:SOAP-ENC="http://schemas.xmlsoap.org/soap/encoding/" SOAP-ENV:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><SOAP-ENV:Body><ns1:${methode}>${inhoud}</ns1:${methode}></SOAP-ENV:Body></SOAP-ENV:Envelope>`;
  }
  const env = info.soap12 ? 'http://www.w3.org/2003/05/soap-envelope' : 'http://schemas.xmlsoap.org/soap/envelope/';
  const lichaam = info.gekwalificeerd ? `<${methode} xmlns="${info.tns}">${inhoud}</${methode}>` : `<ns1:${methode} xmlns:ns1="${info.tns}">${inhoud}</ns1:${methode}>`;
  return `<?xml version="1.0" encoding="UTF-8"?>
<env:Envelope xmlns:env="${env}"><env:Body>${lichaam}</env:Body></env:Envelope>`;
}

// Kleine XML-lezer die hoofdletters bewaart (SOAP-velden heten bijv. assignmentStatus).
// Geen DTD's of entiteiten van buiten.
export function ontleed(xml) {
  const wortel = { naam: '#wortel', kinderen: [], tekst: '' };
  const stapel = [wortel];
  const re = /<!\[CDATA\[([\s\S]*?)\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[^>]*>|<\/\s*([\w:.-]+)\s*>|<([\w:.-]+)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>|([^<]+)/g;
  let m;
  while ((m = re.exec(String(xml)))) {
    const top = stapel.at(-1);
    if (m[1] !== undefined) top.tekst += m[1];
    else if (m[2]) {
      const naam = m[2].split(':').pop();
      const i = stapel.map((k) => k.naam).lastIndexOf(naam);
      if (i > 0) stapel.length = i;
    } else if (m[3]) {
      const k = { naam: m[3].split(':').pop(), kinderen: [], tekst: '' };
      top.kinderen.push(k);
      if (!m[5]) stapel.push(k);
    } else if (m[6] !== undefined) top.tekst += ontsnap(m[6]);
  }
  return wortel;
}
const zoek = (k, naam) => {
  if (k.naam === naam) return k;
  for (const c of k.kinderen) {
    const r = zoek(c, naam);
    if (r) return r;
  }
  return null;
};

// De elementen van een lijst-antwoord, met of zonder omhullend element
// (<campaigns><item>…</item></campaigns>, <campaigns><campaign>…, of los <campaign>…)
const allemaalZelfdeNaam = (ks) => ks.length > 0 && ks.every((k) => k.naam === ks[0].naam);
export function lijstVan(antwoord) {
  const c = antwoord?.kinderen || [];
  if (!c.length) return [];
  if (c.length === 1 && !c[0].kinderen.length) return [];
  if (c.length === 1 && allemaalZelfdeNaam(c[0].kinderen) && c[0].kinderen.every((k) => k.kinderen.length)) return c[0].kinderen.map(naarObject);
  if (allemaalZelfdeNaam(c) && c.every((k) => k.kinderen.length)) return c.map(naarObject);
  return [];
}

// SOAP-knoop → gewoon object; arrays (met <item>) → lijst
export function naarObject(k) {
  if (!k) return null;
  const items = k.kinderen.filter((c) => c.naam === 'item');
  if (items.length && items.length === k.kinderen.length) return items.map(naarObject);
  if (!k.kinderen.length) return k.tekst.trim();
  const uit = {};
  for (const c of k.kinderen) uit[c.naam] = naarObject(c);
  return uit;
}

export function maakClient({ customerID, passphrase, haal = fetch, url = 'https://ws.tradetracker.com/soap/affiliate' }) {
  let koekje = '';
  let info;
  const stijl = async () => {
    if (info !== undefined) return info;
    try {
      const r = await haal(`${url}?wsdl`, { method: 'GET' });
      info = r.ok ? wsdlInfo(await r.text()) : null;
    } catch {
      info = null;
    }
    return info;
  };
  const roep = async (methode, params = {}, lijst = false) => {
    const i = await stijl();
    const actie = i?.acties?.[methode] || `${i?.tns || NS}/${methode}`;
    const kop = i?.soap12 ? { 'Content-Type': `application/soap+xml; charset=utf-8; action="${actie}"` } : { 'Content-Type': 'text/xml; charset=utf-8', SOAPAction: `"${actie}"` };
    const r = await haal(i?.adres && /^https:\/\/[\w.-]*tradetracker\.com\//.test(i.adres) ? i.adres : url, {
      method: 'POST',
      headers: { ...kop, ...(koekje ? { Cookie: koekje } : {}) },
      body: envelop(methode, params, i),
    });
    const tekst = await r.text();
    const zet = r.headers?.get?.('set-cookie');
    if (zet) koekje = zet.split(',').map((c) => c.split(';')[0].trim()).filter((c) => c.includes('=')).join('; ');
    const doc = ontleed(tekst);
    const fout = zoek(doc, 'Fault');
    const reden = fout ? (zoek(fout, 'faultstring')?.tekst || zoek(fout, 'Text')?.tekst || '').trim() : `HTTP ${r.status}`;
    if (fout || !r.ok) throw new Error(`TradeTracker ${methode}: ${reden}`.replaceAll(passphrase || '\u0000', '…'));
    const antwoord = zoek(doc, `${methode}Response`);
    if (lijst) return lijstVan(antwoord);
    return antwoord && antwoord.kinderen[0] ? naarObject(antwoord.kinderen[0]) : null;
  };
  return {
    inloggen: () => roep('authenticate', { customerID, passphrase, sandbox: 'false', locale: 'nl_NL', demo: 'false' }),
    sites: () => roep('getAffiliateSites', { options: {} }, true),
    campagnes: (siteID, opties) => roep('getCampaigns', { affiliateSiteID: siteID, options: opties }, true),
    aanmelden: (siteID, campaignID) => roep('changeCampaignSubscription', { affiliateSiteID: siteID, campaignID, subscriptionAction: 'subscribe' }),
    afmelden: (siteID, campaignID) => roep('changeCampaignSubscription', { affiliateSiteID: siteID, campaignID, subscriptionAction: 'unsubscribe' }),
    transacties: (siteID, opties) => roep('getConversionTransactions', { affiliateSiteID: siteID, options: opties }, true),
    feeds: (siteID) => roep('getFeeds', { affiliateSiteID: siteID, options: { assignmentStatus: 'accepted' } }, true),
  };
}

// ── Keuze ──
const getal = (x) => Number(String(x ?? '').replace(',', '.')) || 0;
// Vaste vergoeding per lead of verkoop telt het zwaarst; een percentage telt als € 1 per procent
export const vergoeding = (c) => {
  const k = c?.info?.commission || {};
  return Math.max(getal(k.leadCommission), getal(k.saleCommissionFixed), getal(k.fixedCommission), getal(k.saleCommissionVariable));
};
const tekstVanCampagne = (c) => [c.name, c.URL, c.info?.campaignDescription, c.info?.shopDescription, c.info?.targetGroup, c.info?.category?.name].filter(Boolean).join(' ');
const categorieVan = (c) => {
  const sub = c.info?.subCategories;
  const subs = Array.isArray(sub) ? sub.map((x) => x?.name) : sub && typeof sub === 'object' ? Object.values(sub).map((x) => x?.name || x) : [];
  return [c.info?.category?.name, ...subs].filter((x) => typeof x === 'string').join(' ');
};
// Past de campagne bij het onderwerp? Eerst naam, url en categorie; alleen-in-de-omschrijving telt pas als de branche klopt
export function pastBij(c, o) {
  const kern = [c.name, c.URL, categorieVan(c)].filter(Boolean).join(' ');
  if (o.niet?.test(kern)) return false; // reis-sims, betaalde opzeghulp, lampenwinkels
  if (o.past.test(kern)) return true;
  return o.past.test(tekstVanCampagne(c)) && !!o.branche && o.branche.test(categorieVan(c));
}
export function actief(c, vandaag = new Date()) {
  const stop = c.info?.stopDate;
  return !stop || new Date(stop) >= vandaag;
}

/** Per onderwerp de beste campagnes: passend, niet uitgesloten, actief, hoogste vergoeding eerst. */
export function kies(campagnes, onderwerp, vandaag = new Date()) {
  const o = ONDERWERPEN[onderwerp];
  const kern = (c) => [c.name, c.URL, categorieVan(c)].filter(Boolean).join(' ');
  return campagnes
    .filter((c) => c && c.ID && pastBij(c, o) && !UITGESLOTEN.test(kern(c)) && !UITGESLOTEN_TEKST.test(tekstVanCampagne(c)) && actief(c, vandaag))
    .sort((a, b) => vergoeding(b) - vergoeding(a) || String(a.name).localeCompare(String(b.name)));
}

/** Eén hoofdlink (liefst een vergelijker) en hooguit twee andere aanbieders. Invoer staat al op volgorde van vergoeding. */
export function maakLink(goed) {
  const lijst = goed.filter((g) => veiligeLink(g.url)).sort((a, b) => VERGELIJKER.test(b.naam) - VERGELIJKER.test(a.naam));
  if (!lijst.length) return null;
  const [eerste, ...rest] = lijst;
  const uit = { url: eerste.url, campagne: eerste.naam, id: Number(eerste.id), vergelijker: VERGELIJKER.test(eerste.naam) };
  if (rest.length) uit.opties = rest.slice(0, MAX_OPTIES - 1).map((g) => ({ url: g.url, campagne: g.naam, id: Number(g.id) }));
  return uit;
}

/** Tellingen per onderwerp voor het logboek (openbaar): alleen aantallen, geen namen van afwijzingen. */
export function overzicht(perOnderwerp) {
  return Object.entries(perOnderwerp).map(([k, v]) => `${k}: ${v.passend} passend, ${v.goed} goedgekeurd, ${v.wacht} in behandeling, ${v.af} afgewezen, ${v.nieuw} nog niet aangemeld`);
}

/** Wat te doen: welke aanmelden, en welke link per onderwerp (goedgekeurd, hoogste vergoeding). */
export function plan(campagnes, vandaag = new Date()) {
  const aanmelden = [];
  const links = {};
  const stand = {};
  for (const onderwerp of Object.keys(ONDERWERPEN)) {
    const passend = kies(campagnes, onderwerp, vandaag);
    const telt = (st) => passend.filter((c) => (c.info?.assignmentStatus || 'notsignedup') === st).length;
    stand[onderwerp] = { passend: passend.length, goed: telt('accepted'), wacht: telt('pending'), af: telt('rejected'), nieuw: telt('notsignedup') };
    const goed = passend.filter((c) => c.info?.assignmentStatus === 'accepted' && c.info?.trackingURL);
    const link = maakLink(goed.map((c) => ({ url: c.info.trackingURL, naam: c.name, id: c.ID })));
    if (link) links[onderwerp] = link;
    const lopend = passend.filter((c) => ['accepted', 'pending'].includes(c.info?.assignmentStatus)).length;
    for (const c of passend.filter((c) => (c.info?.assignmentStatus || 'notsignedup') === 'notsignedup').sort((a, b) => VERGELIJKER.test(b.name) - VERGELIJKER.test(a.name)).slice(0, Math.max(0, MAX_PER_ONDERWERP - lopend))) {
      if (!aanmelden.some((a) => a.id === Number(c.ID))) aanmelden.push({ id: Number(c.ID), naam: c.name, onderwerp });
    }
  }
  return { aanmelden: aanmelden.slice(0, MAX_AANMELDINGEN_PER_RUN), links, stand };
}

// Alleen https-links van TradeTracker zelf of van de adverteerder; nooit iets vreemds in de site
export const veiligeLink = (u) => /^https:\/\/[\w.-]+\.[a-z]{2,}(\/[^\s"'<>]*)?$/i.test(u || '');

async function main() {
  const droog = process.argv.includes('--droog');
  const alleenFeeds = process.argv.includes('--feeds');
  const { TRADETRACKER_CUSTOMER_ID: id, TRADETRACKER_PASSPHRASE: sleutel, TRADETRACKER_SITE_ID: siteVast } = process.env;
  if (!id || !sleutel) {
    if (!alleenFeeds) console.log('Geen TRADETRACKER_CUSTOMER_ID/TRADETRACKER_PASSPHRASE: niets gedaan.');
    return;
  }
  const tt = maakClient({ customerID: id, passphrase: sleutel });
  await tt.inloggen();
  const sites = (await tt.sites()) || [];
  const site = siteVast ? Number(siteVast) : Number((sites.find((s) => s.info?.status === 'accepted') || sites[0])?.ID);
  if (!site) throw new Error('Geen site gevonden in TradeTracker. Is toeslagbuddy.nl al toegevoegd en goedgekeurd?');
  if (process.argv.includes('--test')) {
    // Alleen controleren: geen aanmeldingen, niets schrijven. Geen bedragen of geheimen in de uitvoer.
    const regels = ['### TradeTracker: koppeling werkt ✓', '', `Gebruikte site: **${site}**${siteVast ? ' (uit TRADETRACKER_SITE_ID)' : ''}`, '', '| Site-ID | Naam | Status |', '|---|---|---|'];
    for (const st of sites) regels.push(`| ${st.ID} | ${String(st.name || st.URL || '').replace(/[|<>]/g, '')} | ${st.info?.status || '?'} |`);
    let aantal = 0;
    for (const o of Object.values(ONDERWERPEN)) aantal += ((await tt.campagnes(site, { query: o.zoek[0], limit: 100 })) || []).length;
    regels.push('', `Gevonden campagnes voor de onderwerpen: ${aantal}`);
    console.log(regels.join('\n'));
    return;
  }

  // Afmelden voor campagnes die toch niet passen: --afmelden "Naam A,Naam B" (of campagne-ID's)
  const ai = process.argv.indexOf('--afmelden');
  if (ai > -1) {
    const wie = String(process.argv[ai + 1] || '').split(',').map((x) => x.trim().toLowerCase()).filter(Boolean);
    const gezien = new Map();
    for (const st of ['pending', 'accepted']) for (const c of (await tt.campagnes(site, { assignmentStatus: st, limit: 100 })) || []) gezien.set(String(c.ID), c);
    for (const c of gezien.values()) {
      if (!wie.includes(String(c.ID)) && !wie.includes(String(c.name).toLowerCase())) continue;
      try {
        await tt.afmelden(site, Number(c.ID));
        console.log(`✓ Afgemeld: ${c.name} (campagne ${c.ID})`);
      } catch (e) {
        console.log(`✗ ${c.name}: ${e.message}`);
      }
    }
    return;
  }
  if (alleenFeeds) {
    for (const f of (await tt.feeds(site)) || []) if (veiligeLink(f.URL) || /^http:\/\/pf\.tradetracker\.net\//.test(f.URL || '')) console.log(f.URL);
    return;
  }

  // Alle campagnes per zoekwoord (TradeTracker zoekt op naam en omschrijving)
  const gezien = new Map();
  for (const o of Object.values(ONDERWERPEN)) {
    for (const q of o.zoek) for (const c of (await tt.campagnes(site, { query: q, limit: 100 })) || []) gezien.set(String(c.ID), c);
  }
  const campagnes = [...gezien.values()];
  const p = plan(campagnes);
  console.log(`${campagnes.length} campagnes bekeken voor site ${site}`);
  for (const r of overzicht(p.stand)) console.log(`· ${r}`);
  for (const a of p.aanmelden) {
    if (droog) {
      console.log(`(droog) zou aanmelden: ${a.naam} [${a.onderwerp}]`);
      continue;
    }
    try {
      await tt.aanmelden(site, a.id);
      console.log(`✓ Aangemeld: ${a.naam} (campagne ${a.id}) [${a.onderwerp}]`);
    } catch (e) {
      console.log(`✗ ${a.naam}: ${e.message}`);
    }
  }
  const links = Object.fromEntries(Object.entries(p.links).filter(([, l]) => veiligeLink(l.url)));
  for (const [k, l] of Object.entries(links)) console.log(`→ ${k}: ${l.campagne}`);
  if (droog) return;
  const oud = existsSync(UIT) ? JSON.parse(readFileSync(UIT, 'utf8')) : {};
  if (JSON.stringify(oud.links || {}) === JSON.stringify(links)) {
    console.log('Links ongewijzigd.');
    return;
  }
  mkdirSync(dirname(UIT), { recursive: true });
  writeFileSync(UIT, JSON.stringify({ bijgewerkt: new Date().toISOString().slice(0, 10), links }, null, 1) + '\n');
  console.log('✓ data/partners/tradetracker.json bijgewerkt');
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
