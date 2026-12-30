// Automation & Technical, deel 2: de dagelijkse, onafhankelijke controle van de organisatie zelf.
// Elke controle leest echte gegevens (✓ goed, ✗ fout, – nog geen bewijs). Een thema krijgt alleen
// een 10 als alles goed is én de organisatie 14 dagen in de praktijk draait. Techniek en commercie
// krijgen elk een eigen cijfer, zodat goede techniek nooit zwakke verkoop verbergt. Zie docs/agents-audit.md.
import { iso, JAARDOEL, MAANDDOEL, persoonsgegevens } from '../kern.js';

export const THEMAS = ['Architectuur', 'Zelfstandigheid', 'Markt', 'Leads', 'Marketing en SEO', 'Verkoop', 'Partners', 'Past het product bij de markt?', 'Verdienmodel', 'Klantadministratie', 'Geheugen', 'AI-kwaliteit', 'Experimenten', 'Beveiliging', 'Privacy en wet', 'Foutbestendigheid', 'Toezicht', 'Efficiëntie', 'Weinig werk voor de eigenaar', 'Strategie', 'Acquisitiekanalen', 'Kosten en opbrengst'];

// Thema's die over klanten en omzet gaan
export const COMMERCIEEL = [3, 4, 5, 6, 7, 8, 9, 20, 21, 22];

/** Het hoogste cijfer dat past bij het bewijs: gebouwd en getest is een 6, een paar dagen in gebruik een 8, 14 dagen een 10. */
export function plafond({ nr, alles, dagen }) {
  if (COMMERCIEEL.includes(nr) && !alles) return 6;
  return dagen < 3 ? 8 : dagen < 14 || !alles ? 9 : 10;
}

/** controles: [themanummer, naam, true | false | null, bewijs] → score per thema */
export function scoor(controles, dagen = 0) {
  return THEMAS.map((naam, i) => {
    const c = controles.filter(([nr]) => nr === i + 1).map(([, wat, ok, bewijs]) => ({ wat, ok, bewijs: String(bewijs) }));
    const goed = c.filter((x) => x.ok === true).length, leeg = c.filter((x) => x.ok === null).length;
    if (!c.length) return { nr: i + 1, naam, score: null, controles: c };
    // Onbewezen telt half: het is geen fout, maar ook geen resultaat
    const ruw = Math.round(((goed + leeg / 2) / c.length) * 10);
    return { nr: i + 1, naam, soort: COMMERCIEEL.includes(i + 1) ? 'commercieel' : 'organisatie', score: Math.max(1, Math.min(plafond({ nr: i + 1, alles: goed === c.length, dagen }), ruw)), controles: c };
  });
}

const gem = (l) => { const x = l.filter((t) => t.score !== null); return x.length ? Math.round((x.reduce((a, t) => a + t.score, 0) / x.length) * 10) / 10 : null; };
/** Twee cijfers, nooit bij elkaar opgeteld. */
export const cijfers = (themas) => ({ organisatie: gem(themas.filter((t) => t.soort === 'organisatie')), commercieel: gem(themas.filter((t) => t.soort === 'commercieel')) });

