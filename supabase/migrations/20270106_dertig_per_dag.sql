-- 30 nieuwe berichten per werkdag (gevraagd door de eigenaar op 30 december 2026), rustig opgebouwd zodat
-- een nieuw postvak niet als spam geldt: 5, 10, 20 en dan 30 per 24 uur. Komt meer dan 1 op de 20 niet aan,
-- dan zakt het terug naar 5. Alles wat al gold blijft: alleen naar wie op de eigen website om nieuws vraagt,
-- één bericht per 90 dagen, nooit meer na 'stop', en de noodstop.
create or replace function agents.post_ruimte() returns integer
language sql stable set search_path = '' as $$
  with alles as (select count(*) filter (where status = 'verstuurd' and op <= now() - interval '24 hours')::int as goed from agents.post where richting = 'uit' and klasse = 'nieuws'),
  maand as (select count(*)::int as n, count(*) filter (where p.status = 'mislukt' or exists (select 1 from agents.contacten c where c.id = p.contact and c.status = 'onbestelbaar'))::int as mis
    from agents.post p where p.richting = 'uit' and p.klasse = 'nieuws' and p.op > now() - interval '30 days')
  select case when not agents.mag('mail') then 0 else greatest(0,
    (select case when m.mis >= 2 and m.mis * 20 > m.n then 5 when a.goed < 10 then 5 when a.goed < 40 then 10 when a.goed < 100 then 20 else 30 end from alles a, maand m)
    - (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and op > now() - interval '24 hours')) end
$$;
revoke all on function agents.post_ruimte() from public, anon, authenticated, service_role;

-- Het gebied waar een redactie over schrijft: gemeenten. Leeg = we weten het niet, dan sturen we niets.
alter table agents.contacten add column if not exists gebied text[] check (cardinality(gebied) between 1 and 60);

-- De controleur let op dezelfde grens (hij stopt de mail als er meer uitgaat)
do $$
declare f text := pg_get_functiondef('private.controles()'::regprocedure); n text;
begin
  n := replace(replace(f, 'meer dan 10 nieuwe berichten per dag', 'meer dan 30 nieuwe berichten per dag'), 'interval ''24 hours'') > 10,', 'interval ''24 hours'') > 30,');
  if n = f and f !~ 'meer dan 30 nieuwe' then raise exception 'controleur niet aangepast'; end if;
  execute n;
end $$;

-- Bij 150 berichten per week is drie keer 'komt niet aan' gewoon. Stoppen doen we nu bij minstens drie én meer dan 1 op de 10.
create or replace function agents.post_binnen(p_contact bigint, p_bericht_id text, p_klasse text) returns bigint
language plpgsql set search_path = '' as $$
declare
  v_id bigint;
begin
  insert into agents.post (contact, richting, sleutel, bericht_id, klasse, status)
  values (p_contact, 'in', 'in:' || md5(p_bericht_id), left(p_bericht_id, 500), p_klasse, case when p_klasse in ('onbestelbaar', 'automatisch', 'afmelden') then 'klaar' else 'open' end)
  on conflict do nothing returning post.id into v_id;
  if v_id is null then return null; end if;
  update agents.contacten c set status = case p_klasse when 'afmelden' then 'stop' when 'onbestelbaar' then 'onbestelbaar' else 'antwoord' end
  where c.id = p_contact and p_klasse <> 'automatisch' and c.status <> 'stop';
  if p_klasse = 'onbestelbaar' and (select count(*) filter (where klasse = 'onbestelbaar') >= 3 and count(*) filter (where klasse = 'onbestelbaar') * 10 > count(*) filter (where richting = 'uit' and klasse = 'nieuws') from agents.post where op > now() - interval '7 days') then
    perform agents.stop('mail', 'Te veel berichten kwamen niet aan in één week.');
  end if;
  return v_id;
end $$;
revoke all on function agents.post_binnen(bigint, text, text) from public, anon, authenticated;
