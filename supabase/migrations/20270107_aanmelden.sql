-- Aanmelden zonder tussenkomst van de eigenaar.
-- • De eigenaar tekent de standaardovereenkomst één keer (/beheer/). Elk kantoor tekent daarna zelf, online.
--   Artikel 28 lid 9 AVG staat een elektronische overeenkomst toe. We bewaren precies welke tekst is getekend.
-- • Heeft de eigenaar niet getekend of trekt hij in? Dan wacht een nieuw kantoor, net als eerst.
-- • Een uitgenodigde collega krijgt een mail en komt binnen met zijn eigen, bevestigde e-mailadres.

-- ── De tekst waar de eigenaar voor tekende ───────────────────────────────────
create table if not exists private.overeenkomst_teksten (
  id bigint generated always as identity primary key,
  versie text not null check (versie ~ '^[0-9]{4}-[0-9]{2}(-[0-9]+)?$'),
  tekst text not null check (char_length(tekst) between 2000 and 40000),
  afdruk text not null check (afdruk ~ '^[0-9a-f]{64}$'),
  naam text not null check (char_length(naam) between 3 and 120),
  door uuid references auth.users (id) on delete set null,
  getekend timestamptz not null default now(),
  ingetrokken timestamptz
);
create unique index if not exists overeenkomst_een_actief on private.overeenkomst_teksten ((true)) where ingetrokken is null;

-- ── Wat een kantoor tekende ──────────────────────────────────────────────────
-- Blijft vijf jaar na het einde bewaard: zo lang kan iemand er nog een vordering op baseren.
create table if not exists private.overeenkomsten (
  id bigint generated always as identity primary key,
  organisatie uuid references public.organisaties (id) on delete set null,
  tekst bigint not null references private.overeenkomst_teksten (id),
  kantoor text not null check (char_length(kantoor) between 2 and 200),
  naam text not null check (char_length(naam) between 3 and 120),
  functie text not null check (char_length(functie) between 2 and 120),
  email text not null check (char_length(email) <= 254),
  getekend timestamptz not null default now(),
  einde timestamptz
);
create index if not exists overeenkomsten_org on private.overeenkomsten (organisatie, id desc);
alter table private.overeenkomst_teksten enable row level security;
alter table private.overeenkomsten enable row level security;
revoke all on private.overeenkomst_teksten, private.overeenkomsten from public, anon, authenticated;

-- Een handtekening verandert niet meer. Alleen het einde en het loslaten van een verwijderd kantoor mogen nog.
create or replace function private.overeenkomst_vast() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'overeenkomsten' then
    if (new.id, new.tekst, new.kantoor, new.naam, new.functie, new.email, new.getekend) is distinct from (old.id, old.tekst, old.kantoor, old.naam, old.functie, old.email, old.getekend)
      or (new.organisatie is distinct from old.organisatie and new.organisatie is not null) then raise exception 'overeenkomst_ligt_vast' using errcode = '42501'; end if;
    if new.organisatie is null and old.organisatie is not null then new.einde := coalesce(new.einde, now()); end if;
  elsif (new.id, new.versie, new.tekst, new.afdruk, new.naam, new.getekend) is distinct from (old.id, old.versie, old.tekst, old.afdruk, old.naam, old.getekend) then
    raise exception 'overeenkomst_ligt_vast' using errcode = '42501';
  end if;
  return new;
end $$;
drop trigger if exists overeenkomst_vast on private.overeenkomsten;
create trigger overeenkomst_vast before update on private.overeenkomsten for each row execute function private.overeenkomst_vast();
drop trigger if exists overeenkomst_tekst_vast on private.overeenkomst_teksten;
create trigger overeenkomst_tekst_vast before update on private.overeenkomst_teksten for each row execute function private.overeenkomst_vast();

-- ── De eigenaar ──────────────────────────────────────────────────────────────
create or replace function public.beheer_overeenkomst_tekst() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return (select jsonb_build_object('versie', t.versie, 'afdruk', t.afdruk, 'naam', t.naam, 'getekend', t.getekend) from private.overeenkomst_teksten t where t.ingetrokken is null);
end $$;

