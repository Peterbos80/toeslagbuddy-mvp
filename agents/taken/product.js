// Product & Improvement: beheert elke functie van de site en laat haar steeds beter worden.
//   meten (cijfers.inzichten) → kiezen → bouwen en testen (dagelijkse werksessie) → effect
//   meten → houden of terugdraaien → leren welke aanpak werkt → eigen werkwijze bijstellen
import { iso } from '../kern.js';
import { q } from '../opslag.js';
import { START_LUS, effect as vergelijk, kiesAanpak, geleerdeAanpakken, gewichtVanMaat, uitgewerkt, stelBij, scorekaart, hoortBij } from '../lus.js';

const pct = (x) => `${Math.round(x * 1000) / 10}%`;
// Teller en noemer per maat; zonder noemer: het aantal weergaven. om = lager is beter
const MATEN = {
  afmaken: { k: "g.naam like 'event-%'", n: "g.naam like 'start-%'" }, starten: { k: "g.naam like 'start-%'" }, partner: { k: "g.naam like 'partner-%'" }, gelezen: { k: "g.naam = 'gelezen'" },
  snelheid: { k: "g.naam = 'snelheid-goed'", n: "g.naam like 'snelheid-%'" }, fouten: { k: "g.naam = 'fout-script'", om: true },
};
const omgekeerd = { beter: 'slechter', slechter: 'beter' };
const taak = (sleutel, soort, prioriteit, invoer) => ({ sleutel, soort, agent: 'product', uitvoerder: 'claude', prioriteit, invoer });
const wachtend = async (opslag) => Number((await opslag.sql(`select count(*)::int as n from agents.taken where agent = 'product' and uitvoerder = 'claude' and status = 'open'`))[0].n);

/** Elke functie krijgt elke week een oordeel: groeit, houden, verbeteren, krimpt, sluimert of te vroeg. */
export async function functies({ opslag, lees, nu }) {
  const lijst = lees('data/agents/functies.json').functies;
  const rijen = await opslag.sql(`select soort, naam, pagina, coalesce(sum(aantal) filter (where dag >= current_date - 28), 0)::int as nu, coalesce(sum(aantal) filter (where dag < current_date - 28), 0)::int as vorig
    from agents.teller where soort in ('pagina', 'gebeurtenis') and dag between current_date - 56 and current_date - 1 group by soort, naam, pagina`);
  const { dagen } = (await opslag.sql(`select coalesce(current_date - min(dag), 0)::int as dagen from agents.teller`))[0];
  const paginas = rijen.filter((r) => r.soort === 'pagina'), gebeurtenissen = rijen.filter((r) => r.soort === 'gebeurtenis');
  const som = (l, k) => l.reduce((a, r) => a + r[k], 0);
  const cijfers = Object.fromEntries(lijst.map((f) => {
    const p = paginas.filter((r) => hoortBij(f, r.naam)), re = f.gebruik ? new RegExp(f.gebruik) : null;
    return [f.id, { bezoek: som(p, 'nu'), vorig: som(p, 'vorig'), gebruik: re ? som(gebeurtenissen.filter((r) => hoortBij(f, r.pagina) && re.test(r.naam)), 'nu') : 0 }];
  }));
  const kaart = scorekaart(lijst, cijfers, { dagen, bezoek: som(paginas, 'nu') });
  await opslag.onthoud('functies', { op: iso(nu), kaart });
  // Hoogstens één functie per maand grondig onder handen, de slechtste eerst
  const zwak = kaart.filter((f) => f.status === 'sluimert' || f.status === 'verbeteren').sort((a, b) => (a.status === 'verbeteren' ? 0 : 1) - (b.status === 'verbeteren' ? 0 : 1) || b.bezoek - a.bezoek)[0];
  const doe = zwak && { sluimert: 'Maak hem beter vindbaar, voeg hem samen met een andere functie of haal hem weg (met doorverwijzing).', verbeteren: `Bekijk hem als nieuwe bezoeker en maak de belofte waar: ${lijst.find((f) => f.id === zwak.id).belofte}` }[zwak.status];
  const vervolg = zwak ? [taak(`functie:${iso(nu).slice(0, 7)}`, 'product.functie', 6, { titel: `${zwak.naam}: ${zwak.status}`, reden: `${zwak.reden} ${doe}`, openbaar: doe, functie: zwak.id })] : [];
  const tel = (s) => kaart.filter((f) => f.status === s).length;
  return { samenvatting: `${kaart.length} functies beoordeeld: ${['groeit', 'houden', 'verbeteren', 'krimpt', 'sluimert', 'te-vroeg'].filter(tel).map((s) => `${tel(s)} ${s.replace('-', ' ')}`).join(', ')}.`, nieuw: vervolg.length, vervolg };
}

