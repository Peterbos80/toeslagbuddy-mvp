-- CRM voor kantoren: versleutelde opslag per kantoor.
--
-- • De browser van het kantoor versleutelt elke regel voordat hij wordt verstuurd
--   (src/calc/kantoor.js). De sleutel staat hier alleen in versleutelde vorm. Wie de
--   database kan lezen, ziet dus geen naam, bedrag of notitie. Ook wij niet.
-- • Alles loopt via functies: lid van het kantoor, ingelogd met een tweede stap (aal2),
--   en een getekende verwerkersovereenkomst. Zonder overeenkomst komt er niets in.
-- • Bouwt op 20260930_suite.sql (organisaties, leden, uitnodigingen, auditlog).

alter table public.organisaties add column if not exists overeenkomst_op timestamptz;

create table if not exists public.crm_sleutels (
  organisatie_id uuid primary key references public.organisaties (id) on delete cascade,
  sloten jsonb not null check (jsonb_typeof(sloten) = 'object' and pg_column_size(sloten) <= 4000),
  aangemaakt timestamptz not null default now(),
  gewijzigd timestamptz not null default now()
);

-- data leeg = weggegooid. De lege regel blijft 90 dagen staan, zodat collega's hem ook kwijtraken.
create table if not exists public.crm_regels (
  organisatie_id uuid not null references public.organisaties (id) on delete cascade,
  soort text not null check (soort in ('contacts', 'companies', 'deals', 'tasks', 'contact_notes', 'deal_notes', 'tags', 'configuration')),
  id bigint not null check (id between 0 and 9007199254740991),
  versie integer not null check (versie >= 1),
  iv text check (iv ~ '^[A-Za-z0-9+/]{16}$'),
  data text check (char_length(data) <= 60000 and data ~ '^[A-Za-z0-9+/]+={0,2}$'),
  gewijzigd timestamptz not null default clock_timestamp(),
  primary key (organisatie_id, soort, id),
  check ((iv is null) = (data is null))
);
create index if not exists crm_regels_nieuw on public.crm_regels (organisatie_id, gewijzigd);

alter table public.crm_sleutels enable row level security;
alter table public.crm_regels enable row level security;
revoke all on public.crm_sleutels, public.crm_regels from public, anon, authenticated;

-- Wie mag erin? Geeft het kantoor terug, of een korte foutsleutel.
create or replace function private.crm_kantoor(p_eigenaar boolean default false) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
  v_lid public.leden;
begin
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2'
    or not exists (select 1 from auth.mfa_factors f where f.user_id = v_uid and f.status::text = 'verified') then
    raise exception 'tweede_stap_nodig' using errcode = '42501';
  end if;
  select * into v_lid from public.leden l where l.user_id = v_uid;
  if not found then
    raise exception 'geen_kantoor' using errcode = '42501';
  end if;
  if p_eigenaar and v_lid.rol <> 'eigenaar' then
    raise exception 'geen_eigenaar' using errcode = '42501';
  end if;
  if not exists (select 1 from public.organisaties o where o.id = v_lid.organisatie_id and o.overeenkomst_op is not null) then
    raise exception 'geen_overeenkomst' using errcode = '42501';
  end if;
  if not private.heeft_toegang(v_lid.organisatie_id) then
    raise exception 'geen_toegang' using errcode = '42501';
  end if;
  return v_lid.organisatie_id;
end $$;

-- Het kantoor openen: de versleutelde sleutel. Elke keer komt in het logboek.
create or replace function public.crm_openen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor();
begin
  perform private.log('crm_geopend', v_org, null);
  return jsonb_build_object('kantoor', v_org, 'sloten', (select s.sloten from public.crm_sleutels s where s.organisatie_id = v_org));
end $$;

-- Regels ophalen, in stukken. Zonder p_sinds alles; daarna alleen wat collega's wijzigden.
create or replace function public.crm_lezen(p_sinds timestamptz default null, p_soort text default '', p_na bigint default -1) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor();
  v_regels jsonb;
