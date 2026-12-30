// De taakadministratie in Supabase (schema agents). `sql` is een functie die één query
// uitvoert en rijen teruggeeft: in GitHub Actions de beheer-API, in de tests PGlite.
// Alle gegevens gaan als één geciteerde JSON-tekst mee, nooit los in een query geplakt.
const NUL = String.fromCharCode(0);
export const q = (s) => `'${String(s).split(NUL).join('').replace(/'/g, "''")}'`;
export const j = (v) => `${q(JSON.stringify(v).replaceAll('\\u0000', ''))}::jsonb`;
const getal = (v) => (v === null || v === undefined ? v : Number(v));

export function maakOpslag(sql) {
  const een = async (query) => (await sql(query))[0];
  let door = 'orkestrator';
  return {
    sql,
    // Wie schrijft er? Staat als herkomst bij elke versie van het geheugen
    namens: (wie) => { door = wie; },
    // Slot: twee runs tegelijk doen nooit hetzelfde werk. Na een storing vervalt het vanzelf.
    async slot(wie, minuten = 40) {
      const r = await sql(`insert into agents.geheugen (sleutel, waarde) values ('slot', jsonb_build_object('wie', ${q(wie)}, 'tot', now() + interval '${Number(minuten)} minutes'))
        on conflict (sleutel) do update set waarde = excluded.waarde, bijgewerkt = now()
        where coalesce((agents.geheugen.waarde ->> 'tot')::timestamptz, agents.geheugen.bijgewerkt + interval '40 minutes') < now() returning sleutel`);
      return r.length > 0;
    },
    vrij: () => sql(`delete from agents.geheugen where sleutel = 'slot'`),
    async geheugen(sleutel, anders = null) {
      return (await een(`select waarde from agents.geheugen where sleutel = ${q(sleutel)}`))?.waarde ?? anders;
    },
    onthoud: (sleutel, waarde) => sql(`select agents.onthoud(${q(sleutel)}, ${j(waarde)}, ${q(door)})`),
    hartslag: (plek) => sql(`select agents.hartslag(${q(plek)})`),
    async kansen(lijst) {
      return lijst.length ? Number((await een(`select agents.kansen_opslaan(${j(lijst)}) as n`)).n) : 0;
    },
    async taken(lijst) {
      return lijst.length ? Number((await een(`select agents.taken_toevoegen(${j(lijst)}) as n`)).n) : 0;
    },
    async pak(overslaan = []) {
      return een(`select * from agents.taak_pakken(array(select jsonb_array_elements_text(${j(overslaan)})))`);
    },
    klaar: (id, uitkomst) => sql(`update agents.taken set status = 'klaar', afgerond = now(), fout = null, resultaat = ${j(uitkomst)}, bronnen = ${j(uitkomst.bronnen || [])} where id = ${Number(id)}`),
    mislukt: (id, fout, uren) => sql(`update agents.taken set fout = ${q(String(fout).slice(0, 500))}, ${uren === null ? `status = 'mislukt', afgerond = now()` : `status = 'open', niet_voor = now() + interval '${Number(uren)} hours'`} where id = ${Number(id)}`),
    // Taken die door een afgebroken run zijn blijven hangen; wie drie runs laat stoppen, krijgt geen vierde kans
    async vrijgeven(uren = 1) {
      return (await sql(`update agents.taken set status = case when pogingen >= 3 then 'mislukt' else 'open' end, afgerond = case when pogingen >= 3 then now() end, fout = 'de run stopte halverwege'
        where status = 'bezig' and gestart <= now() - interval '${Number(uren)} hours' returning id`)).length;
    },
    // Twee opdrachten voor dezelfde pagina kunnen elkaar tegenspreken: de belangrijkste eerst, de rest een week later
    async ontwar() {
      return sql(`with p as (select id, row_number() over (partition by invoer ->> 'pagina' order by prioriteit desc, id) as r from agents.taken where status = 'open' and uitvoerder = 'claude' and niet_voor <= now() and invoer ->> 'pagina' is not null)
        update agents.taken t set niet_voor = now() + interval '7 days' from p where p.id = t.id and p.r > 1 returning t.sleutel`);
    },
    async takenOver(uitvoerder) {
      return sql(`select id, sleutel, soort, agent, van, invoer, prioriteit, deadline, aangemaakt from agents.taken where status = 'open' and uitvoerder = ${q(uitvoerder)} and niet_voor <= now() order by prioriteit desc, id limit 40`);
    },
    // Afgerond werk uit data/agents/klaar.json: een sleutel, of { sleutel, commit, wat }. De commit is nodig om te kunnen terugdraaien
    async afvinken(lijst) {
      const klaar = lijst.map((x) => (typeof x === 'string' ? { sleutel: x } : x)).filter((x) => x?.sleutel)
        .map((x) => ({ sleutel: x.sleutel, commit: /^[0-9a-f]{7,40}$/.test(x.commit || '') ? x.commit : null, wat: String(x.wat || 'Gedaan door Claude').slice(0, 200) }));
      return klaar.length ? (await sql(`update agents.taken t set status = 'klaar', afgerond = now(), resultaat = jsonb_strip_nulls(jsonb_build_object('samenvatting', x.wat, 'nieuw', 1, 'commit', x.commit))
        from jsonb_to_recordset(${j(klaar)}) as x(sleutel text, commit text, wat text) where t.status = 'open' and t.uitvoerder = 'claude' and t.sleutel = x.sleutel returning t.id`)).length : 0;
    },
    async leads(lijst) {
      if (!lijst.length) return { nieuw: 0, bijgewerkt: 0 };
      let nieuw = 0, bijgewerkt = 0;
      for (let i = 0; i < lijst.length; i += 150) {
        const { r } = await een(`select agents.leads_opslaan(${j(lijst.slice(i, i + 150))}) as r`);
        nieuw += r.nieuw; bijgewerkt += r.bijgewerkt;
      }
      return { nieuw, bijgewerkt };
    },
    async meet(lijst) {
      return lijst.length ? Number((await een(`select agents.meet(${j(lijst)}) as n`)).n) : 0;
    },
    async besluiten(lijst) {
      return lijst.length ? (await sql(`insert into agents.besluiten (sleutel, vraag, toelichting, soort, invoer)
        select x.sleutel, x.vraag, x.toelichting, x.soort, coalesce(x.invoer, '{}') from jsonb_to_recordset(${j(lijst)}) as x(sleutel text, vraag text, toelichting text, soort text, invoer jsonb)
        on conflict (sleutel) do nothing returning id`)).length : 0;
    },
    /** Een besluit van de orkestrator vastleggen; het staat daarna vast (agents.besluitlog). */
    async besluit(b) {
      return (await sql(`insert into agents.besluitlog (sleutel, besluit, reden, bewijs, verwacht, risico, agent, deadline, klaar_als, meet)
        select x.sleutel, x.besluit, x.reden, x.bewijs, x.verwacht, x.risico, x.agent, x.deadline, x.klaar_als, coalesce(x.meet, '{}') from jsonb_to_record(${j(b)}) as x(sleutel text, besluit text, reden text, bewijs text, verwacht text, risico text, agent text, deadline date, klaar_als text, meet jsonb)
        on conflict (sleutel) do nothing returning id`)).length;
    },
    /** De uitkomst van een besluit, één keer. */
    beoordeel: (id, { uitkomst, gelukt, vervolg = null }) => sql(`update agents.besluitlog set uitkomst = ${q(String(uitkomst).slice(0, 400))}, gelukt = ${gelukt === null ? 'null' : gelukt ? 'true' : 'false'}, vervolg = ${vervolg ? q(String(vervolg).slice(0, 300)) : 'null'} where id = ${Number(id)} and beoordeeld is null`),
    log: (agent, tekst, { taak = null, niveau = 'info', ms = null } = {}) =>
      sql(`insert into agents.logboek (agent, taak, niveau, tekst, ms) values (${q(agent)}, ${taak === null ? 'null' : Number(taak)}, ${q(niveau)}, ${q(String(tekst).slice(0, 1000))}, ${ms === null ? 'null' : Math.round(ms)})`),
    getal,
  };
}