/** De beste kansen worden opdrachten, met de aanpak die tot nu toe het best werkte. */
export async function verbeteren({ opslag, lees, nu }) {
  const { aanpakken } = lees('data/agents/aanpakken.json');
  const effecten = await opslag.geheugen('effecten', []);
  const lus = { ...START_LUS, ...(await opslag.geheugen('lus', {})) };
  const kans = await opslag.geheugen('inzichten', {});
  const vers = kans.op && (nu - new Date(kans.op)) / 86400000 <= 8;
  // Een pagina die net veranderd is, met rust laten tot de uitslag er is
  const bezet = new Set((await opslag.sql(`select distinct invoer->>'pagina' as pagina from agents.taken where soort = 'product.verbeteren' and (status = 'open' or (status = 'klaar' and afgerond > now() - interval '45 days'
    and not exists (select 1 from jsonb_array_elements(coalesce((select waarde from agents.geheugen where sleutel = 'effecten'), '[]')) e where e->>'sleutel' = taken.sleutel)))`)).map((r) => r.pagina));
  const ruimte = Math.max(0, lus.perWeek - (await wachtend(opslag)));
  const vervolg = [];
  for (const k of vers ? kans.kansen || [] : []) {
    if (vervolg.length >= ruimte) break;
    if (bezet.has(k.pagina)) continue;
    const a = kiesAanpak(k.maat, k.pagina, aanpakken, effecten);
    if (!a) continue;
    vervolg.push(taak(`verbeter:${k.maat}:${a.id}:${k.pagina}`, 'product.verbeteren', Math.min(9, k.punten / 3), { titel: k.titel, reden: `${k.reden}. Aanpak '${a.id}': ${a.doe}`, openbaar: `aanpak '${a.id}': ${a.doe}`, pagina: k.pagina, maat: k.maat, aanpak: a.id }));
  }
  return { samenvatting: vers ? `${vervolg.length} verbeteringen gekozen uit ${(kans.kansen || []).length} kansen (tempo ${lus.perWeek} per week, ruimte voor ${ruimte}).` : 'Nog geen verse metingen om uit te kiezen.', nieuw: vervolg.length, vervolg };
}

