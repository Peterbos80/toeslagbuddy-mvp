// Wat doen bezoekers? Aantallen per stap van de laatste 28 dagen, voor de werksessie die de site
// verbetert. Alleen vaste namen uit de eigen teller: geen personen, geen antwoorden, geen teksten.
// Gaat alleen versleuteld door het openbare logboek (agents/bezoek.js).
const SINDS = `current_date - 27`;
const lijst = (velden, waar, groep, max) => `(select coalesce(jsonb_agg(jsonb_build_array(${velden}) order by n desc), '[]') from (select ${groep}, sum(aantal)::int as n from agents.teller where dag >= ${SINDS} and ${waar} group by ${groep} order by n desc limit ${max}) x)`;

export const VRAAG_GEDRAG = `select jsonb_build_object(
  'dagen', (select jsonb_agg(jsonb_build_array(to_char(dag, 'MM-DD'), b, v) order by dag) from (select dag, sum(aantal) filter (where soort = 'bron')::int as b, sum(aantal) filter (where soort = 'pagina')::int as v from agents.teller where dag >= ${SINDS} group by dag) d),
  'paginas', ${lijst('naam, n', `soort = 'pagina'`, 'naam', 70)},
  'daden', ${lijst('naam, n', `soort = 'gebeurtenis' and naam !~ '^(beeld-gezien|snelheid-)'`, 'naam', 130)},
  'per_pagina', ${lijst('pagina, naam, n', `soort = 'gebeurtenis' and naam ~ '^(start-|gelezen$|event-|radar-klaar|partner-|naar-|funnel-|fout-in|niet-gevonden)'`, 'pagina, naam', 110)},
  'snelheid', ${lijst('naam, n', `soort = 'gebeurtenis' and naam like 'snelheid-%'`, 'naam', 3)},
  'kanalen', ${lijst('naam, pagina, n', `soort = 'kanaal'`, 'naam, pagina', 40)},
  'bronnen', ${lijst('naam, n', `soort = 'bron'`, 'naam', 20)}, 'apparaten', ${lijst('naam, n', `soort = 'apparaat'`, 'naam', 4)},
  'lus', (select coalesce(jsonb_object_agg(sleutel, case when sleutel = 'inzichten' then waarde - 'doelen' else waarde end), '{}') from agents.geheugen where sleutel in ('inzichten', 'effecten'))) as gedrag`;
