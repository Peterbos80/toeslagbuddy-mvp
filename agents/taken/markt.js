// Market Intelligence: doelgroepen wegen en concurrenten volgen.
import { geleerd, domein } from '../kern.js';

/** Link naar een prijspagina op dezelfde website, als die er is. */
export function prijspagina(html, basis) {
  for (const [, href, tekst] of html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    if (!/prij[sz]|tarie(f|ven)|abonnement|licentie|kosten/i.test(`${href} ${tekst.replace(/<[^>]+>/g, ' ')}`)) continue;
    try { const u = new URL(href, basis); if (u.hostname === new URL(basis).hostname && /^https?:$/.test(u.protocol) && u.href !== basis) return u.href; } catch { /* geen adres */ }
  }
  return null;
}
const zonderTags = (h) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&euro;/g, '€').replace(/\s+/g, ' ').trim();

// Van vermoeden tot omzet. Elke tree vraagt sterker bewijs; wat mensen zeggen te willen betalen is nog geen bewijs.
export const TREDEN = ['verondersteld', 'onderbouwd', 'interesse', 'betalingsbereid', 'omzet'];
export const TREDE_NAAM = { verondersteld: 'Vermoeden', onderbouwd: 'Behoefte onderbouwd', interesse: 'Interesse getoond', betalingsbereid: 'Heeft betaald', omzet: 'Blijft betalen' };
export function trede({ bewijs = 0, interesse = 0, betaald = 0, blijft = 0 }) {
  return blijft > 0 ? 'omzet' : betaald > 0 ? 'betalingsbereid' : interesse > 0 ? 'interesse' : bewijs > 0 ? 'onderbouwd' : 'verondersteld';
}

/** Per doelgroep hoe zeker het is dat iemand betaalt, met de reden. Bezoekers betalen niet zelf: daar telt de partner. */
export async function betalen({ opslag, lees }) {
  const { segmenten: lijst } = lees('data/agents/segmenten.json');
  const gezien = Object.fromEntries((await opslag.geheugen('segmenten', [])).map((s) => [s.id, s.bewijsGezien]));
  const vorige = Object.fromEntries((await opslag.geheugen('betalen', [])).map((b) => [b.id, b.trede]));
  const rijen = Object.fromEntries((await opslag.sql(`select l.segment, count(*) filter (where agents.rang(l.status) >= 4)::int as interesse, count(*) filter (where l.status = 'klant')::int as betaald,
    count(*) filter (where l.status = 'klant' and exists (select 1 from agents.lead_log g where g.lead = l.id and g.naar = 'klant' and g.op < now() - interval '45 days'))::int as blijft,
    count(*) filter (where l.kenmerken ->> 'budget' in ('tot-15', '15-35', '35-plus'))::int as noemt, count(*) filter (where l.kenmerken ->> 'budget' is not null)::int as gevraagd from agents.leads l where l.soort = 'klant' group by l.segment`)).map((r) => [r.segment, r]));
  const uit = lijst.map((s) => {
    const r = rijen[s.id] || {}, t = trede({ bewijs: gezien[s.id], ...r });
    const waarom = [r.betaald ? `${r.betaald} betalend` : r.interesse ? `${r.interesse} met interesse` : gezien[s.id] ? `${gezien[s.id]} bronnen` : 'nog geen bron', r.gevraagd ? `${r.noemt} van ${r.gevraagd} noemt een bedrag` : '', s.markt_betaalt ? `anderen vragen hier geld voor: ${s.markt_betaalt}` : ''].filter(Boolean).join('; ');
    return { id: s.id, naam: s.naam, trede: t, waarom };
  });
  const b = (await opslag.sql(`select (select coalesce(sum(aantal), 0)::int from agents.teller where soort = 'gebeurtenis' and naam like 'partner-%' and dag > current_date - 90) as kliks, coalesce(sum(waarde) filter (where maat = 'conversies'), 0)::int as verkocht, coalesce(sum(waarde) filter (where maat = 'commissie_goed'), 0)::float as goed, count(distinct date_trunc('month', dag)) filter (where maat = 'commissie_goed' and waarde > 0)::int as maanden from agents.metingen where dag > current_date - 365`))[0];
  uit.unshift({ id: 'bezoekers', naam: 'Bezoekers (via partners)', trede: trede({ bewijs: 1, interesse: b.kliks + b.verkocht, betaald: b.goed > 0 ? 1 : 0, blijft: b.maanden >= 3 ? 1 : 0 }), waarom: b.goed > 0 ? `goedgekeurde commissie in ${b.maanden} ${b.maanden === 1 ? 'maand' : 'maanden'}` : b.verkocht ? `${b.verkocht} afgesloten, nog niet goedgekeurd` : b.kliks ? 'er wordt op partnerlinks geklikt' : 'nog geen klik op een partnerlink' });
  await opslag.onthoud('betalen', uit);
  const hoger = uit.filter((b) => vorige[b.id] && TREDEN.indexOf(b.trede) > TREDEN.indexOf(vorige[b.id])), hoogste = Math.max(...uit.map((b) => TREDEN.indexOf(b.trede)));
  return { samenvatting: `Betaalt iemand? Verst: “${TREDE_NAAM[TREDEN[hoogste]].toLowerCase()}”.${hoger.length ? ` Een stap verder: ${hoger.map((b) => b.naam).join(', ')}.` : ''}`, nieuw: hoger.length };
}