begin
  select coalesce(jsonb_agg(jsonb_build_object('soort', r.soort, 'id', r.id, 'versie', r.versie, 'iv', r.iv, 'data', r.data, 'gewijzigd', r.gewijzigd) order by r.soort, r.id), '[]'::jsonb)
  into v_regels
  from (
    select * from public.crm_regels x
    where x.organisatie_id = v_org and (p_sinds is null or x.gewijzigd >= p_sinds)
      and (x.soort, x.id) > (coalesce(p_soort, ''), coalesce(p_na, -1)) and (p_sinds is not null or x.data is not null)
    order by x.soort, x.id limit 500
  ) r;
  return jsonb_build_object('nu', clock_timestamp(), 'regels', v_regels, 'meer', jsonb_array_length(v_regels) = 500);
end $$;

-- De eerste keer: de eigenaar maakt de sleutel. Later: een nieuw wachtwoord voor dezelfde sleutel.
create or replace function public.crm_sloten_zetten(p_sloten jsonb, p_nieuw boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
  v_slot text;
begin
  foreach v_slot in array array['wachtwoord', 'herstel'] loop
    if coalesce(p_sloten -> v_slot ->> 'zout', '') !~ '^[A-Za-z0-9+/]{22}==$' or coalesce(p_sloten -> v_slot ->> 'iv', '') !~ '^[A-Za-z0-9+/]{16}$'
      or coalesce(p_sloten -> v_slot ->> 'data', '') !~ '^[A-Za-z0-9+/]{64}$' or coalesce(p_sloten -> v_slot ->> 'rondes', '') !~ '^[0-9]{6,7}$' then
      raise exception 'ongeldige_sleutel' using errcode = '22023';
    end if;
  end loop;
  if p_nieuw then
    insert into public.crm_sleutels (organisatie_id, sloten) values (v_org, p_sloten) on conflict do nothing;
    if not found then
      raise exception 'al_ingericht' using errcode = '23505';
    end if;
  else
    update public.crm_sleutels s set sloten = p_sloten, gewijzigd = now() where s.organisatie_id = v_org;
    if not found then
      raise exception 'niet_ingericht' using errcode = '22023';
    end if;
  end if;
  perform private.log(case when p_nieuw then 'crm_ingericht' else 'crm_wachtwoord_gewijzigd' end, v_org, null);
  return jsonb_build_object('ok', true);
end $$;

-- Regels schrijven of weggooien. Heeft een collega hem net gewijzigd, dan gaat er niets door.
create or replace function public.crm_schrijven(p_regels jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor();
  v_r jsonb;
  v_n integer := 0;
  v_weg integer := 0;
begin
  if jsonb_typeof(p_regels) is distinct from 'array' or jsonb_array_length(p_regels) not between 1 and 200 then
    raise exception 'te_veel_regels' using errcode = '22023';
  end if;
  if not exists (select 1 from public.crm_sleutels s where s.organisatie_id = v_org) then
    raise exception 'niet_ingericht' using errcode = '22023';
  end if;
  if not private.tel('crm:' || v_org::text, 5000) then
    raise exception 'limiet' using errcode = '54000';
  end if;
  for v_r in select * from jsonb_array_elements(p_regels) loop
    if (v_r ->> 'versie')::integer = 1 then
      insert into public.crm_regels (organisatie_id, soort, id, versie, iv, data)
      values (v_org, v_r ->> 'soort', (v_r ->> 'id')::bigint, 1, v_r ->> 'iv', v_r ->> 'data') on conflict do nothing;
    else
      update public.crm_regels x set versie = x.versie + 1, iv = v_r ->> 'iv', data = v_r ->> 'data', gewijzigd = clock_timestamp()
      where x.organisatie_id = v_org and x.soort = v_r ->> 'soort' and x.id = (v_r ->> 'id')::bigint
        and x.versie = (v_r ->> 'versie')::integer - 1 and x.data is not null;
    end if;
    if not found then
      raise exception 'net_gewijzigd' using errcode = '40001';
    end if;
    if v_r ->> 'data' is null then v_weg := v_weg + 1; else v_n := v_n + 1; end if;
  end loop;
  if (select count(*) from public.crm_regels x where x.organisatie_id = v_org and x.data is not null) > 20000 then
    raise exception 'vol' using errcode = '54000';
  end if;
  perform private.log('crm_gewijzigd', v_org, null, jsonb_build_object('bewaard', v_n, 'weggegooid', v_weg));
  return jsonb_build_object('nu', clock_timestamp());
end $$;

-- Het kantoor stopt: alles in één keer weg, ook de sleutel
create or replace function public.crm_wissen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
begin
  delete from public.crm_regels r where r.organisatie_id = v_org;
  delete from public.crm_sleutels s where s.organisatie_id = v_org;
  perform private.log('crm_gewist', v_org, null);
  return jsonb_build_object('ok', true);
end $$;

-- Het logboek van het eigen kantoor (alleen de eigenaar)
create or replace function public.crm_logboek() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('wanneer', a.wanneer, 'wie', a.email, 'actie', a.actie, 'details', a.details) order by a.wanneer desc)
    from (select l.wanneer, u.email, l.actie, l.details from public.audit_log l left join auth.users u on u.id = l.wie
      where l.organisatie_id = v_org order by l.wanneer desc limit 200) a), '[]'::jsonb);
