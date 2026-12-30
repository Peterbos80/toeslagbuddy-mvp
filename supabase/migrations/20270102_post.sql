-- Noodstop en eigen post (docs/agents.md, 'Zelf berichten sturen').
-- 1. Noodstop: de agents mogen hem indrukken, alleen de eigenaar kan hem weer openen.
-- 2. Post: berichten aan redacties en organisaties die zélf een adres voor zulke berichten
--    hebben gepubliceerd (Telecommunicatiewet 11.7). Zonder bewijs van die uitnodiging gaat er niets uit.

create table if not exists agents.schakelaars (
  naam text primary key check (naam in ('alles', 'mail')),
  dicht boolean not null default false,
  reden text check (char_length(reden) <= 200),
  sinds timestamptz not null default now()
);
insert into agents.schakelaars (naam) values ('alles'), ('mail') on conflict do nothing;

create or replace function agents.schakelaar_wacht() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' or (old.dicht and not new.dicht) then
    if coalesce(current_setting('toeslagbuddy.eigenaar', true), '') <> 'ja' then
      raise exception 'alleen_eigenaar' using errcode = '42501';
    end if;
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists schakelaar_wacht on agents.schakelaars;
create trigger schakelaar_wacht before update or delete on agents.schakelaars for each row execute function agents.schakelaar_wacht();

-- Mag dit nu? Ontbreekt de tabelregel, dan is het antwoord nee.
create or replace function agents.mag(p_wat text) returns boolean
language sql stable set search_path = '' as $$
  select count(*) = 2 and not bool_or(s.dicht) from (select dicht from agents.schakelaars where naam = 'alles' union all select dicht from agents.schakelaars where naam = p_wat) s
$$;

create or replace function agents.stop(p_wat text, p_reden text) returns void
language sql set search_path = '' as $$
  update agents.schakelaars set dicht = true, reden = left(p_reden, 200), sinds = now() where naam = p_wat and not dicht
$$;

-- De noodstop geldt voor al het werk en voor alle mail die er al was
create or replace function agents.taak_pakken(p_overslaan text[] default '{}') returns setof agents.taken
language sql set search_path = '' as $$
  update agents.taken set status = 'bezig', gestart = now(), pogingen = pogingen + 1
  where id = (
    select id from agents.taken
    where status = 'open' and uitvoerder = 'automaat' and niet_voor <= now() and not (soort = any (p_overslaan))
      and (select not dicht from agents.schakelaars where naam = 'alles')
    order by prioriteit desc, id limit 1 for update skip locked)
  returning *
$$;

create or replace function agents.mails_klaarzetten(p_max integer) returns table (lead bigint, stap integer, adres text, organisatie text, segment text, afmeldcode uuid)
language sql set search_path = '' as $$
  with kans as (
    select l.id, lower(coalesce(l.mailadres, b.email)) as adres, l.organisatie, l.segment, l.afmeldcode,
      (select count(*)::int from agents.mails m where m.lead = l.id) + 1 as stap,
      (select max(m.op) from agents.mails m where m.lead = l.id) as vorige
    from agents.leads l left join public.berichten b on b.id = l.bericht
    where l.toestemming in ('zelf_contact', 'gegeven') and l.status in ('interesse', 'demo', 'pilot') and agents.mag('mail')
  ), mag as (
    select distinct on (k.adres) k.* from kans k
    where k.adres is not null and k.stap <= 3
      and (k.vorige is null or k.vorige < now() - case k.stap when 2 then interval '4 days' else interval '10 days' end)
      -- Heeft iemand met dit adres zich ooit afgemeld, of deze week al mail gehad via een andere aanvraag?
      and not exists (select 1 from agents.leads x left join public.berichten xb on xb.id = x.bericht
        where lower(coalesce(x.mailadres, xb.email)) = k.adres and (x.toestemming = 'uitgeschreven'
          or (x.id <> k.id and exists (select 1 from agents.mails m where m.lead = x.id and m.op > now() - interval '7 days'))))
    order by k.adres, k.stap desc, k.id limit greatest(p_max, 0)
  ), gezet as (
    insert into agents.mails (lead, stap) select id, mag.stap from mag on conflict do nothing returning mails.lead, mails.stap
  )
  select mag.id, mag.stap, mag.adres, mag.organisatie, mag.segment, mag.afmeldcode from mag join gezet g on g.lead = mag.id and g.stap = mag.stap
