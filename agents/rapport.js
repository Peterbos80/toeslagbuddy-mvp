// Het weekrapport van de orkestrator: kort, veertien vaste onderdelen, en wat de eigenaar
// deze week zelf moet doen (hoogstens een halfuur). Gaat per mail naar info@ en staat in /beheer/.
import { AGENTS } from './register.js';
import { q, j } from './opslag.js';

const euro = (n) => `€ ${Math.round(n).toLocaleString('nl-NL')}`;
const lijst = (r, anders = '- Geen.') => (r.length ? r.map((x) => `- ${x}`).join('\n') : anders);

export async function maakRapport({ opslag, nu }, { week, mail = true }) {
  const sql = opslag.sql;
  const [seg, prog, ontbreekt, pauze, geleerd, dekking, exp, opv] = await Promise.all(['segmenten', 'prognose', 'ontbreekt', 'pauze', 'geleerd', 'dekking', 'experimenten', 'opvolgen'].map((k) => opslag.geheugen(k)));
  const nieuw = await sql(`select segment, count(*) filter (where aangemaakt > now() - interval '7 days')::int as gevonden, count(*) filter (where status = 'gekwalificeerd' and onderzocht > now() - interval '7 days')::int as goed from agents.leads where soort = 'klant' group by segment order by goed desc, gevonden desc`);
  const aanvragen = Number((await sql(`select count(*)::int as n from agents.leads where kanaal = 'site' and aangemaakt > now() - interval '7 days'`))[0].n);
  const fase = Object.fromEntries((await sql(`select status, count(*)::int as n from agents.leads group by status`)).map((r) => [r.status, r.n]));
  const partner = Number((await sql(`select count(*)::int as n from agents.leads where soort = 'partner' and status = 'gekwalificeerd'`))[0].n);
  const top = await sql(`select organisatie, segment, score, contactroute from agents.leads where status = 'gekwalificeerd' and voorstel is not null order by (soort = 'klant') desc, score desc limit 5`);
  const omzet = Number((await sql(`select coalesce(sum(waarde), 0)::float as n from agents.metingen where maat = 'commissie' and dag > current_date - 7`))[0].n);
  const gelezen = (await sql(`select distinct bron from agents.metingen where maat = 'omzetbron' and dag > current_date - 7 order by bron`)).map((r) => r.bron);
  const effecten = await opslag.geheugen('effecten', []);
  const lus = await opslag.geheugen('lus', null);
  const kaart = (await opslag.geheugen('functies', {})).kaart || [];
  const bronnen = await sql(`select kanaal, sum(waarde)::int as n from agents.metingen where maat = 'verwijzer' and dag > current_date - 8 group by kanaal order by n desc limit 5`);
  const bezoek = (await sql(`select coalesce(sum(waarde), 0)::int as n, count(*)::int as dagen from agents.metingen where maat = 'bezoeken' and dag > current_date - 8`))[0];
  const per = await sql(`select agent, count(*) filter (where status = 'klaar')::int as klaar, count(*) filter (where status = 'mislukt')::int as mis, count(*) filter (where status = 'klaar' and coalesce((resultaat->>'nieuw')::numeric, 0) > 0)::int as raak from agents.taken where coalesce(afgerond, now()) > now() - interval '7 days' and uitvoerder = 'automaat' group by agent order by agent`);
  const letop = await sql(`select distinct on (agent, left(tekst, 60)) agent, tekst from agents.logboek where niveau <> 'info' and op > now() - interval '7 days' order by agent, left(tekst, 60), op desc limit 6`);
  const volgende = await sql(`select soort, invoer->>'titel' as titel from agents.taken where status = 'open' order by prioriteit desc limit 5`);
  const besluiten = await sql(`select vraag from agents.besluiten where antwoord is null or antwoord = 'later' order by id limit 5`);

  const jij = [
    ...(aanvragen ? [`${aanvragen} aanvraag/aanvragen kregen automatisch mail. Kijk of iemand iets terugvroeg.`] : []),
    ...(top.length ? [`Mag, hoeft niet: bel ${Math.min(top.length, 5)} organisaties met het belbriefje uit /beheer/ (±20 minuten). Dit is de snelste weg naar een klant.`] : []),
  ];
  const inhoud = { week, nieuw, aanvragen, fase, partner, omzet, bezoek, per, prognose: prog, besluiten };
  const tekst = `ToeslagBuddy weekrapport ${week}

WAT JIJ DEZE WEEK KUNT DOEN (hoogstens een halfuur)
${lijst(jij, '- Niets. Alles loopt.')}

1. Marktkansen
${lijst((seg || []).slice(0, 3).map((s) => `${s.naam} (${s.punten} punten, waarde per klant ${euro(s.waarde.bedrag)} per jaar, ${s.waarde.soort})`))}
2. Leads deze week
${lijst(nieuw.filter((n) => n.gevonden || n.goed).map((n) => `${n.segment}: ${n.gevonden} gevonden, ${n.goed} gekwalificeerd`))}
3. Beste doelgroepen: ${Object.entries(geleerd?.doelgroepen || {}).map(([k, g]) => `${k} ${Math.round(g.kans * 100)}% reactie (${g.soort}, ${g.n} contacten)`).join('; ') || 'nog geen contacten om van te leren'}
4. Zakelijke aanvragen: ${aanvragen}
5. Demo's en pilots: ${(fase.demo || 0)} demo, ${(fase.pilot || 0)} pilot, ${(fase.klant || 0)} klant
6. Verkoopkansen (bel deze eerst)
${lijst(top.map((t) => `${t.organisatie} (${t.segment}, score ${t.score}) ${t.contactroute || ''}`))}${opv?.stil && Object.keys(opv.stil).length ? `\n- Blijft liggen: ${Object.entries(opv.stil).map(([k, n]) => `${n}× ${k}`).join(', ')}` : ''}
7. Partnerkansen: ${partner} organisaties. Partnerlinks voor ${(dekking?.heeft || []).join(', ') || 'nog niets'}; nog zonder ${(dekking?.mist || []).slice(0, 5).join(', ') || 'niets'}
8. Conversie: ${(exp || []).map((e) => `${e.vraag} ${e.klaar ? `${Math.round(e.deel * 1000) / 10}%` : `nog ${e.nog} tellingen nodig`}`).join(' ') || 'nog niet gemeten'}${effecten.length ? `\n- Verbeteringen: ${['beter', 'geen-verschil', 'slechter'].map((k) => `${effecten.filter((e) => e.uitkomst === k).length} ${k.replace('-', ' ')}`).join(', ')}` : ''}${lus ? `\n- Verbeterlus: ${lus.perWeek} per week. ${lus.reden}` : ''}${kaart.length ? `\n- Functies: ${kaart.filter((f) => !['houden', 'te-vroeg'].includes(f.status)).map((f) => `${f.naam} ${f.status}`).join(', ') || `${kaart.length} beoordeeld, geen bijzonderheden`}` : ''}${bronnen.length ? `\n- Bezoekers komen van: ${bronnen.map((b) => `${b.kanaal} (${b.n})`).join(', ')}` : ''}
9. Omzet deze week: ${gelezen.length ? `${euro(omzet)} (gemeten, ${gelezen.join(' en ')})` : 'niet gemeten'}. ${prog?.soort === 'hypothese' ? `Verwachting ${euro(prog.laag)} tot ${euro(prog.hoog)} per maand.` : 'Te weinig gegevens voor een verwachting.'} Bezoeken: ${bezoek.dagen ? `${bezoek.n} in ${bezoek.dagen} dagen` : 'niet gemeten'}
10. Agents
${lijst(per.map((p) => `${AGENTS[p.agent]?.naam || p.agent}: ${p.klaar} klaar, ${p.raak} met resultaat${p.mis ? `, ${p.mis} mislukt` : ''}`))}
11. Kosten: € 0. Database ${pauze?.mb ?? '?'} van 500 MB${pauze?.verzamelen ? ', verzamelen gestopt' : ''}
12. Problemen en risico's
${lijst([...(ontbreekt || []).map((x) => `Ontbreekt: ${x}`), ...letop.map((l) => l.tekst.slice(0, 220))])}
13. Volgende week
${lijst(volgende.map((v) => v.titel || v.soort))}
14. Besluiten voor jou (antwoord in /beheer/)
${lijst(besluiten.map((b) => b.vraag))}`.slice(0, 4950);

  await sql(`insert into agents.rapporten (week, inhoud, tekst) values (${q(week)}, ${j(inhoud)}, ${q(tekst)}) on conflict (week) do update set inhoud = excluded.inhoud, tekst = excluded.tekst, gemaakt = now()`);
  // De bestaande berichtenroute stuurt het rapport door naar de eigenaar; geen extra dienst nodig
  if (mail) await sql(`with m as (insert into public.berichten (soort, onderwerp, email, naam, tekst) values ('weekrapport', ${q(`Weekrapport ${week}`)}, 'info@toeslagbuddy.nl', 'Orkestrator', ${q(tekst)}) returning id) update agents.rapporten set gemaild = true where week = ${q(week)} and exists (select 1 from m)`);
  return { week, tekst, onderdelen: 14 };
}