create or replace function public.beheer_overeenkomst_tekenen(p_versie text, p_tekst text, p_naam text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
begin
  perform private.vereis_beheerder();
  update private.overeenkomst_teksten t set ingetrokken = now() where t.ingetrokken is null;
  insert into private.overeenkomst_teksten (versie, tekst, afdruk, naam, door)
  values (p_versie, p_tekst, encode(sha256(convert_to(p_tekst, 'UTF8')), 'hex'), btrim(p_naam), v_uid);
  perform private.log('standaardovereenkomst_getekend', null, p_versie);
  perform private.agents_wekken('aanvraag'); -- wie wachtte, krijgt nu bericht
  return public.beheer_overeenkomst_tekst();
end $$;

create or replace function public.beheer_overeenkomst_intrekken() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  update private.overeenkomst_teksten t set ingetrokken = now() where t.ingetrokken is null;
  perform private.log('standaardovereenkomst_ingetrokken', null, null);
  return null;
end $$;

-- ── Het kantoor ──────────────────────────────────────────────────────────────
-- Welke tekst ligt er om te tekenen? Leeg = nog even wachten.
create or replace function public.overeenkomst_klaar() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('versie', t.versie, 'afdruk', t.afdruk, 'naam', t.naam) from private.overeenkomst_teksten t where t.ingetrokken is null
$$;

create or replace function public.overeenkomst_aangaan(p_afdruk text, p_kantoor text, p_naam text, p_functie text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
  v_org public.organisaties;
  v_tekst private.overeenkomst_teksten;
  v_email text;
begin
  if coalesce(auth.jwt() ->> 'aal', '') <> 'aal2' or not exists (select 1 from auth.mfa_factors f where f.user_id = v_uid and f.status::text = 'verified') then
    raise exception 'tweede_stap_nodig' using errcode = '42501';
  end if;
  select o.* into v_org from public.organisaties o join public.leden l on l.organisatie_id = o.id where l.user_id = v_uid and l.rol = 'eigenaar' for update of o;
  if not found then
    raise exception 'geen_eigenaar' using errcode = '42501';
  end if;
  if v_org.overeenkomst_op is not null then
    raise exception 'al_getekend' using errcode = '23505';
  end if;
  select * into v_tekst from private.overeenkomst_teksten t where t.ingetrokken is null;
  if not found then
    raise exception 'overeenkomst_niet_klaar' using errcode = '42501';
  end if;
  -- Het kantoor tekent precies de tekst waar de eigenaar voor tekende
  if p_afdruk is distinct from v_tekst.afdruk then
    raise exception 'overeenkomst_gewijzigd' using errcode = '22023';
  end if;
  select u.email into v_email from auth.users u where u.id = v_uid;
  insert into private.overeenkomsten (organisatie, tekst, kantoor, naam, functie, email)
  values (v_org.id, v_tekst.id, btrim(coalesce(p_kantoor, '')), btrim(coalesce(p_naam, '')), btrim(coalesce(p_functie, '')), v_email);
  update public.organisaties o set
    overeenkomst_op = now(), abonnement = case when o.abonnement = 'proef' then 'pilot' else o.abonnement end,
    proef_eind = case when o.abonnement = 'proef' then now() + interval '1 month' else o.proef_eind end
  where o.id = v_org.id;
  perform private.log('overeenkomst_getekend', v_org.id, v_org.id::text, jsonb_build_object('versie', v_tekst.versie, 'online', true));
  insert into public.berichten (soort, onderwerp, email, tekst)
  values ('crm-kantoor', 'Nieuw kantoor in het CRM', v_email, 'Kantoor: ' || btrim(p_kantoor) || E'\nDe overeenkomst is online getekend en de gratis maand loopt. Je hoeft niets te doen: het kantoor krijgt vanzelf mail met uitleg.');
  perform private.agents_wekken('aanvraag');
  return public.mijn_overeenkomst();
end $$;

-- De getekende overeenkomst, om te lezen, te printen of te bewaren
create or replace function public.mijn_overeenkomst() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
begin
  return (select jsonb_build_object('versie', t.versie, 'tekst', t.tekst, 'afdruk', t.afdruk, 'eigenaar', t.naam, 'eigenaar_op', t.getekend, 'kantoor', o.kantoor, 'naam', o.naam, 'functie', o.functie, 'getekend', o.getekend)
    from private.overeenkomsten o join private.overeenkomst_teksten t on t.id = o.tekst join public.leden l on l.organisatie_id = o.organisatie
    where l.user_id = v_uid order by o.id desc limit 1);
end $$;

-- Een nieuw kantoor meldt zich alleen nog bij de eigenaar als die iets moet doen
create or replace function private.bij_nieuw_kantoor() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.rol = 'eigenaar' and not exists (select 1 from private.overeenkomst_teksten t where t.ingetrokken is null)
    and not exists (select 1 from public.leden l where l.organisatie_id = new.organisatie_id and l.user_id <> new.user_id) then
    insert into public.berichten (soort, onderwerp, email, tekst)
    select 'crm-kantoor', 'Nieuw kantoor wacht op jouw handtekening', coalesce(u.email, 'onbekend'),
      'Kantoor: ' || o.naam || E'\nTeken in het beheer één keer de standaardovereenkomst: https://www.toeslagbuddy.nl/beheer/. Daarna kan dit kantoor zelf tekenen en begint de gratis maand. Voor volgende kantoren hoef je niets meer te doen.'
    from public.organisaties o left join auth.users u on u.id = new.user_id where o.id = new.organisatie_id;
  end if;
  return new;
end $$;

-- ── Collega's: mail en binnenkomen met het eigen, bevestigde adres ───────────
create table if not exists agents.uitnodigingsmails (
  uitnodiging uuid primary key references public.uitnodigingen (id) on delete cascade,
  status text not null default 'klaar' check (status in ('klaar', 'bezig', 'verstuurd')),
  op timestamptz not null default now()
);
alter table agents.uitnodigingsmails enable row level security;
revoke all on agents.uitnodigingsmails from public, anon, authenticated;

create or replace function public.crm_uitnodigen(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.crm_kantoor(true);
  v_token text := public.uitnodiging_maken(p_email);
begin
  insert into agents.uitnodigingsmails (uitnodiging) select i.id from public.uitnodigingen i where i.organisatie_id = v_org and i.token_hash = private.hash(v_token) on conflict do nothing;
  perform private.agents_wekken('aanvraag');
  return v_token;
end $$;

create or replace function public.crm_uitnodiging() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('kantoor', o.naam, 'door', d.email) from public.uitnodigingen i join public.organisaties o on o.id = i.organisatie_id left join auth.users d on d.id = i.door
  where i.gebruikt_op is null and i.verloopt > now() and i.email = (select lower(u.email) from auth.users u where u.id = private.gebruiker() and u.email_confirmed_at is not null)
    and not exists (select 1 from public.leden l where l.user_id = private.gebruiker())
  order by i.aangemaakt desc limit 1
$$;

create or replace function public.crm_uitnodiging_aannemen() returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_uid uuid := private.gebruiker();
  v_inv public.uitnodigingen;
begin
  if exists (select 1 from public.beheerders b where b.user_id = v_uid) then
    raise exception 'beheerder_geen_organisatie' using errcode = '42501';
  end if;
  if exists (select 1 from public.leden l where l.user_id = v_uid) then
    raise exception 'al_lid' using errcode = '23505';
  end if;
  select i.* into v_inv from public.uitnodigingen i where i.gebruikt_op is null and i.verloopt > now()
    and i.email = (select lower(u.email) from auth.users u where u.id = v_uid and u.email_confirmed_at is not null) order by i.aangemaakt desc limit 1 for update;
  if not found then
    raise exception 'uitnodiging_ongeldig' using errcode = '22023';
  end if;
  insert into public.leden (organisatie_id, user_id, rol) values (v_inv.organisatie_id, v_uid, 'lid');
  update public.uitnodigingen i set gebruikt_op = now(), gebruikt_door = v_uid where i.id = v_inv.id;
  perform private.log('uitnodiging_geaccepteerd', v_inv.organisatie_id, v_inv.id::text);
  return public.mijn_omgeving();
end $$;

-- Klaarzetten voor de mailer: één mail per uitnodiging
create or replace function agents.uitnodigingen_klaarzetten(p_max integer) returns table (uitnodiging uuid, adres text, kantoor text, door text)
language sql set search_path = '' as $$
  with pak as (
    update agents.uitnodigingsmails m set status = 'bezig', op = now()
    where agents.mag('mail') and m.uitnodiging in (select x.uitnodiging from agents.uitnodigingsmails x join public.uitnodigingen i on i.id = x.uitnodiging
      where x.status = 'klaar' and i.gebruikt_op is null and i.verloopt > now() order by i.aangemaakt limit greatest(p_max, 0) for update of x skip locked)
    returning m.uitnodiging
  )
  select i.id, i.email, o.naam, d.email::text from pak p join public.uitnodigingen i on i.id = p.uitnodiging join public.organisaties o on o.id = i.organisatie_id left join auth.users d on d.id = i.door
$$;

-- ── Halverwege gestopt? Eén herinnering na twee dagen ────────────────────────
alter table agents.kantoormails drop constraint if exists kantoormails_stap_check;
alter table agents.kantoormails add constraint kantoormails_stap_check check (stap in ('tekenen', 'welkom', 'hulp', 'bijna', 'voorbij'));

create or replace function agents.tekenen_klaarzetten(p_max integer) returns table (organisatie uuid, stap text, naam text, adres text)
language sql set search_path = '' as $$
  with kans as (
    select o.id, o.naam, u.email::text as adres from public.organisaties o join public.leden l on l.organisatie_id = o.id and l.rol = 'eigenaar' join auth.users u on u.id = l.user_id
    where o.overeenkomst_op is null and o.abonnement = 'proef' and agents.mag('mail') and exists (select 1 from private.overeenkomst_teksten t where t.ingetrokken is null
      and (o.aangemaakt between now() - interval '10 days' and now() - interval '2 days' -- of: dit kantoor wachtte tot tekenen kon
        or (t.getekend > o.aangemaakt and o.aangemaakt > now() - interval '90 days')))
  ), gezet as (
    insert into agents.kantoormails (organisatie, stap) select k.id, 'tekenen' from kans k limit greatest(p_max, 0) on conflict do nothing returning kantoormails.organisatie
  )
  select k.id, 'tekenen', k.naam, k.adres from kans k join gezet g on g.organisatie = k.id
$$;

-- Vijf jaar na het einde is ook de handtekening weg
create or replace function private.overeenkomsten_opruimen() returns integer
language sql security definer set search_path = '' as $$
  with weg as (delete from private.overeenkomsten o where o.einde < now() - interval '5 years' returning 1) select count(*)::int from weg
$$;

revoke all on function private.overeenkomst_vast(), private.overeenkomsten_opruimen(), agents.uitnodigingen_klaarzetten(integer), agents.tekenen_klaarzetten(integer) from public, anon, authenticated;
revoke all on function public.beheer_overeenkomst_tekst(), public.beheer_overeenkomst_tekenen(text, text, text), public.beheer_overeenkomst_intrekken(), public.overeenkomst_klaar(),
  public.overeenkomst_aangaan(text, text, text, text), public.mijn_overeenkomst(), public.crm_uitnodigen(text), public.crm_uitnodiging(), public.crm_uitnodiging_aannemen() from public, anon, authenticated;
grant execute on function public.beheer_overeenkomst_tekst(), public.beheer_overeenkomst_tekenen(text, text, text), public.beheer_overeenkomst_intrekken(), public.overeenkomst_klaar(),
  public.overeenkomst_aangaan(text, text, text, text), public.mijn_overeenkomst(), public.crm_uitnodigen(text), public.crm_uitnodiging(), public.crm_uitnodiging_aannemen() to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('overeenkomsten-opruimen', '27 3 * * 0', 'select private.overeenkomsten_opruimen()');
  end if;
end $$;

-- Belofte uit de overeenkomst (punt 9): 30 dagen na het einde zijn de gegevens van cliënten weg, niet pas na 90
create or replace function private.crm_opruimen() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  v integer;
  v_weg uuid[];
begin
  delete from public.crm_regels r where r.data is null and r.gewijzigd < now() - interval '90 days';
  get diagnostics v = row_count;
  select coalesce(array_agg(o.id), '{}') into v_weg from public.organisaties o
  where not private.heeft_toegang(o.id) and greatest(o.proef_eind, coalesce(o.opgezegd_op, o.proef_eind)) < now() - interval '30 days';
  delete from public.crm_regels r where r.organisatie_id = any (v_weg);
  delete from public.crm_sleutels s where s.organisatie_id = any (v_weg);
  return v;
end $$;
revoke all on function private.crm_opruimen() from public, anon, authenticated;

create or replace function public.beheer_organisaties() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'id', o.id, 'naam', o.naam, 'kvk', o.kvk, 'abonnement', o.abonnement, 'status', private.status(o),
      'proef_eind', o.proef_eind, 'aangemaakt', o.aangemaakt, 'overeenkomst_op', o.overeenkomst_op, 'wil_door', o.wil_door, 'wil_plan', o.wil_plan,
      'leden', (select count(*) from public.leden l where l.organisatie_id = o.id),
      'controles', (select count(*) from public.controles c where c.organisatie_id = o.id),
      'laatste_controle', (select max(c.aangemaakt) from public.controles c where c.organisatie_id = o.id),
      'eigenaar', (select u.email from public.leden l join auth.users u on u.id = l.user_id where l.organisatie_id = o.id and l.rol = 'eigenaar' limit 1)
    ) order by o.aangemaakt desc)
    from public.organisaties o), '[]'::jsonb);
end $$;
