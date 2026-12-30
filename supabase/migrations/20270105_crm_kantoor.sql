-- CRM voor kantoren, deel 2: de afspraken van de prijs in de database.
-- • Overeenkomst getekend = drie maanden gratis. Daarna stopt het vanzelf (docs/pro-verdienmodel.md).
-- • Na afloop kan een kantoor nog 30 dagen lezen en downloaden, maar niets meer wijzigen.
-- • Een nieuw kantoor komt als bericht bij de eigenaar: die stuurt de overeenkomst.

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
      'alleen_lezen', not private.heeft_toegang(o.id), 'sloten', (select s.sloten from public.crm_sleutels s where s.organisatie_id = o.id))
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

-- Getekend: vanaf nu drie maanden gratis. Nog een keer vastleggen verlengt niets.
create or replace function public.beheer_overeenkomst(org uuid, getekend boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  update public.organisaties o set
    abonnement = case when getekend and o.overeenkomst_op is null and o.abonnement = 'proef' then 'pilot' else o.abonnement end,
    proef_eind = case when getekend and o.overeenkomst_op is null and o.abonnement = 'proef' then now() + interval '3 months' else o.proef_eind end,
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
    'Kantoor: ' || o.naam || E'\nStuur de verwerkersovereenkomst naar het adres hierboven. Is hij getekend terug? Zet dan in het beheer bij dit kantoor: Overeenkomst getekend. Dan gaat het CRM open en beginnen de drie gratis maanden.'
  from public.organisaties o where o.id = new.organisatie_id;
  return new;
end $$;
revoke all on function private.bij_nieuw_kantoor() from public, anon, authenticated;
drop trigger if exists bij_nieuw_kantoor on public.leden;
create trigger bij_nieuw_kantoor after insert on public.leden for each row execute function private.bij_nieuw_kantoor();
