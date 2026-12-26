// Lead Generation: organisaties vinden in openbare registers, onderzoeken en scoren.
import { domein, leadscore, persoonsgegevens } from '../kern.js';
import { leesRegister } from '../recepten.js';

const profiel = (lees, id) => lees('data/agents/segmenten.json').segmenten.find((s) => s.id === id || s.register === id);

export async function zoeken({ opslag, lees, haal, nu }, invoer = {}) {
  const rang = await opslag.geheugen('segmenten', []);
  const beurt = await opslag.geheugen('registers', {});
  const kandidaten = (rang.length ? rang : lees('data/agents/segmenten.json').segmenten).filter((s) => s.register);
  // Het best gewogen register dat het langst niet is gelezen (elk register hoogstens eens per 60 dagen)
  const id = invoer.register || kandidaten.filter((s) => !beurt[s.register] || nu - new Date(beurt[s.register]) > 60 * 86400000)[0]?.register;
  if (!id) return { samenvatting: 'Alle registers zijn de afgelopen 60 dagen gelezen.', nieuw: 0 };
  const s = profiel(lees, id);
  beurt[id] = nu.toISOString();
  // Nog een ongelezen register? Dan meteen door, zodat er snel meer dan één doelgroep is. Ook als
  // dit register niet te lezen is: anders houdt één kapotte bron alle andere doelgroepen tegen.
  const volgende = kandidaten.find((x) => !beurt[x.register])?.register;
  const door = volgende ? [{ sleutel: `leads.zoeken:${volgende}`, soort: 'leads.zoeken', agent: 'leads', prioriteit: 6, invoer: { register: volgende } }] : [];
  let r;
  try { r = await leesRegister(id, { haal, nu }); } catch (e) {
    await opslag.onthoud('registers', beurt);
    return { samenvatting: `Register voor ${s.naam.toLowerCase()} kon niet worden gelezen.`, let_op: e.message, nieuw: 0, vervolg: [...door, { sleutel: `register:${id}`, soort: 'leads.zoeken', agent: 'leads', uitvoerder: 'claude', invoer: { titel: `Vind een openbaar register voor de doelgroep ${s.naam.toLowerCase()}`, reden: 'het bekende adres werkt niet' } }] };
  }
  const leads = [...new Map(r.lijst.map((o) => [domein(o.website), o])).entries()].filter(([d]) => d).map(([d, o]) => ({
    sleutel: d, organisatie: o.organisatie.slice(0, 200), website: o.website, segment: s.id, omvang: o.omvang, behoefte: s.behoefte.slice(0, 500), waarde_per_jaar: s.waarde.bedrag, waarde_soort: s.waarde.soort,
    bron: r.bron, vervolgactie: 'Website onderzoeken', kanaal: 'onderzoek', kenmerken: { gevonden: nu.toISOString().slice(0, 10) },
  }));
  await opslag.onthoud('registers', beurt);
  return { samenvatting: `${leads.length} organisaties uit het register voor ${s.naam.toLowerCase()}.`, leads, nieuw: null, bronnen: [r.bron],
    vervolg: door };
}