$$;

-- Wie nodigt zelf uit om nieuws of een voorstel te sturen? Alleen adressen van een redactie of afdeling, nooit van een mens.
create table if not exists agents.contacten (
  id bigint generated always as identity primary key,
  sleutel text not null unique, -- domein van de website
  naam text not null check (char_length(naam) between 2 and 120),
  website text not null check (website ~ '^https://' and char_length(website) <= 300),
  soort text not null default 'redactie' check (soort in ('redactie', 'voorstel')),
  adres text check (adres = lower(adres) and adres ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(adres) <= 254),
  bewijs text check (char_length(bewijs) <= 400),
  bewijs_url text check (bewijs_url ~ '^https?://' and char_length(bewijs_url) <= 400),
  gezien timestamptz,   -- laatste keer dat de uitnodiging op de website stond
  bekeken timestamptz,  -- laatste keer dat de website is gelezen
  status text not null default 'zoeken' check (status in ('zoeken', 'klaar', 'benaderd', 'antwoord', 'stop', 'onbestelbaar')),
  aangemaakt timestamptz not null default now(),
  check (adres is null or (bewijs is not null and bewijs_url is not null and gezien is not null))
);

-- Elk bericht, uit en in. Van een antwoord bewaren we alleen wat voor soort het is; de tekst blijft in het postvak.
create table if not exists agents.post (
  id bigint generated always as identity primary key,
  contact bigint not null references agents.contacten (id) on delete cascade,
  richting text not null check (richting in ('uit', 'in')),
  sleutel text not null unique,
  onderwerp text check (char_length(onderwerp) <= 200),
  tekst text check (char_length(tekst) <= 6000),
  bericht_id text check (char_length(bericht_id) <= 500),
  klasse text check (klasse in ('nieuws', 'reactie', 'onbestelbaar', 'automatisch', 'afmelden', 'telefoon', 'geplaatst', 'gebruik', 'bron', 'anders')),
  status text not null default 'bezig' check (status in ('bezig', 'verstuurd', 'mislukt', 'open', 'klaar')),
  op timestamptz not null default now(),
  check (richting = 'uit' or tekst is null)
);
create index if not exists agents_post_op on agents.post (richting, op desc);

-- Hoeveel mag er nog uit? Hoogstens 10 nieuwe berichten per 24 uur; dat staat hier en niet in de code eromheen.
create or replace function agents.post_ruimte() returns integer
language sql stable set search_path = '' as $$
  select case when agents.mag('mail') then greatest(0, 10 - (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and op > now() - interval '24 hours')) else 0 end
$$;

-- p: [{ sleutel, thema, onderwerp, tekst }]. Eén bericht per thema, en hoogstens één nieuw bericht per 90 dagen.
create or replace function agents.post_pakken(p jsonb, p_max integer) returns table (id bigint, adres text, naam text, onderwerp text, tekst text)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
begin
  perform pg_advisory_xact_lock(hashtext('agents.post_pakken'));
  return query
  with keus as (
    select c.id as contact, c.adres, c.naam, x.onderwerp, x.tekst, 'nieuws:' || x.thema || ':' || c.sleutel as sleutel
    from (select v ->> 'sleutel' as sleutel, v ->> 'thema' as thema, v ->> 'onderwerp' as onderwerp, v ->> 'tekst' as tekst, nr from jsonb_array_elements(p) with ordinality as e(v, nr)) x join agents.contacten c on c.sleutel = x.sleutel
    where c.status in ('klaar', 'benaderd', 'antwoord') and c.adres is not null and c.gezien > now() - interval '60 days'
      and x.thema ~ '^[a-z0-9-]{3,40}$'
      and not exists (select 1 from agents.post o where o.sleutel = 'nieuws:' || x.thema || ':' || c.sleutel)
      and not exists (select 1 from agents.post o where o.contact = c.id and o.richting = 'uit' and o.klasse = 'nieuws' and o.op > now() - interval '90 days')
      -- Een adres dat ooit nee zei, via welke weg dan ook, krijgt niets meer
      and not exists (select 1 from agents.contacten s where s.adres = c.adres and s.status in ('stop', 'onbestelbaar'))
      and not exists (select 1 from agents.leads l left join public.berichten b on b.id = l.bericht where l.toestemming = 'uitgeschreven' and (lower(coalesce(l.mailadres, b.email)) = c.adres or l.sleutel = c.sleutel))
    order by nr limit least(greatest(p_max, 0), agents.post_ruimte())
  ), gezet as (
    insert into agents.post (contact, richting, sleutel, onderwerp, tekst, klasse) select k.contact, 'uit', k.sleutel, k.onderwerp, k.tekst, 'nieuws' from keus k
    on conflict do nothing returning post.id, post.contact
  )
  select g.id, k.adres, k.naam, k.onderwerp, k.tekst from gezet g join keus k on k.contact = g.contact;
