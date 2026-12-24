-- De zelfverbeterende lus in /beheer/: oordeel per functie, tempo en geleerde aanpakken,
-- de laatste uitslagen en wat er nu op de lijst staat. Alleen beheer_agents() verandert.
-- Rechten blijven zoals in 20261225_agents.sql (create or replace behoudt ze).

create or replace function public.beheer_agents() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_dag date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  perform private.vereis_beheerder();
  return jsonb_build_object(
    'rapport', (select jsonb_build_object('week', r.week, 'tekst', r.tekst, 'gemaakt', r.gemaakt) from agents.rapporten r order by r.week desc limit 1),
    'bezoek', (select jsonb_build_object(
      'sinds', min(t.dag),
      'vandaag', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag = v_dag), 0),
      'gisteren', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag = v_dag - 1), 0),
      'week', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag > v_dag - 7), 0),
      'maand', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag > v_dag - 30), 0),
      'partnerkliks', coalesce(sum(t.aantal) filter (where t.soort = 'gebeurtenis' and t.naam like 'partner-%' and t.dag > v_dag - 30), 0),
      'paginas', coalesce((select jsonb_agg(to_jsonb(p)) from (select naam, sum(aantal) as n from agents.teller where soort = 'pagina' and dag > v_dag - 30 group by naam order by n desc, naam limit 10) p), '[]'),
      'bronnen', coalesce((select jsonb_agg(to_jsonb(p)) from (select naam, sum(aantal) as n from agents.teller where soort = 'bron' and dag > v_dag - 30 group by naam order by n desc, naam limit 10) p), '[]')) from agents.teller t),
    'besluiten', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'vraag', b.vraag, 'toelichting', b.toelichting, 'gevraagd', b.gevraagd) order by b.id) from agents.besluiten b where b.antwoord is null or b.antwoord = 'later'), '[]'),
    'leads', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select l.id, l.organisatie, l.website, l.segment, l.contactroute, l.behoefte, l.score, l.waarde_per_jaar, l.status, l.toestemming, l.vervolgactie, (select count(*) from agents.mails m where m.lead = l.id and m.status = 'verstuurd') as mails, l.voorstel, l.bron, l.gewijzigd
      from agents.leads l where l.status <> 'afgevallen'
      order by array_position(array['interesse', 'demo', 'pilot', 'benaderd', 'klant', 'gekwalificeerd', 'nieuw'], l.status), l.score desc, l.id limit 60) x), '[]'),
    'aantallen', coalesce((select jsonb_object_agg(s.status, s.n) from (select status, count(*) n from agents.leads group by status) s), '{}'),
    'verbeteren', jsonb_build_object(
      'functies', (select g.waarde from agents.geheugen g where g.sleutel = 'functies'),
      'lus', (select g.waarde from agents.geheugen g where g.sleutel = 'lus'),
      'effecten', coalesce((select jsonb_agg(e.x order by e.n desc) from (select x, n from agents.geheugen g, jsonb_array_elements(g.waarde) with ordinality t (x, n) where g.sleutel = 'effecten' order by n desc limit 12) e), '[]'),
      'bezig', coalesce((select jsonb_agg(jsonb_build_object('titel', t.invoer->>'titel', 'reden', t.invoer->>'reden') order by t.prioriteit desc, t.id) from agents.taken t where t.agent = 'product' and t.uitvoerder = 'claude' and t.status = 'open'), '[]')),
    'agents', coalesce((select jsonb_agg(to_jsonb(a) order by a.agent) from (
      select t.agent, count(*) filter (where t.status = 'klaar' and t.afgerond > now() - interval '7 days') as klaar,
        count(*) filter (where t.status = 'mislukt' and t.afgerond > now() - interval '7 days') as mislukt,
        count(*) filter (where t.status = 'open') as open, max(t.afgerond) as laatst
      from agents.taken t group by t.agent) a), '[]'));
end $$;
