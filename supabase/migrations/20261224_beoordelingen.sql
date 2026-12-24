-- Beoordelingen van bezoekers (sterren, met eventueel een korte tekst).
-- Alleen de Edge Function 'beoordeling' (service_role) mag er een plaatsen; die
-- controleert de invoer. Geen account, geen e-mailadres, geen IP-adres in de
-- tabel: private.tel bewaart alleen een hash per uur tegen misbruik.
-- De score telt altijd mee, hoog of laag. Een tekst staat op 'zichtbaar',
-- 'wacht' (het filter twijfelt, de beheerder leest hem eerst) of 'verborgen'.
create table if not exists public.beoordelingen (
  id uuid primary key default gen_random_uuid(),
  onderdeel text not null check (onderdeel ~ '^[a-zA-Z-]{2,40}$'),
  sterren smallint not null check (sterren between 1 and 5),
  tekst text check (char_length(tekst) between 1 and 300),
  voornaam text check (char_length(voornaam) between 1 and 30),
  status text not null default 'zichtbaar' check (status in ('zichtbaar', 'wacht', 'verborgen')),
  aangemaakt timestamptz not null default now()
);
create index if not exists beoordelingen_aangemaakt on public.beoordelingen (aangemaakt desc);
alter table public.beoordelingen enable row level security;
revoke all on public.beoordelingen from public, anon, authenticated, service_role;

-- Plaatsen: true = opgeslagen, false = limiet bereikt. Het onderdeel 'rooktest'
-- controleert na een installatie de hele keten zonder iets op te slaan.
create or replace function public.beoordeling_plaatsen(p_onderdeel text, p_sterren integer, p_tekst text, p_voornaam text, p_status text, p_ip text default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := btrim(coalesce(p_ip, ''));
begin
  if p_onderdeel = 'rooktest' then
    return true;
  end if;
  if v_ip <> '' and not private.tel('beoordeling:ip:' || v_ip, 5) then
    return false;
  end if;
  if not private.tel('beoordeling:globaal', 100) then
    return false;
  end if;
  insert into public.beoordelingen (onderdeel, sterren, tekst, voornaam, status)
  values (p_onderdeel, p_sterren, nullif(btrim(coalesce(p_tekst, '')), ''), nullif(btrim(coalesce(p_voornaam, '')), ''), p_status);
  return true;
end $$;

-- Openbaar: aantallen, verdeling per ster en de zichtbare teksten
create or replace function public.beoordelingen_openbaar() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'onderdelen', coalesce((
      select jsonb_object_agg(o.onderdeel, o.verdeling)
      from (
        select b.onderdeel, jsonb_build_array(
          count(*) filter (where b.sterren = 1), count(*) filter (where b.sterren = 2), count(*) filter (where b.sterren = 3),
          count(*) filter (where b.sterren = 4), count(*) filter (where b.sterren = 5)) as verdeling
        from public.beoordelingen b group by b.onderdeel) o), '{}'::jsonb),
    'teksten', coalesce((
      select jsonb_agg(jsonb_build_object('onderdeel', t.onderdeel, 'sterren', t.sterren, 'tekst', t.tekst, 'voornaam', t.voornaam, 'datum', to_char(t.aangemaakt at time zone 'Europe/Amsterdam', 'YYYY-MM-DD')) order by t.aangemaakt desc)
      from (select * from public.beoordelingen b where b.status = 'zichtbaar' and b.tekst is not null order by b.aangemaakt desc limit 60) t), '[]'::jsonb))
$$;

create or replace function public.beheer_beoordelingen() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return coalesce((
    select jsonb_agg(to_jsonb(b) order by (b.status = 'wacht') desc, b.aangemaakt desc)
    from (select * from public.beoordelingen order by (status = 'wacht') desc, aangemaakt desc limit 200) b), '[]'::jsonb);
end $$;

-- 'zichtbaar' of 'verborgen' gaat alleen over de tekst; de score blijft tellen.
-- 'verwijderen' is voor nep en misbruik: dan verdwijnt ook de score. Alles komt
-- in het auditlogboek, met het aantal sterren maar zonder de tekst.
create or replace function public.beheer_beoordeling_zetten(beoordeling uuid, actie text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v public.beoordelingen;
begin
  perform private.vereis_beheerder();
  if actie is null or actie not in ('zichtbaar', 'verborgen', 'verwijderen') then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  select * into v from public.beoordelingen b where b.id = beoordeling for update;
  if not found then
    raise exception 'niet_gevonden' using errcode = '22023';
  end if;
  if actie = 'verwijderen' then
    delete from public.beoordelingen b where b.id = beoordeling;
  else
    update public.beoordelingen b set status = actie where b.id = beoordeling;
  end if;
  perform private.log('beoordeling_' || actie, null, beoordeling::text, jsonb_build_object('sterren', v.sterren, 'van', v.status));
  return public.beheer_beoordelingen();
end $$;

-- Teksten die na 90 dagen niet zichtbaar zijn, worden gewist; de score blijft
create or replace function private.beoordelingen_opruimen() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v integer;
begin
  update public.beoordelingen b set tekst = null, voornaam = null, status = 'verborgen'
  where b.status <> 'zichtbaar' and b.tekst is not null and b.aangemaakt < now() - interval '90 days';
  get diagnostics v = row_count;
  return v;
end $$;

revoke all on function
  public.beoordeling_plaatsen(text, integer, text, text, text, text),
  public.beoordelingen_openbaar(),
  public.beheer_beoordelingen(),
  public.beheer_beoordeling_zetten(uuid, text),
  private.beoordelingen_opruimen()
  from public, anon, authenticated;
grant execute on function public.beoordeling_plaatsen(text, integer, text, text, text, text) to service_role;
grant execute on function public.beoordelingen_openbaar() to anon, authenticated;
grant execute on function public.beheer_beoordelingen(), public.beheer_beoordeling_zetten(uuid, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('toeslagbuddy-beoordelingen-opruimen', '27 3 * * *', 'select private.beoordelingen_opruimen()');
  end if;
end $$;