/** Leest robots.txt: mag deze pagina voor alle robots? */
export function magLezen(robots, pad = '/') {
  let voorOns = false, vorigeAgent = false;
  const regels = [];
  for (const r of String(robots || '').split(/\r?\n/).map((x) => x.replace(/#.*/, '').trim())) {
    const [, k, v] = r.match(/^([a-z-]+)\s*:\s*(.*)$/i) || [];
    if (!k) continue;
    if (/^user-agent$/i.test(k)) { voorOns = v.trim() === '*' || (vorigeAgent && voorOns); vorigeAgent = true; continue; }
    vorigeAgent = false;
    if (voorOns && /^(dis)?allow$/i.test(k) && v) regels.push([/^allow$/i.test(k), v.trim()]);
  }
  const past = regels.filter(([, p]) => pad.startsWith(p.replace(/\*.*$/, '').replace(/\$$/, ''))).sort((a, b) => b[1].length - a[1].length)[0];
  return !past || past[0];
}

const HEEFT = {
  kinderopvang: /rekentool|rekenhulp|nettokosten|netto[- ]kosten|bereken (je|uw|jouw) (kosten|toeslag|kinderopvang)|kosten berekenen/i,
  corporaties: /voorzieningenwijzer|geldfit|snelcheck toeslag/i,
  gemeenten: /voorzieningenwijzer|bereken ?je ?recht|berekenuwrecht|geldfit/i,
};
/** Productfit 0–100 op grond van wat er op de website staat. */
export function productfit(segment, html, omvang) {
  const heeft = HEEFT[segment]?.test(html) || false;
  const basis = { kinderopvang: 85, corporaties: 70, gemeenten: 55, 'sociale-diensten': 65, onderwijs: 55 }[segment] ?? 50;
  let fit = heeft ? 30 : basis;
  if (segment === 'kinderopvang' && omvang >= 25) fit -= 10; // grote ketens bouwen zelf (zie EERST)
  if (segment === 'gemeenten' && omvang && omvang < 40000) fit += 10; // kleinere gemeenten hebben zelden eigen hulpmiddelen
  return { fit: Math.max(0, Math.min(100, fit)), heeft };
}

export function contactpagina(html, basis) {
  const links = [...html.matchAll(/<a\b[^>]*href="([^"#]+)"[^>]*>([\s\S]*?)<\/a>/gi)].map(([, h, t]) => [h, t.replace(/<[^>]+>/g, ' ').trim()]);
  const gek = links.find(([h, t]) => /^contact|neem contact op|contact ?(&amp;|&|en) ?(locaties?|route|adres)|(over ons|adres|locaties?) ?(&amp;|&|en) ?contact/i.test(t) && !/^(mailto|tel):/i.test(h)) || links.find(([h]) => /\/contact[^/]*\/?$/i.test(h) && !/^(mailto|tel):/i.test(h));
  if (!gek) return '';
  try {
    const u = new URL(gek[0].replace(/&amp;/g, '&'), basis);
    return /^https?:$/.test(u.protocol) && domein(u.href).split('.').slice(-2).join('.') === domein(basis).split('.').slice(-2).join('.') ? u.origin + u.pathname : '';
  } catch { return ''; }
}

async function onderzoek(l, { haal, nu, kansen }) {
  const robots = await haal(new URL('/robots.txt', l.website).href, { ms: 10000, max: 2e5 });
  if (robots.status === 200 && !/<html/i.test(robots.tekst) && !magLezen(robots.tekst)) return { ...l, onderzocht: nu.toISOString(), score: leadscore({ productfit: 40, waarde: Number(l.waarde_per_jaar) }), kenmerken: { robots: 'niet toegestaan' }, vervolgactie: 'Website wil geen robots: met de hand bekijken' };
  const a = await haal(l.website, { ms: 15000 });
  if (a.status !== 200) return { ...l, onderzocht: nu.toISOString(), kenmerken: { onbereikbaar: nu.toISOString().slice(0, 10), code: a.status || 0 }, vervolgactie: 'Website later opnieuw proberen', score: 0 };
  const { fit, heeft } = productfit(l.segment, a.tekst, Number(l.omvang) || 0);
  const contact = contactpagina(a.tekst, a.url || l.website);
  const score = leadscore({ productfit: fit, waarde: Number(l.waarde_per_jaar) || 0, contactroute: contact, segmentKans: kansen[l.segment] ?? 0.05 });
  return {
    ...l, productfit: fit, score, contactroute: contact && !persoonsgegevens(contact) ? contact : null, onderzocht: nu.toISOString(),
    status: score >= 60 ? 'gekwalificeerd' : 'nieuw', vervolgactie: score >= 60 ? 'Voorstel klaarzetten' : 'Bewaren; nu geen voorrang',
    kenmerken: { heeft_al_hulpmiddel: heeft },
  };
}

// Van groot naar klein, maar wie waarschijnlijk al een eigen hulpmiddel heeft komt achteraan:
// van de grootste ketens in de kinderopvang bleef maar een klein deel over (24-12-2026)
const EERST = `case when l.segment = 'kinderopvang' and l.omvang >= 25 then 1 when l.segment = 'gemeenten' and l.omvang >= 40000 then 1 else 0 end`;
const basisvelden = 'l.sleutel, l.soort, l.organisatie, l.website, l.segment, l.omvang, l.waarde_per_jaar, l.waarde_soort, l.bron, l.kanaal';
async function reeks(rijen, ctx) {
  const kansen = Object.fromEntries((await ctx.opslag.geheugen('segmenten', [])).map((s) => [s.id, s.reactie?.kans ?? 0.05]));
  const uit = [];
  // Zes tegelijk, elk een andere website: snel genoeg en nooit druk op één site
  for (let i = 0; i < rijen.length; i += 6) uit.push(...await Promise.all(rijen.slice(i, i + 6).map((l) => onderzoek(l, { ...ctx, kansen }))));
  return uit;
}

export async function verrijken(ctx) {
  const rijen = await ctx.opslag.sql(`select ${basisvelden} from agents.leads l where l.onderzocht is null and l.website is not null and l.soort = 'klant'
    order by l.koopintentie desc, row_number() over (partition by l.segment order by ${EERST}, l.omvang desc nulls last, l.id), l.waarde_per_jaar desc nulls last, l.id limit 60`);
  if (!rijen.length) return { samenvatting: 'Alle leads zijn onderzocht.', nieuw: 0 };
  const leads = await reeks(rijen, ctx);
  const goed = leads.filter((l) => l.status === 'gekwalificeerd').length;
  return { samenvatting: `${leads.length} websites bekeken, ${goed} leads gekwalificeerd.`, leads, nieuw: goed, vervolg: goed ? [{ sleutel: 'verkoop.voorstellen', soort: 'verkoop.voorstellen', agent: 'verkoop' }] : [] };
}

export async function actualiseren(ctx) {
  const { opslag } = ctx;
  const rijen = await opslag.sql(`select ${basisvelden}, l.kenmerken from agents.leads l where l.soort = 'klant' and l.status in ('nieuw', 'gekwalificeerd') and (l.onderzocht < now() - interval '180 days' or (l.kenmerken ? 'onbereikbaar' and l.onderzocht < now() - interval '14 days')) order by l.onderzocht limit 24`);
  if (!rijen.length) return { samenvatting: 'Geen leads die opnieuw bekeken moeten worden.', nieuw: 0 };
  const eerder = new Set(rijen.filter((r) => r.kenmerken?.onbereikbaar).map((r) => r.sleutel));
  const leads = (await reeks(rijen.map(({ kenmerken, ...l }) => l), ctx)).map((l) => (l.kenmerken.onbereikbaar && eerder.has(l.sleutel) ? { ...l, status: 'afgevallen', vervolgactie: 'Website bestaat niet meer' } : l));
  const weg = leads.filter((l) => l.status === 'afgevallen').length;
  if (weg) await opslag.sql(`update agents.leads set status = 'afgevallen' where sleutel in (select jsonb_array_elements_text('${JSON.stringify(leads.filter((l) => l.status === 'afgevallen').map((l) => l.sleutel)).replace(/'/g, "''")}'::jsonb))`);
  return { samenvatting: `${leads.length} leads opnieuw bekeken, ${weg} afgevallen.`, leads, nieuw: weg };
}