end $$;

-- Beheer: vastleggen dat de verwerkersovereenkomst is getekend (of is beëindigd)
create or replace function public.beheer_overeenkomst(org uuid, getekend boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  update public.organisaties o set overeenkomst_op = case when getekend then coalesce(o.overeenkomst_op, now()) end where o.id = org;
  if not found then
    raise exception 'geen_organisatie' using errcode = '22023';
  end if;
  perform private.log(case when getekend then 'overeenkomst_getekend' else 'overeenkomst_beeindigd' end, org, org::text);
  return public.beheer_organisaties();
end $$;

-- Zelfde lijst als eerst, met de overeenkomst erbij
create or replace function public.beheer_organisaties() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'naam', o.naam, 'kvk', o.kvk, 'abonnement', o.abonnement, 'status', private.status(o),
      'proef_eind', o.proef_eind, 'aangemaakt', o.aangemaakt, 'overeenkomst_op', o.overeenkomst_op,
      'leden', (select count(*) from public.leden l where l.organisatie_id = o.id),
      'controles', (select count(*) from public.controles c where c.organisatie_id = o.id),
      'laatste_controle', (select max(c.aangemaakt) from public.controles c where c.organisatie_id = o.id),
      'eigenaar', (select u.email from public.leden l join auth.users u on u.id = l.user_id where l.organisatie_id = o.id and l.rol = 'eigenaar' limit 1)
    ) order by o.aangemaakt desc)
    from public.organisaties o), '[]'::jsonb);
end $$;

-- Weggegooide regels na 90 dagen echt weg
create or replace function private.crm_opruimen() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v integer;
begin
  delete from public.crm_regels r where r.data is null and r.gewijzigd < now() - interval '90 days';
  get diagnostics v = row_count;
  return v;
end $$;

revoke all on function private.crm_kantoor(boolean), private.crm_opruimen() from public, anon, authenticated;
revoke all on function public.crm_openen(), public.crm_lezen(timestamptz, text, bigint), public.crm_sloten_zetten(jsonb, boolean), public.crm_schrijven(jsonb),
  public.crm_wissen(), public.crm_logboek(), public.beheer_overeenkomst(uuid, boolean) from public, anon, authenticated;
grant execute on function public.crm_openen(), public.crm_lezen(timestamptz, text, bigint), public.crm_sloten_zetten(jsonb, boolean), public.crm_schrijven(jsonb),
  public.crm_wissen(), public.crm_logboek(), public.beheer_overeenkomst(uuid, boolean) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('crm-opruimen', '23 3 * * *', 'select private.crm_opruimen()');
  end if;
end $$;
