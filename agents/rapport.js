// Het weekrapport van de orkestrator: kort, zestien vaste onderdelen, en wat de eigenaar
// deze week zelf kan doen (hoogstens een halfuur). Gaat per mail naar info@ en staat in /beheer/.
// Omzet staat nooit bij elkaar opgeteld: gerealiseerd is een meting, de rest heet zoals het is.
import { AGENTS } from './register.js';
import { q, j } from './opslag.js';
import { MAANDDOEL } from './kern.js';

const euro = (n) => `€ ${Math.round(n).toLocaleString('nl-NL')}`;
const cent = (n) => `€ ${Number(n || 0).toLocaleString('nl-NL', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const komma = (n) => String(n ?? '?').replace('.', ',');
const lijst = (r, anders = '- Geen.') => (r.length ? r.map((x) => `- ${x}`).join('\n') : anders);
const kort = (t, n) => (String(t).length > n ? `${String(t).slice(0, n - 1).trimEnd()}…` : String(t));

/** Negen vaste vragen over vindbaarheid en bereik, elk op één regel. */
export function groei(b, kansen) {
  if (!b) return '- Nog niet gemeten.';
  const n = (x) => (x === null || x === undefined ? '?' : Number(x).toLocaleString('nl-NL')), tegen = (p) => (p ? `${n(p.nu)}${p.voor === null || p.voor === undefined ? '' : ` (was ${n(p.voor)})`}` : 'niet gekoppeld');
  const l = (r, f, anders) => (r?.length ? r.slice(0, 3).map(f).join(', ') : anders), v = b.vindbaar, week = [b.gepubliceerd?.length ? `nieuw ${l(b.gepubliceerd, String)}${b.gepubliceerd.length > 3 ? ` en ${b.gepubliceerd.length - 3} meer` : ''}` : '', b.bijgewerkt?.length ? `${b.bijgewerkt.length} pagina's bijgewerkt` : ''].filter(Boolean).join('; ');
  return [
    `Gepubliceerd: ${week || 'niets nieuws'}`,
    `Zichtbaar: getoond in Google en Bing ${tegen(b.bereik.vertoningen)}, aangeklikt ${tegen(v.klikken)}${v.index ? `, ${v.index.goed} van ${v.index.totaal} pagina's in Google` : ''}. Vanuit AI-zoekmachines ${tegen(v.ai)} bezoeken`,
    `Nieuwe zoekvragen: ${l(b.vragen, (x) => `“${kort(x.zoekvraag, 50)}”`, 'nog geen gegevens')}`,
    `Groeit: ${l(b.groeit, (x) => `${x.pagina} (${n(x.voor)} naar ${n(x.nu)})`, b.vergelijken ? 'geen pagina duidelijk' : `te vroeg, ${b.dagen} dagen geteld`)}`,
    `Bezoek: ${tegen(b.bereik.bezoek)}, uit ${l([...b.groepen].sort((x, y) => y.nu - x.nu), (x) => `${x.naam.toLowerCase()} ${n(x.nu)}`, 'nog onbekend')}`,
    ...(b.radar?.bekeken ? [`ToeslagenRadar: ${n(b.radar.begonnen)} begonnen, ${n(b.radar.klaar)} klaar, ${n(b.radar.kans)} zagen een nieuwe kans, ${n(b.radar.verder)} gingen door naar aanvragen of uitleg${b.radar.grootste ? `. Meeste uitval bij vraag ${b.radar.grootste.vraag} (${Math.round(b.radar.grootste.weg * 100)}%)` : ''}${b.radar.vanaf?.length ? `. Meeste mensen komen er via ${b.radar.vanaf[0].pagina}` : ''}`] : []),
    ...(b.beelden?.length ? [`Beeld: ${b.beelden[0].beeld} werkt het best, ${n(b.beelden[0].klik)} van ${n(b.beelden[0].gezien)} kijkers gebruikten de knop${b.beelden[0].gezien < 100 ? ' (te weinig om iets te zeggen)' : ''}`] : []),
    `Werkt niet: ${l(b.daalt, (x) => `${x.pagina} (${n(x.voor)} naar ${n(x.nu)})`, b.vergelijken ? 'geen pagina daalt duidelijk' : 'te vroeg om te zeggen')}`,
    `Nieuwe kansen: ${l(kansen, (x) => kort(x.titel, 90), 'geen')}`,
    `Levert op: ${tegen(b.commercieel.partner)} partnerklikken, ${n(b.commercieel.conversies)} verkopen, ${cent(b.commercieel.commissie.nu)}`,
    `Volgende week: ${kansen?.length ? kort(kansen[0].titel, 90) : 'doorgaan met meten'}${b.zelf?.length ? '; jouw stappen staan bovenaan' : ''}`,
  ].map((x) => `- ${x}`).join('\n');
}