export async function segmenten({ opslag, lees, haal, nu }) {
  const { segmenten: lijst } = lees('data/agents/segmenten.json');
  const vorige = await opslag.geheugen('segmenten', []);
  const teller = Object.fromEntries((await opslag.sql(`select l.segment, count(*)::int as leads, count(*) filter (where l.status not in ('nieuw', 'gekwalificeerd'))::int as benaderd,
    count(*) filter (where l.status in ('interesse', 'demo', 'pilot', 'klant'))::int as positief from agents.leads l where l.soort = 'klant' group by l.segment`)).map((r) => [r.segment, r]));
  const uit = [], bronnen = [], onbevestigd = [];
  for (const s of lijst) {
    const t = teller[s.id] || { leads: 0, benaderd: 0, positief: 0 };
    let gezien = 0, stuk = 0;
    for (const b of s.bewijs || []) {
      bronnen.push(b.url);
      const a = await haal(b.url, { ms: 20000, max: 40e6 });
      if (a.status === 200 && (!b.zoek || new RegExp(b.zoek, 'i').test(zonderTags(a.tekst)))) gezien++;
      else { stuk++; onbevestigd.push(`${s.naam}: ${domein(b.url)}`); }
    }
    const reactie = geleerd(t.positief, t.benaderd);
    // Waarde × snelheid × kans op reactie; bewijs dat we zelf hebben gezien telt mee
    const punten = Math.round(Math.log10(1 + s.waarde.bedrag) * 20 * s.beslissnelheid * (0.5 + reactie.kans * 5) * (stuk && !gezien ? 0.8 : 1));
    uit.push({ id: s.id, naam: s.naam, punten, waarde: s.waarde, reactie, route: s.route, register: s.register, pagina: s.pagina, leads: t.leads, bewijsGezien: gezien, bewijsStuk: stuk });
  }
  uit.sort((a, b) => b.punten - a.punten);
  await opslag.onthoud('segmenten', uit);
  const nieuwe = uit.filter((s) => !vorige.some((v) => v.id === s.id));
  const top = vorige.length && vorige[0].id !== uit[0].id;
  // Kansrijkste doelgroepen zonder leads: de leadagent krijgt meteen werk
  const vervolg = uit.filter((s) => s.register && !s.leads).slice(0, 2).map((s) => ({ sleutel: `leads.zoeken:${s.register}`, soort: 'leads.zoeken', agent: 'leads', invoer: { register: s.register } }));
  return {
    samenvatting: `Doelgroepen gewogen. Bovenaan: ${uit.slice(0, 3).map((s) => s.naam.toLowerCase()).join(', ')}.${onbevestigd.length ? ` Bron niet bevestigd: ${onbevestigd.join('; ')}.` : ''}`,
    nieuw: nieuwe.length + (top ? 1 : 0), vervolg, bronnen: [...new Set(bronnen)],
  };
}

export async function concurrenten({ opslag, lees, haal, nu }) {
  const { concurrenten: lijst } = lees('data/agents/concurrenten.json');
  const oud = await opslag.geheugen('concurrenten', {});
  const nieuw = {}, wijzigingen = [], onbereikbaar = [];
  for (const c of lijst) {
    const a = await haal(c.url, { ms: 20000 });
    if (a.status !== 200) { onbereikbaar.push(c.naam); if (oud[c.url]) nieuw[c.url] = oud[c.url]; continue; }
    const titel = (a.tekst.match(/<title[^>]*>([^<]*)/i)?.[1] || '').replace(/\s+/g, ' ').trim().slice(0, 160);
    const extra = prijspagina(a.tekst, c.url), p = extra ? await haal(extra, { ms: 20000 }) : null;
    const prijzen = [...new Set((`${zonderTags(a.tekst)} ${p?.status === 200 ? zonderTags(p.tekst) : ''}`.match(/€\s?\d[\d.]*(?:,\d{2}|,-)?(?:\s?(?:per|p\/|\/)\s?(?:maand|jaar|mnd|locatie))/gi) || []).map((x) => x.replace(/\s+/g, ' ')))].slice(0, 8);
    nieuw[c.url] = { titel, prijzen, gezien: nu.toISOString().slice(0, 10) };
    const v = oud[c.url];
    if (v && v.titel !== titel) wijzigingen.push(`${c.naam}: nieuwe titel “${titel}” (${c.url})`);
    if (v && JSON.stringify(v.prijzen) !== JSON.stringify(prijzen)) wijzigingen.push(`${c.naam}: prijzen nu ${prijzen.join(', ') || 'niet meer genoemd'} (${c.url})`);
  }
  await opslag.onthoud('concurrenten', nieuw);
  const eerste = !Object.keys(oud).length;
  const metPrijs = lijst.filter((c) => nieuw[c.url]?.prijzen?.length).map((c) => `${c.naam} ${nieuw[c.url].prijzen.slice(0, 2).join(' en ')}`);
  return {
    samenvatting: eerste ? `${Object.keys(nieuw).length} concurrenten vastgelegd.${metPrijs.length ? ` Openbare prijzen: ${metPrijs.join('; ')}.` : ' Geen openbare prijzen gevonden.'}` : wijzigingen.length ? wijzigingen.join(' ').slice(0, 900) : 'Geen wijzigingen bij concurrenten.',
    nieuw: eerste ? 1 : wijzigingen.length, bronnen: Object.keys(nieuw),
    let_op: onbereikbaar.length ? `Niet bereikbaar: ${onbereikbaar.join(', ')}.` : '',
  };
}