export async function kwaliteit({ opslag, nu }) {
  const een = async (q) => (await opslag.sql(q))[0];
  const g = Object.fromEntries(await Promise.all(['trechter', 'strategie', 'gebruik', 'experimenten', 'dekking', 'omzet', 'hartslag', 'ontbreekt', 'kwaliteit', 'pauze', 'kanalen', 'economie', 'betalen', 'vindbaar', 'zoekdata'].map(async (k) => [k, await opslag.geheugen(k)])));
  const t = await een(`select count(*) filter (where status = 'klaar')::int as klaar, count(*) filter (where status = 'mislukt')::int as mislukt, count(distinct soort) filter (where status = 'klaar')::int as soorten,
    (select count(*)::int from agents.taken where status = 'open' and uitvoerder = 'automaat' and niet_voor < now() - interval '4 days') as oud, (select count(*)::int from agents.taken where status = 'open' and uitvoerder = 'claude' and deadline < current_date) as telaat,
    (select count(distinct (op at time zone 'Europe/Amsterdam')::date)::int from agents.logboek where op > now() - interval '14 days') as dagen from agents.taken where uitvoerder = 'automaat' and afgerond > now() - interval '7 days'`);
  const l = await een(`select count(*)::int as n, count(distinct segment)::int as segmenten, count(*) filter (where onderzocht is not null)::int as onderzocht, count(*) filter (where status = 'gekwalificeerd')::int as goed, count(*) filter (where koopintentie >= 60)::int as intentie, count(*) filter (where bron is null or bron = '')::int as zonderbron,
    (select count(*)::int from (select 1 from agents.leads where kanaal <> 'site' group by lower(organisatie) having count(*) > 1) x) as dubbel, (select count(*)::int from agents.leads where soort = 'partner' and status not in ('nieuw', 'gekwalificeerd', 'afgevallen')) as partners from agents.leads where soort = 'klant'`);
  const k = await een(`select count(*)::int as n, count(distinct soort)::int as bronnen, count(*) filter (where gevonden > now() - interval '30 days')::int as vers from agents.kansen where status <> 'afgevallen'`);
  const b = await een(`select count(*) filter (where naam in ('google', 'bing', 'duckduckgo', 'ecosia', 'chatgpt', 'perplexity', 'gemini', 'copilot', 'claude'))::int as zoek, coalesce(sum(aantal), 0)::int as bezoek from agents.teller where soort = 'bron' and dag > current_date - 28`);
  const v = await een(`select count(*)::int as aanvragen, count(*) filter (where not exists (select 1 from agents.leads l where l.bericht = b.id))::int as onverwerkt, (select count(*)::int from agents.mails m join agents.leads l on l.id = m.lead where m.op > now() - interval '30 days' and l.toestemming = 'geen') as zondertoestemming from public.berichten b where (soort like '%pilot%' or soort like '%organisatie%' or soort like '%zakelijk%') and aangemaakt between now() - interval '90 days' and now() - interval '4 hours'`);
  const s = await een(`select (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname in ('public', 'agents', 'private') and not c.relrowsecurity) as zonderrls,
    (select count(*)::int from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind = 'r' and n.nspname = 'agents' and (has_table_privilege('anon', c.oid, 'select') or has_table_privilege('authenticated', c.oid, 'select'))) as open, (select count(*)::int from public.berichten where aangemaakt < now() - interval '100 days') as oudeberichten,
    (select extract(epoch from now() - max(gemaakt))::float / 3600 from agents.kopieen) as kopie, (select count(*)::int from agents.geheugen_versies) as versies, (select count(*)::int from agents.lead_log) as overgangen`);
  const r = await een(`select (select count(*)::int from agents.rapporten where gemaakt > now() - interval '8 days' and gemaild) as rapport, (select count(*)::int from agents.besluiten where antwoord is null) as besluiten, (select count(*)::int from agents.besluiten where antwoord in ('ja', 'nee') and verwerkt is null and beantwoord < now() - interval '1 day') as blijftliggen, (select sinds is not null from private.agents_storing) as storing`);
  // Zelf nakijken in plaats van aannemen: staat er toch iets persoonlijks in, en heeft elk getal een bron?
  const prive = (await opslag.sql(`select concat_ws(' ', behoefte, contactroute, vervolgactie, kenmerken::text) as x from agents.leads where kanaal <> 'site' and concat_ws(' ', behoefte, contactroute, vervolgactie, kenmerken::text) ~ '@|06[ -]?[0-9]'`)).filter((x) => persoonsgegevens(x.x)).length;
  const q = await een(`select count(*)::int as n, count(*) filter (where bron = '')::int as zonder from agents.metingen`);
  const wacht = (await een(`select to_regclass('cron.job_run_details') is not null as er`)).er
    ? (await een(`select count(*)::int as n from cron.job_run_details d join cron.job j on j.jobid = d.jobid where j.jobname = 'toeslagbuddy-agents-wacht' and d.status = 'succeeded' and d.start_time > now() - interval '3 hours'`)).n > 0 : null;
  // De controleur staat los van ons: we lezen zijn uitkomst, maar kunnen er niets aan veranderen
  const los = await een(`select r.op, extract(epoch from now() - r.op)::float / 3600 as uur, (select count(*)::int from private.bevindingen where opgelost is null) as open from private.controle_run r`);
  const uur = (plek) => (g.hartslag?.[plek] ? (nu - new Date(g.hartslag[plek])) / 3600000 : null);
  const db = uur('database'), gh = uur('github'), exp = g.experimenten || [], pilots = g.trechter?.fasen?.find((f) => f.id === 'pilot')?.aantal || 0, klanten = g.trechter?.fasen?.find((f) => f.id === 'klant')?.aantal || 0;
  const kan = (g.kanalen || []).filter((x) => x.stand === 'aan'), ec = g.economie, tr = (g.betalen || []).filter((x) => ['betalingsbereid', 'omzet'].includes(x.trede));
  const klaarExp = exp.filter((e) => e.conclusie).length, gelezen = !(g.ontbreekt || []).some((x) => /TradeTracker|Daisycon/.test(x));
  const c = [
    [1, 'Beide startpunten werken', db === null || gh === null ? null : db < 4 && gh < 48, `database ${db === null ? 'nog niet' : `${Math.round(db)} uur geleden`}, GitHub ${gh === null ? 'nog niet' : `${Math.round(gh)} uur geleden`}`], [1, 'Geen werk dat blijft liggen', t.oud === 0, `${t.oud} taken ouder dan vier dagen`],
    [2, 'Elke dag zelf gestart', t.dagen >= 14 ? true : null, `${t.dagen} van de laatste 14 dagen`], [2, 'Alle soorten werk lopen', t.soorten >= 15, `${t.soorten} soorten in een week`],
    [3, 'Doorlopend nieuwe kansen', k.vers >= 3, `${k.vers} nieuw in 30 dagen`], [3, 'Kansen uit verschillende bronnen', k.bronnen >= 3 ? true : k.bronnen ? null : false, `${k.bronnen} soorten`],
    [4, 'Meer dan één doelgroep', l.segmenten >= 3, `${l.segmenten} doelgroepen`], [4, 'Genoeg onderzocht', l.onderzocht >= 100, `${l.onderzocht} van ${l.n}`], [4, 'Bron bij elke lead', l.zonderbron === 0, `${l.zonderbron} zonder bron`], [4, 'Koopintentie bekend', l.intentie > 0 ? true : null, `${l.intentie} organisaties`],
    [5, 'Live site in orde voor zoekmachines', g.vindbaar?.controles ? g.vindbaar.controles.every((x) => x.ok) : null, g.vindbaar?.controles ? g.vindbaar.controles.filter((x) => !x.ok).map((x) => x.wat.toLowerCase()).join(', ') || `${g.vindbaar.controles.length} controles goed` : 'nog niet gecontroleerd'], [5, 'Zoekcijfers van Google of Bing', g.zoekdata?.google || g.zoekdata?.bing ? true : null, g.zoekdata?.google || g.zoekdata?.bing ? 'gekoppeld' : 'nog niet gekoppeld'],
    [5, 'Bezoekers uit zoekmachines', b.zoek > 0 ? true : null, `${b.zoek} dagen met bezoek uit een zoekmachine`], [5, 'Genoeg bezoek om van te leren', b.bezoek >= 1000 ? true : null, `${b.bezoek} bezoeken in 28 dagen`],
    [6, 'Elke aanvraag binnen vier uur verwerkt', v.aanvragen ? v.onverwerkt === 0 : null, `${v.onverwerkt} van ${v.aanvragen} te laat`], [6, 'Er zijn klanten', klanten > 0 ? true : null, `${klanten} klanten`],
    [7, 'Partner voor de meeste onderwerpen', (g.dekking?.heeft || []).length >= 5, `${(g.dekking?.heeft || []).length} onderwerpen`], [7, 'Contact met een partner', l.partners > 0 ? true : null, `${l.partners} in gesprek`],
    [8, 'Organisaties gebruiken het echt', pilots >= 3 ? true : null, `${pilots} doen mee`], [8, 'Ze blijven het gebruiken', g.gebruik?.actief ? !g.gebruik.gestopt || g.gebruik.actief > g.gebruik.gestopt : null, `${g.gebruik?.actief || 0} actief, ${g.gebruik?.gestopt || 0} gestopt`],
    [9, 'Inkomsten worden gelezen', gelezen, (g.ontbreekt || []).join(', ') || 'TradeTracker en Daisycon'], [9, 'Er is omzet', (g.omzet?.gerealiseerd?.jaar || 0) > 0 ? true : null, g.omzet?.gerealiseerd ? 'zie omzet' : 'nog niet gemeten'],
    [10, 'Geen dubbele organisaties', l.dubbel === 0, `${l.dubbel} dubbel`], [10, 'Stappen worden vastgelegd', s.overgangen > 0 ? true : null, `${s.overgangen} overgangen`],
    [11, 'Reservekopie van vannacht', s.kopie !== null && s.kopie < 30, s.kopie === null ? 'nog geen kopie' : `${Math.round(s.kopie)} uur oud`], [11, 'Versies met herkomst', s.versies > 0, `${s.versies} versies`],
    [12, 'Leads zonder persoonsgegevens', prive === 0, `${prive} leads met een mailadres of mobiel nummer`], [12, 'Elk getal heeft een bron', q.zonder === 0, `${q.zonder} van ${q.n} metingen zonder bron`],
    [13, 'Elk experiment is compleet beschreven', exp.length > 0 && exp.every((e) => e.hypothese && e.doelgroep && e.looptijd), `${exp.length} lopend`], [13, 'Er is iets geleerd', klaarExp > 0 ? true : null, `${klaarExp} met een conclusie`],
    [14, 'Alle tabellen afgeschermd', s.zonderrls === 0 && s.open === 0, `${s.zonderrls} zonder afscherming, ${s.open} open`],
    [15, 'Geen mail zonder toestemming', v.zondertoestemming === 0, `${v.zondertoestemming} mails`], [15, 'Oude berichten gewist', s.oudeberichten === 0, `${s.oudeberichten} te oud`],
    [16, 'Hoogstens 5% mislukt', t.klaar + t.mislukt ? t.mislukt / (t.klaar + t.mislukt) <= 0.05 : null, `${t.mislukt} van ${t.klaar + t.mislukt}`], [16, 'Geen storing', !r.storing, r.storing ? 'storing gemeld' : 'alles loopt'],
    [17, 'De losse controleur liep vandaag', los.op === null ? null : los.uur < 3, los.op === null ? 'nog niet gestart' : `${Math.round(los.uur)} uur geleden`], [17, 'Geen open bevinding van de controleur', los.op === null ? null : los.open === 0, `${los.open} open`],
    [17, 'Weekrapport verstuurd', r.rapport > 0 ? true : null, `${r.rapport} in acht dagen`], [17, 'Controle op uitval loopt elk uur', wacht, wacht === null ? 'geen klok gevonden' : 'laatste drie uur gelezen'],
    [18, 'Ruim binnen de gratis limieten', !(g.pauze?.verzamelen) && (g.pauze?.mb || 0) < 400, `database ${g.pauze?.mb ?? '?'} van 500 MB`],
    [19, 'Besluiten worden uitgevoerd', r.blijftliggen === 0, `${r.blijftliggen} blijven liggen`], [19, 'Hoogstens drie vragen aan de eigenaar', r.besluiten <= 3, `${r.besluiten} open`], [19, 'Opdrachten op tijd', t.telaat === 0, `${t.telaat} te laat`],
    [20, 'Koers van de laatste vijf weken', g.strategie?.op ? (nu - new Date(g.strategie.op)) / 86400000 <= 35 : null, g.strategie?.koers || 'nog geen koers'], [20, 'Doel in zicht', (g.omzet?.gerealiseerd?.jaar || 0) >= JAARDOEL ? true : null, `doel € ${MAANDDOEL.toLocaleString('nl-NL')} per maand`],
    [21, 'Minstens vijf kanalen staan aan', kan.length >= 5, `${kan.length} kanalen`], [21, 'Bezoek uit meer dan één kanaal', kan.filter((x) => x.bezoek > 0).length >= 2 ? true : null, `${kan.filter((x) => x.bezoek > 0).length} kanalen met bezoek`], [21, 'Een kanaal werkt aantoonbaar', kan.some((x) => x.oordeel === 'werkt') ? true : null, kan.length ? kan.map((x) => x.oordeel).filter((x, i, l) => l.indexOf(x) === i).join(', ') : 'nog niet gemeten'],
    [22, 'Rekensom naar het jaardoel', Boolean(ec?.scenarios?.length), ec ? `${ec.aannames} aannames` : 'nog niet gemaakt'], [22, 'Aannames vervangen door metingen', ec && Object.keys(ec.gemeten || {}).length >= 3 ? true : null, `${Object.keys(ec?.gemeten || {}).length} gemeten`], [22, 'Iemand heeft betaald', tr.length ? true : null, tr.length ? tr.map((x) => x.naam).join(', ') : 'nog niemand'],
  ];
  const themas = scoor(c, t.dagen);
  const twee = cijfers(themas);
  // Weer in orde? Dan verdwijnt de opdracht vanzelf van het bord
  const sleutel = (wat) => `kwaliteit:${wat.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  const nog = themas.flatMap((x) => x.controles.filter((y) => y.ok === false).map((y) => sleutel(y.wat)));
  await opslag.sql(`update agents.taken set status = 'vervallen', afgerond = now() where uitvoerder = 'claude' and status = 'open' and sleutel like 'kwaliteit:%' and not (sleutel = any ('{${nog.map((x) => `"${x}"`).join(',')}}'::text[]))`);
  await opslag.onthoud('kwaliteit', { op: iso(nu), ...twee, themas });
  const was = new Set((g.kwaliteit?.themas || []).flatMap((x) => x.controles.filter((y) => y.ok === false).map((y) => y.wat)));
  const fout = themas.flatMap((x) => x.controles.filter((y) => y.ok === false).map((y) => ({ thema: x.naam, ...y }))), erbij = fout.filter((f) => !was.has(f.wat));
  return {
    samenvatting: `Organisatie ${String(twee.organisatie).replace('.', ',')}, commercieel ${String(twee.commercieel).replace('.', ',')}. ${fout.length ? `Niet in orde: ${fout.map((f) => `${f.wat.toLowerCase()} (${f.bewijs})`).join('; ')}`.slice(0, 700) : 'Geen fouten gevonden'}.`, nieuw: erbij.length,
    vervolg: fout.slice(0, 3).map((f) => ({ sleutel: sleutel(f.wat), soort: 'techniek.kwaliteit', agent: 'techniek', uitvoerder: 'claude', prioriteit: 7, invoer: { titel: `Niet in orde: ${f.wat.toLowerCase()}`, reden: `${f.thema}: ${f.bewijs}`, openbaar: f.thema } })),
  };
}