export async function maakRapport({ opslag, nu }, { week, mail = true }) {
  const sql = opslag.sql, een = async (query) => (await sql(query))[0];
  const g = Object.fromEntries(await Promise.all(['ontbreekt', 'pauze', 'geleerd', 'dekking', 'experimenten', 'opvolgen', 'kantoren', 'effecten', 'lus', 'functies', 'trechter', 'omzet', 'strategie', 'gebruik', 'kwaliteit', 'hartslag', 'economie', 'kanalen', 'betalen', 'bereik', 'zoekkansen'].map(async (k) => [k, await opslag.geheugen(k)])));
  const kansen = await sql(`select titel, vervolgstap, waarde_soort, klantwaarde::float as klantwaarde, gevonden > now() - interval '7 days' as nieuw from agents.kansen where status <> 'afgevallen' order by (gevonden > now() - interval '7 days') desc, score desc limit 4`);
  const nieuweKansen = (await een(`select count(*)::int as n from agents.kansen where gevonden > now() - interval '7 days'`)).n;
  const nieuw = await sql(`select segment, count(*) filter (where aangemaakt > now() - interval '7 days')::int as gevonden, count(*) filter (where status = 'gekwalificeerd' and onderzocht > now() - interval '7 days')::int as goed from agents.leads where soort = 'klant' group by segment order by goed desc, gevonden desc`);
  const aanvragen = (await een(`select count(*)::int as n from agents.leads where kanaal = 'site' and aangemaakt > now() - interval '7 days'`)).n;
  const fase = Object.fromEntries((await sql(`select status, count(*)::int as n from agents.leads group by status`)).map((r) => [r.status, r.n]));
  const partner = (await een(`select count(*)::int as n from agents.leads where soort = 'partner' and status = 'gekwalificeerd'`)).n;
  const top = await sql(`select organisatie, segment, score, contactroute, voorstel like 'NIET BELLEN%' as brief from agents.leads where status = 'gekwalificeerd' and voorstel is not null and soort = 'klant' order by koopintentie desc, (voorstel like 'NIET BELLEN%'), score desc limit 5`);
  const gelezen = (await sql(`select distinct bron from agents.metingen where maat = 'omzetbron' and dag > current_date - 7 order by bron`)).map((r) => r.bron);
  const bronnen = await sql(`select kanaal, sum(waarde)::int as n from agents.metingen where maat = 'verwijzer' and dag > current_date - 8 group by kanaal order by n desc limit 4`);
  const bezoek = await een(`select coalesce(sum(waarde), 0)::int as n, count(*)::int as dagen from agents.metingen where maat = 'bezoeken' and dag > current_date - 8`);
  const per = await sql(`select agent, count(*) filter (where status = 'klaar')::int as klaar, count(*) filter (where status = 'mislukt')::int as mis, count(*) filter (where status = 'klaar' and coalesce((resultaat->>'nieuw')::numeric, 0) > 0)::int as raak from agents.taken where coalesce(afgerond, now()) > now() - interval '7 days' and uitvoerder = 'automaat' group by agent order by agent`);
  const letop = await sql(`select distinct on (agent, left(tekst, 60)) agent, tekst from agents.logboek where niveau <> 'info' and op > now() - interval '7 days' order by agent, left(tekst, 60), op desc limit 4`);
  const volgende = await sql(`select soort, invoer->>'titel' as titel from agents.taken where status = 'open' and niet_voor < now() + interval '7 days' order by prioriteit desc limit 4`);
  const besluiten = await sql(`select vraag from agents.besluiten where antwoord is null or antwoord = 'later' order by id limit 3`);
  const mis = (await een(`select count(*)::int as n from agents.taken where status = 'mislukt' and afgerond > now() - interval '7 days'`)).n;

  const jij = [
    ...(besluiten.length ? [`Beantwoord ${besluiten.length} ${besluiten.length === 1 ? 'vraag' : 'vragen'} in /beheer/ (±2 minuten).`] : []),
    ...(aanvragen ? [`${aanvragen === 1 ? '1 aanvraag kreeg' : `${aanvragen} aanvragen kregen`} automatisch mail. Kijk of iemand iets terugvroeg.`] : []),
    ...(top.filter((t) => !t.brief).length ? [`Mag, hoeft niet: bel ${top.filter((t) => !t.brief).length} ${top.filter((t) => !t.brief).length === 1 ? 'organisatie' : 'organisaties'} met het belbriefje uit /beheer/ (±20 minuten).`] : []),
  ];
  // Wat alleen de eigenaar kan: hoogstens twee per week, de belangrijkste eerst
  for (const z of (g.bereik?.zelf || []).slice(0, 2)) jij.push(`${z.wat}. ${z.hoe} ${z.waar}`);
  const o = g.omzet || {}, t = g.trechter, exp = g.experimenten || [];
  const slecht = (g.kwaliteit?.themas || []).flatMap((x) => x.controles.filter((c) => c.ok === false).map((c) => `Niet in orde: ${c.wat.toLowerCase()} (${c.bewijs})`));
  // Commerciële risico's volgen uit de cijfers, niet uit een vaste lijst
  const risico = [
    !(fase.klant > 0) && 'Nog geen betalende klant: of organisaties willen betalen, is niet bewezen.',
    g.gebruik?.gestopt > 0 && `${g.gebruik.gestopt} ${g.gebruik.gestopt === 1 ? 'website gebruikt' : 'websites gebruiken'} de rekenhulp niet meer.`,
    (g.dekking?.heeft || []).length === 1 && 'Alle commissie hangt aan één onderwerp.',
    bezoek.dagen > 0 && bezoek.n < 200 && 'Te weinig bezoek om van commissies te kunnen leven.',
    exp.some((e) => e.uitkomst === 'nee') && 'Een aanname bleek niet te kloppen; zie conversie.',
  ].filter(Boolean).slice(0, 3);
  const pct = (x) => `${Math.round(x * 100)}%`;
  const inhoud = { week, nieuw, aanvragen, fase, partner, bezoek, per, trechter: t, omzet: o, strategie: g.strategie, kwaliteit: g.kwaliteit ? { organisatie: g.kwaliteit.organisatie, commercieel: g.kwaliteit.commercieel } : null, economie: g.economie, bereik: g.bereik, kanalen: g.kanalen, betalen: g.betalen, besluiten };
  // Wat is er nodig, welk kanaal levert iets op en betaalt er al iemand?
  // Verwacht naast werkelijk: de lopende maand en de laatste drie maanden daarvoor
  const loop = (g.economie?.maanden || []).filter((m) => m.stand !== 'komt').slice(-4).map((m) => {
    const naam = new Date(`${m.maand}-15T12:00:00Z`).toLocaleDateString('nl-NL', { month: 'long', year: 'numeric' });
    const af = m.verschil === null ? '' : `, ${m.verschil >= 0 ? 'op koers' : `${cent(-m.verschil)} achter`}`;
    return `${naam}${m.loopt ? ' (loopt)' : ''}: verwacht ${m.verwacht === null ? '–' : euro(m.verwacht)}, werkelijk ${m.omzet === null ? 'niet gemeten' : cent(m.omzet)}${m.wacht ? ` (wacht: ${cent(m.wacht)})` : ''}${af}; bezoeken ${m.bezoek === null ? 'niet gemeten' : m.bezoek.toLocaleString('nl-NL')}${m.bezoekVerwacht === null ? '' : ` van ${m.bezoekVerwacht.toLocaleString('nl-NL')} nodig`}`;
  });
  const real = g.economie?.scenarios?.[1], werk = g.economie?.werk, kan = (g.kanalen || []).filter((k) => k.stand === 'aan'), nl = (n) => (n === null || n === undefined ? '?' : n.toLocaleString('nl-NL'));
  const druk = [...kan].sort((a, b) => b.bezoek - a.bezoek).filter((k) => k.bezoek).slice(0, 3);
  const verst = ['omzet', 'betalingsbereid', 'interesse', 'onderbouwd'].map((t) => (g.betalen || []).filter((b) => b.trede === t)).find((l) => l.length) || [];
  const tekst = `ToeslagBuddy weekrapport ${week}

WAT JIJ DEZE WEEK KUNT DOEN (hoogstens een halfuur)
${lijst(jij, '- Niets. Alles loopt.')}

GROEI: GEVONDEN WORDEN (laatste 28 dagen)
${groei(g.bereik, g.zoekkansen)}

1. Marktkansen: ${nieuweKansen} nieuw
${lijst(kansen.map((k) => `${k.nieuw ? 'Nieuw: ' : ''}${kort(k.titel, 90)}${k.klantwaarde ? `, ${euro(k.klantwaarde)} per jaar (${k.waarde_soort})` : ''}`))}
2. Leads deze week
${lijst(nieuw.filter((n) => n.gevonden || n.goed).slice(0, 5).map((n) => `${n.segment}: ${n.gevonden} gevonden, ${n.goed} gekwalificeerd`))}
3. Beste doelgroepen: ${kort(Object.entries(g.geleerd?.doelgroepen || {}).map(([k, x]) => `${k} ${pct(x.kans)} reactie (${x.soort}, ${x.n} contacten)`).join('; ') || 'nog geen contacten om van te leren', 300)}
4. Zakelijke aanvragen: ${aanvragen}
5. Demo's en deelnemers: ${fase.demo || 0} demo, ${fase.pilot || 0} doen mee, ${fase.klant || 0} klant. ${g.gebruik?.actief ? `${g.gebruik.actief} websites gebruiken de rekenhulp.` : 'Nog geen website gebruikt de rekenhulp.'}${g.kantoren?.getekend ? `CRM: ${g.kantoren.gratis} kantoren in de gratis maand, ${g.kantoren.wil_door} willen betalen, ${g.kantoren.gestopt} gestopt. ` : ''}${g.opvolgen?.evaluatie?.aantal ? ` Evaluaties van hulpverleners: ${g.opvolgen.evaluatie.aantal}, waarvan ${['1', '2-5', '5-plus'].reduce((n, k) => n + (g.opvolgen.evaluatie.gevonden[k] || 0), 0)} iets nieuws vonden en ${g.opvolgen.evaluatie.opnieuw.ja || 0} het opnieuw willen gebruiken.` : ''}
6. Verkoopkansen
${lijst(top.map((x) => `${kort(x.organisatie, 60)} (${x.segment}, score ${x.score})${x.brief ? ', alleen per brief' : ''}`))}${g.opvolgen?.stil && Object.keys(g.opvolgen.stil).length ? `\n- Blijft liggen: ${Object.entries(g.opvolgen.stil).map(([k, n]) => `${n}× ${k}`).join(', ')}` : ''}
7. Partnerkansen: ${partner} organisaties. Partnerlinks voor ${(g.dekking?.heeft || []).join(', ') || 'nog niets'}; nog zonder ${(g.dekking?.mist || []).slice(0, 4).join(', ') || 'niets'}
8. Conversie: ${t?.lek ? `zwakste stap is ${t.lek.naam.toLowerCase()} (${t.lek.reden}).` : 'nog niet te meten.'}
${lijst([...exp.filter((e) => e.conclusie).slice(0, 2).map((e) => `${e.vraag} ${e.conclusie}: ${e.resultaat}`), ...(exp.some((e) => !e.conclusie) ? [`${exp.filter((e) => !e.conclusie).length} experimenten lopen nog`] : []), ...(g.effecten?.length ? [`Verbeteringen aan de site: ${['beter', 'geen-verschil', 'slechter'].map((k) => `${g.effecten.filter((e) => e.uitkomst === k).length} ${k.replace('-', ' ')}`).join(', ')}`] : []), ...(bronnen.length ? [`Bezoekers komen van ${bronnen.map((b) => `${b.kanaal} (${b.n})`).join(', ')}; ${bezoek.n} bezoeken in ${bezoek.dagen} dagen`] : [`Bezoeken: ${bezoek.dagen ? `${bezoek.n} in ${bezoek.dagen} dagen` : 'niet gemeten'}`])])}
Kanalen (28 dagen): ${druk.map((k) => `${k.naam} ${nl(k.bezoek)}`).join(', ') || 'nog geen bezoek gemeten'}${kan.some((k) => k.oordeel === 'levert niets op') ? `. Levert niets op: ${kan.filter((k) => k.oordeel === 'levert niets op').map((k) => k.naam).join(', ')}` : ''}
Betaalt iemand al? ${verst.length ? `Verst: ${kort(verst.map((b) => `${b.naam} (${b.trede}: ${b.waarom})`).join('; '), 220)}` : 'nog niet onderzocht'}
9. Gerealiseerde omzet: ${gelezen.length && o.gerealiseerd ? `${cent(o.gerealiseerd.maand)} in 30 dagen, ${cent(o.gerealiseerd.jaar)} in een jaar (gemeten bij ${gelezen.join(' en ')}). Wacht op goedkeuring: ${cent(o.wacht.bedrag)}` : 'niet gemeten'}. Doel: ${euro(MAANDDOEL)} per maand${loop.length ? `\nVerwacht en werkelijk (het pad is een plan, geen voorspelling)\n${lijst(loop)}` : ''}
10. Verwachte omzet: ${o.verwacht?.soort === 'hypothese' ? `${euro(o.verwacht.laag)} tot ${euro(o.verwacht.hoog)} per jaar (hypothese)` : 'te weinig gegevens voor een verwachting'}. Mogelijk uit gesprekken: ${euro(o.mogelijk?.bedrag || 0)} (aanname, pas met een KvK-nummer)${real ? `\nNodig voor ${euro(g.economie.doel)}: ${nl(real.alleenBezoek)} bezoeken per maand, of ${nl(real.alleenOrganisaties)} betalende organisaties, of ${nl(real.mix.organisaties)} organisaties en ${nl(real.mix.bezoek)} bezoeken (realistisch, ${g.economie.aannames} aannames)${g.economie.nu ? `. Met het bezoek van nu: ${cent(g.economie.nu.laag)} tot ${cent(g.economie.nu.hoog)} per maand (hypothese)` : ''}` : ''}
11. Agents${g.kwaliteit ? `. Organisatie ${komma(g.kwaliteit.organisatie)}, commercieel ${komma(g.kwaliteit.commercieel)} (van 10)` : ''}
${lijst(per.map((p) => `${AGENTS[p.agent]?.naam || p.agent}: ${p.klaar} klaar, ${p.raak} met resultaat${p.mis ? `, ${p.mis} mislukt` : ''}`))}
12. Kosten: € 0 extra, ${werk?.succes != null ? `${pct(werk.succes)} van het werk lukt` : 'werk nog niet gemeten'}, ${werk?.antwoorden ?? 0} keer jouw hulp nodig in vier weken. Database ${g.pauze?.mb ?? '?'} van 500 MB${g.pauze?.verzamelen ? ', verzamelen gestopt' : ''}
13. Technische problemen
${lijst([...(mis ? [`${mis} taken mislukt`] : []), ...(g.ontbreekt || []).map((x) => `Ontbreekt: ${kort(x, 120)}`), ...slecht.slice(0, 3).map((x) => kort(x, 140)), ...letop.map((l) => kort(l.tekst, 140))].slice(0, 6))}
14. Commerciële risico's
${lijst(risico)}
15. Volgende week${g.strategie ? `. Koers: ${g.strategie.koers.toLowerCase()}` : ''}
${lijst(volgende.map((v) => kort(v.titel || v.soort, 110)))}
16. Besluiten voor jou (antwoord in /beheer/)
${lijst(besluiten.map((b) => b.vraag))}`.slice(0, 8900);

  await sql(`insert into agents.rapporten (week, inhoud, tekst) values (${q(week)}, ${j(inhoud)}, ${q(tekst)}) on conflict (week) do update set inhoud = excluded.inhoud, tekst = excluded.tekst, gemaakt = now()`);
  // De bestaande berichtenroute stuurt het rapport door naar de eigenaar; geen extra dienst nodig
  if (mail) await sql(`with m as (insert into public.berichten (soort, onderwerp, email, naam, tekst) values ('weekrapport', ${q(`Weekrapport ${week}`)}, 'info@toeslagbuddy.nl', 'Orkestrator', ${q(tekst)}) returning id) update agents.rapporten set gemaild = true where week = ${q(week)} and exists (select 1 from m)`);
  return { week, tekst, onderdelen: 16 };
}
