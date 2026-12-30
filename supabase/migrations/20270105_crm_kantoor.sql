-- CRM voor kantoren, deel 2: de afspraken van de prijs in de database.
-- • Overeenkomst getekend = één maand gratis. Daarna stopt het vanzelf (docs/pro-verdienmodel.md).
-- • Na afloop kan een kantoor nog 30 dagen lezen en downloaden, maar niets meer wijzigen.
-- • Een nieuw kantoor komt als bericht bij de eigenaar: die stuurt de overeenkomst.

alter table public.organisaties add column if not exists wil_door timestamptz, add column if not exists wil_plan text check (wil_plan in ('klein', 'kantoor'));

drop function if exists private.crm_kantoor(boolean);
create or replace function private.crm_kantoor(p_eigenaar boolean default false, p_lezen boolean default false) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
  v_lid public.leden;
  v_org public.organisaties;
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
  select * into v_org from public.organisaties o where o.id = v_lid.organisatie_id;
  if v_org.overeenkomst_op is null then
    raise exception 'geen_overeenkomst' using errcode = '42501';
  end if;
  if not private.heeft_toegang(v_org.id)
    and not (p_lezen and greatest(v_org.proef_eind, coalesce(v_org.opgezegd_op, v_org.proef_eind)) > now() - interval '30 days') then
    raise exception 'geen_toegang' using errcode = '42501';
  end if;
  return v_org.id;
end $$;
revoke all on function private.crm_kantoor(boolean, boolean) from public, anon, authenticated;

create or replace function public.crm_openen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(false, true);
begin
  perform private.log('crm_geopend', v_org, null);
  return (select jsonb_build_object('kantoor', o.id, 'naam', o.naam, 'status', private.status(o), 'eind', case when o.abonnement in ('proef', 'pilot') then o.proef_eind end,
      'alleen_lezen', not private.heeft_toegang(o.id), 'wil_door', o.wil_door, 'sloten', (select s.sloten from public.crm_sleutels s where s.organisatie_id = o.id))
    from public.organisaties o where o.id = v_org);
end $$;

create or replace function public.crm_lezen(p_sinds timestamptz default null, p_soort text default '', p_na bigint default -1) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(false, true);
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

-- Wissen mag ook als het abonnement is afgelopen
create or replace function public.crm_wissen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true, true);
begin
  delete from public.crm_regels r where r.organisatie_id = v_org;
  delete from public.crm_sleutels s where s.organisatie_id = v_org;
  perform private.log('crm_gewist', v_org, null);
  return jsonb_build_object('ok', true);
end $$;