end $$;

-- Een antwoord op een ontvangen bericht: één keer, en nooit na 'stop'. Automatisch hoogstens drie per 30 dagen (geen lus van twee automaten).
create or replace function agents.post_reactie(p_binnen bigint, p_onderwerp text, p_tekst text, p_automatisch boolean) returns table (id bigint, adres text, antwoord_op text)
language plpgsql set search_path = '' as $$
#variable_conflict use_column
begin
  return query
  with b as (
    select i.id as binnen, i.bericht_id, c.id as contact, c.adres from agents.post i join agents.contacten c on c.id = i.contact
    where i.id = p_binnen and i.richting = 'in' and i.status = 'open' and agents.mag('mail') and c.adres is not null and c.status not in ('stop', 'onbestelbaar')
      and (not p_automatisch or (select count(*) from agents.post o where o.contact = c.id and o.richting = 'uit' and o.klasse = 'reactie' and o.op > now() - interval '30 days') < 3)
  ), gezet as (
    insert into agents.post (contact, richting, sleutel, onderwerp, tekst, klasse) select b.contact, 'uit', 'reactie:' || b.binnen, left(p_onderwerp, 200), left(p_tekst, 6000), 'reactie' from b
    on conflict do nothing returning post.id, post.contact
  )
  select g.id, b.adres, b.bericht_id from gezet g join b on b.contact = g.contact;
end $$;

-- Een ontvangen bericht: 'nee' en onbestelbaar werken meteen door. Geeft null als we het al kenden.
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
  -- Drie berichten in een week die niet aankomen: dan klopt er iets niet, dus stoppen tot de eigenaar kijkt
  if p_klasse = 'onbestelbaar' and (select count(*) from agents.post where klasse = 'onbestelbaar' and op > now() - interval '7 days') >= 3 then
    perform agents.stop('mail', 'Drie berichten kwamen niet aan in één week.');
  end if;
  return v_id;
end $$;

-- ── Beheer (alleen de eigenaar) ───────────────────────────────────────────
create or replace function public.beheer_post() returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return jsonb_build_object(
    'schakelaars', (select jsonb_agg(jsonb_build_object('naam', naam, 'dicht', dicht, 'reden', reden, 'sinds', sinds) order by naam) from agents.schakelaars),
    'contacten', (select coalesce(jsonb_object_agg(status, n), '{}') from (select status, count(*) as n from agents.contacten group by status) s),
    'post', (select coalesce(jsonb_agg(jsonb_build_object('op', p.op, 'naam', c.naam, 'richting', p.richting, 'klasse', p.klasse, 'status', p.status, 'onderwerp', p.onderwerp, 'tekst', p.tekst, 'bewijs', c.bewijs_url) order by p.op desc), '[]')
      from (select * from agents.post order by op desc limit 60) p join agents.contacten c on c.id = p.contact));
end $$;

create or replace function public.beheer_noodstop(wat text, stoppen boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  if wat is null or stoppen is null or wat not in ('alles', 'mail') then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  perform set_config('toeslagbuddy.eigenaar', 'ja', true);
  update agents.schakelaars set dicht = stoppen, reden = case when stoppen then 'Door jou gestopt.' end, sinds = now() where naam = wat;
  perform set_config('toeslagbuddy.eigenaar', '', true);
  perform private.log('noodstop', null, wat, jsonb_build_object('stoppen', stoppen));
  return public.beheer_post();
end $$;

do $$
declare
  t text;
  f text;
begin
  foreach t in array array['schakelaars', 'contacten', 'post'] loop
    execute format('alter table agents.%I enable row level security', t);
    execute format('revoke all on agents.%I from public, anon, authenticated, service_role', t);
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'agents' loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end $$;
revoke all on function public.beheer_post(), public.beheer_noodstop(text, boolean) from public, anon, authenticated, service_role;
grant execute on function public.beheer_post(), public.beheer_noodstop(text, boolean) to authenticated;
