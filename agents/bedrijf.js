// De stand van het bedrijf in totalen: voor de audit en de CEO in de werksessie.
// Alleen aantallen, en de open bevindingen van de controleur (vaste zinnen met een aantal).
// Geen namen, webadressen, mailadressen of teksten van organisaties.
// Gaat alleen versleuteld door het openbare logboek (agents/bezoek.js).
const per = (tabel, veld, waar = 'true') => `(select coalesce(jsonb_object_agg(k, n), '{}') from (select ${veld} as k, count(*)::int as n from ${tabel} where ${waar} group by 1) x)`;

export const VRAAG_BEDRIJF = `select jsonb_build_object(
  'taken_week', (select coalesce(jsonb_object_agg(agent, r), '{}') from (select agent, jsonb_build_object('klaar', count(*) filter (where status = 'klaar'), 'mislukt', count(*) filter (where status = 'mislukt'), 'laatst', to_char(max(afgerond), 'MM-DD HH24:MI')) as r from agents.taken where afgerond > now() - interval '7 days' group by agent) x),
  'soorten_week', ${per('agents.taken', 'soort', `status = 'klaar' and afgerond > now() - interval '7 days'`)},
  'open', ${per('agents.taken', 'uitvoerder', `status = 'open'`)},
  'mislukt_week', (select coalesce(jsonb_agg(distinct soort), '[]') from agents.taken where status = 'mislukt' and afgerond > now() - interval '7 days'),
  'leads', ${per('agents.leads', 'status')}, 'toestemming', ${per('agents.leads', 'toestemming')}, 'segmenten', ${per('agents.leads', 'segment')},
  'mails', (select count(*)::int from agents.mails where status = 'verstuurd'), 'mails_vast', (select count(*)::int from agents.mails where status = 'bezig' and op < now() - interval '1 day'),
  'besluiten', ${per('agents.besluiten', `coalesce(antwoord, 'open')`)},
  'kansen', (select count(*)::int from agents.kansen), 'berichten', (select count(*)::int from public.berichten),
  'kopieen', (select jsonb_build_object('n', count(distinct dag), 'laatst', max(dag)) from agents.kopieen),
  'rapporten', (select coalesce(jsonb_agg(jsonb_build_array(week, gemaild) order by week desc), '[]') from agents.rapporten),
  'geheugen', (select coalesce(jsonb_object_agg(sleutel, to_char(bijgewerkt, 'MM-DD HH24:MI')), '{}') from agents.geheugen),
  'fouten_week', (select count(*)::int from agents.logboek where niveau = 'fout' and op > now() - interval '7 days'),
  'bevindingen', (select coalesce(jsonb_agg(jsonb_build_object('sleutel', sleutel, 'ernst', ernst, 'wat', wat, 'bewijs', bewijs, 'sinds', to_char(eerst, 'MM-DD HH24:MI')) order by eerst), '[]') from private.bevindingen where opgelost is null),
  'vorm', (select coalesce(jsonb_agg(distinct x), '[]') from (select l.kanaal || ' ' || l.segment || ' ' || v.veld || ': ' || regexp_replace(regexp_replace(substring(v.t from '.{0,14}(?:[^\\s@]+@[^\\s@]+\\.[a-z]|(?:\\+316|\\m06)[ -]?[0-9]{2}).{0,12}'), '[a-z]', 'a', 'gi'), '[0-9]', '9', 'g') as x from agents.leads l cross join lateral (values ('behoefte', l.behoefte), ('route', l.contactroute), ('actie', l.vervolgactie), ('kenmerken', l.kenmerken::text)) as v(veld, t) where l.kanaal <> 'site' and v.t ~ '[^\\s@]+@[^\\s@]+\\.[a-z]|(\\+316|\\m06)[ -]?[0-9]{2}' limit 20) y),
  'kantoren', ${per('public.organisaties', 'abonnement')}) as bedrijf`;