-- Getekend: vanaf nu één maand gratis. Nog een keer vastleggen verlengt niets.
create or replace function public.beheer_overeenkomst(org uuid, getekend boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  update public.organisaties o set
    abonnement = case when getekend and o.overeenkomst_op is null and o.abonnement = 'proef' then 'pilot' else o.abonnement end,
    proef_eind = case when getekend and o.overeenkomst_op is null and o.abonnement = 'proef' then now() + interval '1 month' else o.proef_eind end,
    overeenkomst_op = case when getekend then coalesce(o.overeenkomst_op, now()) end
  where o.id = org;
  if not found then
    raise exception 'geen_organisatie' using errcode = '22023';
  end if;
  perform private.log(case when getekend then 'overeenkomst_getekend' else 'overeenkomst_beeindigd' end, org, org::text);
  return public.beheer_organisaties();
end $$;

-- Een nieuw kantoor meldt zich: bericht aan de eigenaar, langs dezelfde weg als het contactformulier
create or replace function private.bij_nieuw_kantoor() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_email text;
begin
  if new.rol <> 'eigenaar' or exists (select 1 from public.leden l where l.organisatie_id = new.organisatie_id and l.user_id <> new.user_id) then
    return new;
  end if;
  select u.email into v_email from auth.users u where u.id = new.user_id;
  insert into public.berichten (soort, onderwerp, email, tekst)
  select 'crm-kantoor', 'Nieuw kantoor wacht op een overeenkomst', coalesce(v_email, 'onbekend'),
    'Kantoor: ' || o.naam || E'\nStuur de verwerkersovereenkomst naar het adres hierboven. Is hij getekend terug? Zet dan in het beheer bij dit kantoor: Overeenkomst getekend. Dan gaat het CRM open en begint de gratis maand.'
  from public.organisaties o where o.id = new.organisatie_id;
  return new;
end $$;
revoke all on function private.bij_nieuw_kantoor() from public, anon, authenticated;
drop trigger if exists bij_nieuw_kantoor on public.leden;
create trigger bij_nieuw_kantoor after insert on public.leden for each row execute function private.bij_nieuw_kantoor();

-- ── De gratis maand, begeleid door de AI-organisatie ─────────────────────────
-- Vier vaste mails over het eigen account (agents/taken/kantoren.js). Geen reclame: alleen aan wie zelf een kantoor
-- aanmaakte en de overeenkomst tekende. Elke stap gaat één keer. De noodstop geldt ook hier.
create table if not exists agents.kantoormails (
  organisatie uuid not null references public.organisaties (id) on delete cascade,
  stap text not null check (stap in ('welkom', 'hulp', 'bijna', 'voorbij')),
  status text not null default 'bezig' check (status in ('bezig', 'verstuurd')),
  op timestamptz not null default now(),
  primary key (organisatie, stap)
);
alter table agents.kantoormails enable row level security;
revoke all on agents.kantoormails from public, anon, authenticated;

create or replace function agents.kantoren_nu() returns table (id uuid, naam text, adres text, getekend timestamptz, eind timestamptz, soort text, clienten integer, laatst timestamptz, wil_door timestamptz)
language sql stable set search_path = '' as $$
  select o.id, o.naam, (select u.email::text from public.leden l join auth.users u on u.id = l.user_id where l.organisatie_id = o.id and l.rol = 'eigenaar' limit 1),
    o.overeenkomst_op, o.proef_eind, o.abonnement, (select count(*)::int from public.crm_regels r where r.organisatie_id = o.id and r.soort = 'contacts' and r.data is not null),
    (select max(r.gewijzigd) from public.crm_regels r where r.organisatie_id = o.id), o.wil_door
  from public.organisaties o where o.overeenkomst_op is not null
$$;
create or replace function agents.kantoormails_klaarzetten(p_max integer) returns table (organisatie uuid, stap text, naam text, adres text, eind timestamptz, clienten integer)
language sql set search_path = '' as $$
  with kans as (
    select k.*, case
        when k.eind <= now() then 'voorbij' when k.eind <= now() + interval '7 days' then 'bijna'
        when k.getekend <= now() - interval '5 days' and k.clienten = 0 then 'hulp' when k.getekend > now() - interval '3 days' then 'welkom' end as nu
    from agents.kantoren_nu() k where k.soort = 'pilot' and k.wil_door is null and k.eind > now() - interval '14 days' and k.adres is not null and agents.mag('mail')
  ), gezet as (
    insert into agents.kantoormails (organisatie, stap) select k.id, k.nu from kans k where k.nu is not null order by k.eind limit greatest(p_max, 0) on conflict do nothing returning kantoormails.organisatie, kantoormails.stap
  )
  select k.id, k.nu, k.naam, k.adres, k.eind, k.clienten from kans k join gezet g on g.organisatie = k.id and g.stap = k.nu
$$;
revoke all on function agents.kantoren_nu(), agents.kantoormails_klaarzetten(integer) from public, anon, authenticated;

-- 'Ja, ik wil doorgaan': alleen de eigenaar van het kantoor, één keer. Het kantoor werkt gratis door tot er een factuur is.
create or replace function public.crm_doorgaan(p_plan text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true, true);
  v_naam text;
begin
  if p_plan is null or p_plan not in ('klein', 'kantoor') then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  update public.organisaties o set wil_door = now(), wil_plan = p_plan, proef_eind = greatest(o.proef_eind, now()) + interval '2 months'
  where o.id = v_org and o.wil_door is null returning o.naam into v_naam;
  if v_naam is not null then
    insert into public.berichten (soort, onderwerp, email, tekst)
    select 'crm-doorgaan', 'Een kantoor wil betalen voor het CRM', u.email, 'Kantoor: ' || v_naam || E'\nKeuze: ' || case p_plan when 'klein' then 'tot 25 cliënten' else 'heel kantoor' end
      || E'\nHet kantoor werkt twee maanden gratis door. Voor je een factuur stuurt, schrijf je je eerst in bij de KvK.' from auth.users u where u.id = private.gebruiker();
    perform private.log('crm_wil_door', v_org, null, jsonb_build_object('plan', p_plan));
  end if;
  return (select jsonb_build_object('eind', o.proef_eind, 'plan', o.wil_plan) from public.organisaties o where o.id = v_org);
end $$;
revoke all on function public.crm_doorgaan(text) from public, anon, authenticated;
grant execute on function public.crm_doorgaan(text) to authenticated;
