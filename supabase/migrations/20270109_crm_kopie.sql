-- Reservekopie van het CRM: van elke regel die verandert, bewaren we hoe die aan het begin van de dag was.
-- Zo kan een kantoor zelf een eerdere dag terugzetten (per ongeluk gewist, verkeerde lijst ingelezen).
-- Ook deze kopie is versleuteld: alleen het kantoor kan hem lezen. Bewaartijd: 14 dagen.
-- Dit is geen kopie op een andere plek. Dat staat zo in de overeenkomst (bijlage 2).

create table if not exists private.crm_kopieen (
  organisatie_id uuid not null references public.organisaties (id) on delete cascade,
  soort text not null,
  id bigint not null,
  dag date not null,
  versie integer not null, -- 0: deze regel bestond nog niet
  iv text,
  data text,
  primary key (organisatie_id, soort, id, dag)
);
create index if not exists crm_kopieen_dag on private.crm_kopieen (dag);
alter table private.crm_kopieen enable row level security; -- geen regels: alleen via de functies hieronder
revoke all on private.crm_kopieen from public, anon, authenticated;

create or replace function private.vandaag() returns date
language sql stable set search_path = '' as $$ select (now() at time zone 'Europe/Amsterdam')::date $$;
revoke all on function private.vandaag() from public, anon, authenticated;

-- Na het bewaren, niet ervoor: een geweigerde regel mag geen kopie maken
create or replace function private.crm_kopie() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' then
    insert into private.crm_kopieen values (new.organisatie_id, new.soort, new.id, private.vandaag(), 0, null, null) on conflict do nothing;
  else
    insert into private.crm_kopieen values (old.organisatie_id, old.soort, old.id, private.vandaag(), old.versie, old.iv, old.data) on conflict do nothing;
  end if;
  return null;
end $$;
revoke all on function private.crm_kopie() from public, anon, authenticated;
drop trigger if exists crm_kopie on public.crm_regels;
create trigger crm_kopie after insert or update on public.crm_regels for each row execute function private.crm_kopie();

-- Welke dagen kan de eigenaar terugzetten?
create or replace function public.crm_kopie_dagen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
begin
  return coalesce((select jsonb_agg(d.dag order by d.dag desc) from (select distinct k.dag from private.crm_kopieen k where k.organisatie_id = v_org and k.dag > private.vandaag() - 14) d), '[]'::jsonb);
end $$;

-- Hoe was alles aan het begin van die dag? Alleen regels die daarna anders zijn geworden.
create or replace function public.crm_vroeger(p_dag date, p_soort text default '', p_na bigint default -1) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
  v jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('soort', q.soort, 'id', q.id, 'versie', q.versie, 'iv', q.iv, 'data', q.data, 'nu', q.nu, 'er', q.er) order by q.soort, q.id), '[]'::jsonb) into v
  from (
    select e.soort, e.id, e.versie, e.iv, e.data, r.versie as nu, r.data is not null as er
    from (
      select distinct on (k.soort, k.id) k.soort, k.id, k.versie, k.iv, k.data
      from private.crm_kopieen k
      where k.organisatie_id = v_org and k.dag >= p_dag and k.dag > private.vandaag() - 14 and (k.soort, k.id) > (coalesce(p_soort, ''), coalesce(p_na, -1))
      order by k.soort, k.id, k.dag
    ) e
    join public.crm_regels r on r.organisatie_id = v_org and r.soort = e.soort and r.id = e.id
    order by e.soort, e.id limit 500
  ) q;
  return jsonb_build_object('regels', v, 'meer', jsonb_array_length(v) = 500);
end $$;

-- Terugzetten: het kantoor versleutelt zelf opnieuw. Anders dan bij gewoon bewaren mag een weggegooide regel terugkomen.
create or replace function public.crm_terugzetten(p_regels jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
  v_r jsonb;
begin
  if jsonb_typeof(p_regels) is distinct from 'array' or jsonb_array_length(p_regels) not between 1 and 200 then
    raise exception 'te_veel_regels' using errcode = '22023';
  end if;
  if not private.tel('crm:' || v_org::text, 5000) then
    raise exception 'limiet' using errcode = '54000';
  end if;
  for v_r in select * from jsonb_array_elements(p_regels) loop
    update public.crm_regels x set versie = x.versie + 1, iv = v_r ->> 'iv', data = v_r ->> 'data', gewijzigd = clock_timestamp()
    where x.organisatie_id = v_org and x.soort = v_r ->> 'soort' and x.id = (v_r ->> 'id')::bigint and x.versie = (v_r ->> 'versie')::integer - 1;
    if not found then
      raise exception 'net_gewijzigd' using errcode = '40001';
    end if;
  end loop;
  perform private.log('crm_teruggezet', v_org, null, jsonb_build_object('regels', jsonb_array_length(p_regels)));
  return jsonb_build_object('ok', true);
end $$;

-- Alles wissen is echt alles: ook de eerdere versies
create or replace function public.crm_wissen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true, true);
begin
  delete from public.crm_formulieren f where f.organisatie_id = v_org;
  delete from public.crm_regels r where r.organisatie_id = v_org;
  delete from public.crm_sleutels s where s.organisatie_id = v_org;
  delete from private.crm_kopieen k where k.organisatie_id = v_org;
  perform private.log('crm_gewist', v_org, null);
  return jsonb_build_object('ok', true);
end $$;

create or replace function private.crm_kopieen_opruimen() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v integer;
begin
  delete from private.crm_kopieen k where k.dag <= private.vandaag() - 14
    or not exists (select 1 from public.crm_sleutels s where s.organisatie_id = k.organisatie_id);
  get diagnostics v = row_count;
  return v;
end $$;
revoke all on function private.crm_kopieen_opruimen() from public, anon, authenticated;

revoke all on function public.crm_kopie_dagen(), public.crm_vroeger(date, text, bigint), public.crm_terugzetten(jsonb), public.crm_wissen() from public, anon, authenticated;
grant execute on function public.crm_kopie_dagen(), public.crm_vroeger(date, text, bigint), public.crm_terugzetten(jsonb), public.crm_wissen() to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('crm-kopieen-opruimen', '43 3 * * *', 'select private.crm_kopieen_opruimen()');
  end if;
end $$;
