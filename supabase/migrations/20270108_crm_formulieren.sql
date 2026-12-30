-- De cliënt vult zelf in: een kantoor maakt een link, de cliënt beantwoordt de vragen, het antwoord staat in het dossier.
--
-- • De browser van de cliënt versleutelt de antwoorden met een sleutel uit de link (src/calc/invullen.js).
--   Alleen het kantoor heeft de andere helft, en die staat zelf versleuteld in het dossier. Wij zien onleesbare tekst.
-- • De link werkt één keer en 14 dagen. Zonder de code uit de link is er niets te zien, ook niet of het nummer bestaat.
-- • Bouwt op 20270105_crm_kantoor.sql.

create table if not exists public.crm_formulieren (
  id uuid primary key,
  organisatie_id uuid not null references public.organisaties (id) on delete cascade,
  code_afdruk text not null check (code_afdruk ~ '^[0-9a-f]{64}$'),
  inhoud jsonb check (inhoud is null or (jsonb_typeof(inhoud) = 'object' and char_length(inhoud::text) <= 12000)),
  gemaakt timestamptz not null default now(),
  ingevuld timestamptz,
  vervalt timestamptz not null default now() + interval '14 days',
  check ((inhoud is null) = (ingevuld is null))
);
create index if not exists crm_formulieren_kantoor on public.crm_formulieren (organisatie_id, gemaakt);
alter table public.crm_formulieren enable row level security;
revoke all on public.crm_formulieren from public, anon, authenticated;

create or replace function public.crm_formulier_maken(p_id uuid, p_afdruk text) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor();
  v_tot timestamptz;
begin
  if (select count(*) from public.crm_formulieren f where f.organisatie_id = v_org and f.vervalt > now()) >= 1000
    or (select count(*) from public.crm_formulieren f where f.organisatie_id = v_org and f.gemaakt > now() - interval '1 hour') >= 1000 then
    raise exception 'limiet' using errcode = '54000';
  end if;
  insert into public.crm_formulieren (id, organisatie_id, code_afdruk) values (p_id, v_org, p_afdruk) returning vervalt into v_tot;
  return v_tot;
end $$;

-- Wat is er binnen? Lezen mag ook als de gratis maand voorbij is.
create or replace function public.crm_formulieren_binnen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(false, true);
begin
  return coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'inhoud', f.inhoud, 'ingevuld', f.ingevuld) order by f.ingevuld)
    from (select * from public.crm_formulieren x where x.organisatie_id = v_org and x.inhoud is not null and x.vervalt > now() order by x.ingevuld limit 200) f), '[]'::jsonb);
end $$;

create or replace function public.crm_formulier_weg(p_id uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(false, true);
begin
  delete from public.crm_formulieren f where f.id = p_id and f.organisatie_id = v_org;
  return found;
end $$;

-- De cliënt, zonder account: het geheim zit in de link
create or replace function private.formulier_open(p_id uuid, p_code text) returns public.crm_formulieren
language sql stable security definer set search_path = '' as $$
  select f from public.crm_formulieren f
  where f.id = p_id and f.inhoud is null and f.vervalt > now() and char_length(coalesce(p_code, '')) between 20 and 60
    and f.code_afdruk = encode(sha256(convert_to(p_code, 'UTF8')), 'hex') and private.heeft_toegang(f.organisatie_id)
$$;
create or replace function public.formulier_openen(p_id uuid, p_code text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  f public.crm_formulieren := private.formulier_open(p_id, p_code);
begin
  if f.id is null then
    raise exception 'link_ongeldig' using errcode = '22023';
  end if;
  return jsonb_build_object('kantoor', (select o.naam from public.organisaties o where o.id = f.organisatie_id), 'vervalt', f.vervalt);
end $$;
create or replace function public.formulier_insturen(p_id uuid, p_code text, p_inhoud jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  f public.crm_formulieren := private.formulier_open(p_id, p_code);
begin
  if f.id is null then
    raise exception 'link_ongeldig' using errcode = '22023';
  end if;
  if coalesce(p_inhoud ->> 'v', '') <> '1' or coalesce(p_inhoud ->> 'pub', '') !~ '^[A-Za-z0-9_-]{87}$' or coalesce(p_inhoud ->> 'iv', '') !~ '^[A-Za-z0-9_-]{16}$'
    or coalesce(p_inhoud ->> 'data', '') !~ '^[A-Za-z0-9_-]+$' or char_length(p_inhoud ->> 'data') not between 20 and 10000 or (select count(*) from jsonb_object_keys(p_inhoud)) <> 4 then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  update public.crm_formulieren x set inhoud = p_inhoud, ingevuld = now(), vervalt = now() + interval '30 days' where x.id = f.id and x.inhoud is null;
  return found;
end $$;

-- 'Alles wissen' gooit ook openstaande links weg
create or replace function public.crm_wissen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true, true);
begin
  delete from public.crm_formulieren f where f.organisatie_id = v_org;
  delete from public.crm_regels r where r.organisatie_id = v_org;
  delete from public.crm_sleutels s where s.organisatie_id = v_org;
  perform private.log('crm_gewist', v_org, null);
  return jsonb_build_object('ok', true);
end $$;

create or replace function private.formulieren_opruimen() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v integer;
begin
  delete from public.crm_formulieren f where f.vervalt < now()
    or (not private.heeft_toegang(f.organisatie_id) and exists (select 1 from public.organisaties o where o.id = f.organisatie_id and greatest(o.proef_eind, coalesce(o.opgezegd_op, o.proef_eind)) < now() - interval '30 days'));
  get diagnostics v = row_count;
  return v;
end $$;

revoke all on function private.formulier_open(uuid, text), private.formulieren_opruimen() from public, anon, authenticated;
revoke all on function public.crm_formulier_maken(uuid, text), public.crm_formulieren_binnen(), public.crm_formulier_weg(uuid), public.formulier_openen(uuid, text), public.formulier_insturen(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.crm_formulier_maken(uuid, text), public.crm_formulieren_binnen(), public.crm_formulier_weg(uuid) to authenticated;
grant execute on function public.formulier_openen(uuid, text), public.formulier_insturen(uuid, text, jsonb) to anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('crm-formulieren-opruimen', '33 3 * * *', 'select private.formulieren_opruimen()');
  end if;
end $$;
