// Market Intelligence: doelgroepen wegen en concurrenten volgen.
import { geleerd, domein } from '../kern.js';

const zonderTags = (h) => h.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|&#160;/g, ' ').replace(/&euro;/g, '€').replace(/\s+/g, ' ').trim();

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
    const prijzen = [...new Set((zonderTags(a.tekst).match(/€\s?\d[\d.]*(?:,\d{2}|,-)?(?:\s?(?:per|p\/|\/)\s?(?:maand|jaar|mnd|locatie))/gi) || []).map((x) => x.replace(/\s+/g, ' ')))].slice(0, 8);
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