/** Hielp het? Eerst na 14 dagen, bij te weinig bezoek na 28 en 42 dagen. Slechter = terugdraaien. */
export async function effect({ opslag, nu }) {
  const effecten = await opslag.geheugen('effecten', []);
  const vervolg = [];
  let nieuw = 0;
  for (const t of await opslag.sql(`select sleutel, invoer, resultaat, to_char(afgerond, 'YYYY-MM-DD') as dag, (current_date - afgerond::date)::int as oud from agents.taken
      where soort = 'product.verbeteren' and uitvoerder = 'claude' and status = 'klaar' and afgerond between now() - interval '70 days' and now() - interval '15 days' order by afgerond`)) {
    const { pagina, maat, aanpak, titel } = t.invoer;
    if (effecten.some((e) => e.sleutel === t.sleutel)) continue;
    const venster = [42, 28, 14].find((d) => t.oud > d);
    const meet = async (m, van, tot, rest) => {
      const { k, n } = MATEN[m], p = `g.pagina ${rest ? '<>' : '='} ${q(pagina)}`, naam = `g.naam ${rest ? '<>' : '='} ${q(pagina)}`;
      return (await opslag.sql(`select coalesce(sum(g.aantal) filter (where g.soort = 'gebeurtenis' and ${p} and ${k}), 0)::int as k,
        coalesce(sum(g.aantal) filter (where ${n ? `g.soort = 'gebeurtenis' and ${p} and ${n}` : `g.soort = 'pagina' and ${naam}`}), 0)::int as n
        from agents.teller g where g.dag between date '${t.dag}' + ${van} and date '${t.dag}' + ${tot}`))[0];
    };
    // Bij minder bezoek telt het aandeel van deze pagina in alle weergaven van de site
    const aandeel = async (van, tot) => (await opslag.sql(`select coalesce(sum(aantal) filter (where naam = ${q(pagina)}), 0)::int as k, coalesce(sum(aantal), 0)::int as n from agents.teller where soort = 'pagina' and dag between date '${t.dag}' + ${van} and date '${t.dag}' + ${tot}`))[0];
    const over = async (m, z) => {
      if (m === 'daling') return vergelijk(await aandeel(-venster, -1), await aandeel(1, venster), null, z);
      const u = vergelijk(await meet(m, -venster, -1), await meet(m, 1, venster), { voor: await meet(m, -venster, -1, true), na: await meet(m, 1, venster, true) }, z);
      return MATEN[m].om ? { ...u, uitkomst: omgekeerd[u.uitkomst] || u.uitkomst } : u;
    };
    const u = await over(maat);
    if (u.uitkomst === 'te-weinig' && venster < 42) continue;
    const bijwerking = [];
    for (const m of Object.keys(MATEN)) if (m !== maat && (await over(m, 2.33)).uitkomst === 'slechter') bijwerking.push(m);
    const slecht = u.uitkomst === 'slechter' || (bijwerking.length > 0 && u.uitkomst !== 'beter');
    effecten.push({ sleutel: t.sleutel, pagina, maat, aanpak, ...u, bijwerking, dagen: venster, op: iso(nu), commit: t.resultaat?.commit || null });
    nieuw++;
    if (slecht) vervolg.push(taak(`terug:${maat}:${aanpak}:${pagina}`, 'product.terugdraaien', 9, { titel: `Draai terug op ${pagina}: ${titel}`, reden: u.uitkomst === 'slechter' ? `ging van ${pct(u.voor)} naar ${pct(u.na)}` : `bijwerking: ${bijwerking.join(' en ')} werd slechter`, openbaar: 'de meting werd slechter na de verandering', pagina, commit: t.resultaat?.commit || null }));
  }
  await opslag.onthoud('effecten', effecten.slice(-120));
  return { samenvatting: nieuw ? `${nieuw} verbeteringen nagemeten: ${effecten.slice(-nieuw).filter((e) => e.uitkomst === 'beter').length} hielpen, ${vervolg.length} worden teruggedraaid.` : 'Geen verbetering die nu nagemeten kan worden.', nieuw, vervolg };
}

/** De lus kijkt naar zichzelf: welke aanpak werkt, is het tempo goed, zijn de ideeën op? */
export async function leren({ opslag, lees, nu }) {
  const { aanpakken } = lees('data/agents/aanpakken.json');
  const effecten = await opslag.geheugen('effecten', []);
  const vorige = await opslag.geheugen('lus', {});
  const doorloop = (await opslag.sql(`select count(*)::int as gevraagd, count(*) filter (where status = 'klaar')::int as gedaan,
    round((percentile_cont(0.5) within group (order by extract(epoch from afgerond - aangemaakt)) filter (where status = 'klaar'))::numeric / 86400, 1)::float as dagen
    from agents.taken where agent = 'product' and uitvoerder = 'claude' and aangemaakt > now() - interval '60 days'`))[0];
  const nieuw = stelBij(vorige, { effecten, open: await wachtend(opslag) });
  const gewichten = Object.fromEntries(Object.keys(aanpakken).map((m) => [m, gewichtVanMaat(m, effecten)]));
  const geschiedenis = [...(vorige.geschiedenis || []), { op: iso(nu), tempo: nieuw.perWeek, geslaagd: nieuw.geslaagd, uitslagen: nieuw.uitslagen }].slice(-26);
  await opslag.onthoud('lus', { ...nieuw, op: iso(nu), gewichten, aanpakken: geleerdeAanpakken(effecten), doorloop, geschiedenis });
  const op = uitgewerkt(aanpakken, effecten);
  const vervolg = op.slice(0, 1).map((m) => taak(`aanpak:${m}:${iso(nu).slice(0, 7)}`, 'product.aanpak', 7, { titel: `Bedenk nieuwe aanpakken voor '${m}'`, reden: `alle ${aanpakken[m].length} aanpakken zijn geprobeerd en geen hielp; zoek goede voorbeelden en zet er drie bij in data/agents/aanpakken.json` }));
  const anders = nieuw.perWeek !== (vorige.perWeek ?? START_LUS.perWeek) || nieuw.minBezoek !== (vorige.minBezoek ?? START_LUS.minBezoek);
  return { samenvatting: `Tempo ${nieuw.perWeek} per week. ${nieuw.reden}`, nieuw: Number(anders) + vervolg.length, vervolg };
}
