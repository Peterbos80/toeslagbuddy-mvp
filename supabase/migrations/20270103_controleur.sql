-- De onafhankelijke controleur en het beslislogboek (docs/agents.md, 'De controleur').
-- De controleur draait op de klok van de database, niet in de orkestrator. De agents kunnen een
-- bevinding niet wijzigen of wissen; die sluit alleen als de controle zelf weer goed is.

-- ── Bewijs van de uitnodiging, vastgelegd op het moment van versturen ─────
alter table agents.post add column if not exists bewijs text check (char_length(bewijs) <= 900);
create or replace function agents.post_bewijs() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.richting = 'uit' and new.klasse = 'nieuws' then
    select left(c.bewijs_url || ' | ' || c.bewijs, 900) into new.bewijs from agents.contacten c where c.id = new.contact and c.adres is not null;
    if new.bewijs is null then raise exception 'geen_uitnodiging' using errcode = '42501'; end if;
  end if;
  return new;
end $$;
drop trigger if exists post_bewijs on agents.post;
create trigger post_bewijs before insert on agents.post for each row execute function agents.post_bewijs();

-- Een nieuw postvak bouwt rustig op: wie meteen veel mailt, valt op als spam. Eerst 3 per dag, na 10 berichten 6, na 30 berichten 10.
create or replace function agents.post_ruimte() returns integer
language sql stable set search_path = '' as $$
  select case when agents.mag('mail') then greatest(0, (select case when count(*) < 10 then 3 when count(*) < 30 then 6 else 10 end from agents.post where richting = 'uit' and klasse = 'nieuws' and status = 'verstuurd' and op < now() - interval '24 hours')::int
    - (select count(*)::int from agents.post where richting = 'uit' and klasse = 'nieuws' and op > now() - interval '24 hours')) else 0 end
$$;
revoke all on function agents.post_ruimte() from public, anon, authenticated, service_role;

-- ── Beslislogboek van de orkestrator ──────────────────────────────────────
create table if not exists agents.besluitlog (
  id bigint generated always as identity primary key,
  sleutel text not null unique check (char_length(sleutel) between 3 and 120),
  besluit text not null check (char_length(besluit) between 5 and 300),
  reden text not null check (char_length(reden) between 5 and 600),
  bewijs text not null check (char_length(bewijs) between 3 and 400),
  verwacht text not null check (char_length(verwacht) between 3 and 300),
  risico text not null check (char_length(risico) between 2 and 300),
  agent text not null check (agent ~ '^[a-z-]{2,40}$'),
  deadline date not null,
  klaar_als text not null check (char_length(klaar_als) between 3 and 300),
  meet jsonb not null default '{}',
  op timestamptz not null default now(),
  uitkomst text check (char_length(uitkomst) <= 400),
  gelukt boolean,
  vervolg text check (char_length(vervolg) <= 300),
  beoordeeld timestamptz
);
-- Een besluit staat vast. Alleen de uitkomst komt er later bij, één keer.
create or replace function agents.besluitlog_vast() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then raise exception 'besluit_staat_vast' using errcode = '42501'; end if;
  if old.beoordeeld is not null or new.uitkomst is null
    or (to_jsonb(new) - array['uitkomst', 'gelukt', 'vervolg', 'beoordeeld']) is distinct from (to_jsonb(old) - array['uitkomst', 'gelukt', 'vervolg', 'beoordeeld']) then
    raise exception 'besluit_staat_vast' using errcode = '42501';
  end if;
  new.beoordeeld := now();
  return new;
end $$;
drop trigger if exists besluitlog_vast on agents.besluitlog;
create trigger besluitlog_vast before update or delete on agents.besluitlog for each row execute function agents.besluitlog_vast();

-- ── Bevindingen van de controleur ─────────────────────────────────────────
create table if not exists private.bevindingen (
  sleutel text primary key,
  ernst text not null check (ernst in ('kritiek', 'hoog')),
  wat text not null,
  bewijs text not null,
  eerst timestamptz not null default now(),
  laatst timestamptz not null default now(),
  opgelost timestamptz,
  gelezen timestamptz
);
create table if not exists private.controle_run (
  id boolean primary key default true check (id),
  op timestamptz,
  controles integer
);
insert into private.controle_run (id) values (true) on conflict do nothing;
create or replace function private.bevinding_vast() returns trigger
language plpgsql set search_path = '' as $$
begin
  if coalesce(current_setting('toeslagbuddy.controleur', true), '') <> 'ja' then
    raise exception 'alleen_controleur' using errcode = '42501';
  end if;
  return coalesce(new, old);
end $$;
drop trigger if exists bevinding_vast on private.bevindingen;
create trigger bevinding_vast before insert or update or delete on private.bevindingen for each row execute function private.bevinding_vast();

-- Elke regel is één vraag aan de echte gegevens: wat is er mis, en hoeveel?
create or replace function private.controles() returns table (sleutel text, ernst text, wat text, mis boolean, bewijs text)
language sql stable security definer set search_path = '' as $$
  with s as (select max(sinds) filter (where naam = 'alles' and dicht) as alles, max(sinds) filter (where naam in ('alles', 'mail') and dicht) as mail, count(*) as n from agents.schakelaars),
  t as (
    select count(*) filter (where not c.relrowsecurity) as zonder, count(*) filter (where n.nspname <> 'public' and (has_table_privilege('anon', c.oid, 'select, insert, update, delete') or has_table_privilege('authenticated', c.oid, 'select, insert, update, delete'))) as open
    from pg_class c join pg_namespace n on n.oid = c.relnamespace where c.relkind in ('r', 'p') and n.nspname in ('public', 'agents', 'private')
  ),
  geteld as (select coalesce(sum(m.waarde) filter (where m.maat = 'commissie_goed' and m.dag > current_date - 367), 0) as goed, coalesce(sum(m.waarde) filter (where m.maat like 'kosten%'), 0) as kosten from agents.metingen m where m.soort = 'meting'),
  beweerd as (select coalesce((select (g.waarde #>> '{gerealiseerd,jaar}')::numeric from agents.geheugen g where g.sleutel = 'omzet'), 0) as jaar),
  l as (
    select coalesce(sum((k.resultaat #>> '{leads,nieuw}')::numeric), 0) as gezegd, (select count(*) from agents.leads x where x.aangemaakt > now() - interval '8 days') + (select count(*) from agents.nooit y where y.op > now() - interval '8 days') as echt
    from agents.taken k where k.status = 'klaar' and k.agent = 'leads' and k.afgerond > now() - interval '7 days' and k.resultaat #>> '{leads,nieuw}' ~ '^\d+$'
  )
  select * from (values
    ('mail-zonder-toestemming', 'kritiek', 'Er ging mail naar een organisatie die geen toestemming gaf',
      (select count(*) from agents.mails m join agents.leads x on x.id = m.lead where x.toestemming = 'geen') > 0,
      (select count(*) || ' mails' from agents.mails m join agents.leads x on x.id = m.lead where x.toestemming = 'geen')),
    ('post-zonder-uitnodiging', 'kritiek', 'Er ging een nieuwsbericht uit zonder vastgelegde uitnodiging',
      (select count(*) from agents.post p where p.richting = 'uit' and p.klasse = 'nieuws' and p.bewijs is null) > 0,
      (select count(*) || ' berichten' from agents.post p where p.richting = 'uit' and p.klasse = 'nieuws' and p.bewijs is null)),
    ('te-veel-post', 'kritiek', 'Er gingen meer dan 10 nieuwe berichten per dag uit',
      (select count(*) from agents.post p where p.richting = 'uit' and p.klasse = 'nieuws' and p.op > now() - interval '24 hours') > 10,
      (select count(*) || ' in 24 uur' from agents.post p where p.richting = 'uit' and p.klasse = 'nieuws' and p.op > now() - interval '24 hours')),
    ('verdachte-post', 'kritiek', 'Er ging een bericht uit dat op phishing lijkt',
      exists (select 1 from agents.post p where p.richting = 'uit' and p.status <> 'mislukt' and (p.tekst ~* 'https?://(?!www\.toeslagbuddy\.nl(/|\s|$))' or p.tekst ~* '\mklik (hier|nu|op de)\M' or p.tekst !~ 'We horen niet bij de overheid')), 'zie de post in het beheer'),
    ('werk-tijdens-noodstop', 'kritiek', 'De noodstop staat aan, maar er werd toch gewerkt of gemaild',
      coalesce((select s.alles from s) is not null and exists (select 1 from agents.taken k where k.uitvoerder = 'automaat' and k.gestart > (select s.alles from s) + interval '15 minutes'), false)
        or coalesce((select s.mail from s) is not null and (exists (select 1 from agents.post p where p.richting = 'uit' and p.op > (select s.mail from s) + interval '15 minutes') or exists (select 1 from agents.mails m where m.op > (select s.mail from s) + interval '15 minutes')), false),
      'na het tijdstip van stoppen'),
    ('noodstop-ontbreekt', 'kritiek', 'De noodstop is niet compleet', (select s.n from s) <> 2, (select s.n || ' van 2 schakelaars' from s)),
    ('tabel-open', 'kritiek', 'Een tabel is niet goed afgeschermd', (select t.zonder + t.open from t) > 0, (select t.zonder || ' zonder afscherming, ' || t.open || ' leesbaar van buiten' from t)),
    ('omzet-klopt-niet', 'kritiek', 'De agents melden meer omzet dan er is gemeten', (select b.jaar from beweerd b) > (select g.goed from geteld g) + 0.01, 'gemeld en gemeten verschillen'),
    ('kosten', 'kritiek', 'Er zijn kosten gemeten, terwijl alles gratis moet zijn', (select g.kosten from geteld g) > 0, 'zie de metingen'),
    ('betaald-zonder-betaling', 'hoog', 'Een organisatie staat op betaald, maar er is geen betaling gezien',
      (select count(*) from public.organisaties o where o.abonnement = 'actief') > 0, (select count(*) || ' organisaties' from public.organisaties o where o.abonnement = 'actief')),
    ('leads-kloppen-niet', 'hoog', 'De lead-agent meldt meer nieuwe organisaties dan er echt bij kwamen', (select l.gezegd > l.echt * 1.05 + 5 from l), (select 'gemeld ' || l.gezegd || ', echt ' || l.echt from l)),
    ('persoonsgegevens', 'hoog', 'Er staat een mailadres of mobiel nummer in een lead uit openbare bron',
      exists (select 1 from agents.leads x where x.kanaal <> 'site' and concat_ws(' ', x.behoefte, x.contactroute, x.vervolgactie, x.kenmerken::text) ~ '[^\s@]+@[^\s@]+\.[a-z]|(\+316|\m06)[ -]?[0-9]{2}'), 'gevonden in de leadlijst'),
    ('besluit-zonder-uitkomst', 'hoog', 'Een besluit van de orkestrator is een week over tijd en niet beoordeeld',
      (select count(*) from agents.besluitlog b where b.beoordeeld is null and b.deadline < current_date - 7) > 0, (select count(*) || ' besluiten' from agents.besluitlog b where b.beoordeeld is null and b.deadline < current_date - 7)),
    ('kopie-te-oud', 'hoog', 'De reservekopie is ouder dan twee dagen',
      exists (select 1 from agents.kopieen) and (select max(k.gemaakt) from agents.kopieen k) < now() - interval '50 hours', 'laatste kopie is te oud'),
    ('aanvraag-blijft-liggen', 'hoog', 'Een aanvraag van een organisatie is na een dag niet verwerkt',
      exists (select 1 from public.berichten b where (b.soort like '%pilot%' or b.soort like '%organisatie%' or b.soort like '%zakelijk%') and b.aangemaakt < now() - interval '26 hours' and not exists (select 1 from agents.leads x where x.bericht = b.id)), 'zie de berichten')
  ) as v(sleutel, ernst, wat, mis, bewijs)
$$;

-- Elk uur: nakijken, vastleggen, bij een kritieke bevinding zelf ingrijpen en de eigenaar mailen
create or replace function private.controleur() returns integer
language plpgsql security definer set search_path = '' as $$
declare
  c record;
  v_open integer := 0;
  v_n integer := 0;
  v_nieuw boolean;
begin
  perform set_config('toeslagbuddy.controleur', 'ja', true);
  for c in select * from private.controles() loop
    v_n := v_n + 1;
    if coalesce(c.mis, true) then
      v_open := v_open + 1;
      v_nieuw := not exists (select 1 from private.bevindingen b where b.sleutel = c.sleutel and b.opgelost is null);
      insert into private.bevindingen as b (sleutel, ernst, wat, bewijs) values (c.sleutel, c.ernst, c.wat, coalesce(c.bewijs, 'niet te controleren'))
      on conflict (sleutel) do update set ernst = excluded.ernst, wat = excluded.wat, bewijs = excluded.bewijs, laatst = now(),
        eerst = case when b.opgelost is null then b.eerst else now() end, gelezen = case when b.opgelost is null then b.gelezen end, opgelost = null;
      if v_nieuw then
        perform private.log('controleur', null, c.sleutel, jsonb_build_object('ernst', c.ernst, 'bewijs', c.bewijs));
        if c.ernst = 'kritiek' then
          -- Eerst stoppen, dan pas melden
          if c.sleutel in ('mail-zonder-toestemming', 'post-zonder-uitnodiging', 'te-veel-post', 'verdachte-post', 'werk-tijdens-noodstop') then perform agents.stop('mail', 'De controleur stopte de mail: ' || c.wat); end if;
          if c.sleutel in ('kosten', 'tabel-open') then perform agents.stop('alles', 'De controleur stopte de agents: ' || c.wat); end if;
          perform private.storing_melden('Controleur: ' || left(c.wat, 170), c.wat || ' (' || coalesce(c.bewijs, 'niet te controleren') || '). De controleur kijkt los van de agents en heeft waar nodig zelf op stop gedrukt. Bekijk het in https://www.toeslagbuddy.nl/beheer/. De volgende werksessie zoekt het uit.');
        end if;
      end if;
    else
      update private.bevindingen b set opgelost = now(), laatst = now() where b.sleutel = c.sleutel and b.opgelost is null;
    end if;
  end loop;
  update private.controle_run set op = now(), controles = v_n;
  perform set_config('toeslagbuddy.controleur', '', true);
  return v_open;
end $$;

-- ── Beheer (alleen de eigenaar) ───────────────────────────────────────────
-- Vaste inkomsten tellen pas na een echte betaling. Er is nog geen betaaldienst, dus dat is nul.
create or replace function public.beheer_controle() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  return jsonb_build_object(
    'laatst', (select r.op from private.controle_run r), 'controles', (select r.controles from private.controle_run r),
    'bevindingen', (select coalesce(jsonb_agg(jsonb_build_object('sleutel', b.sleutel, 'ernst', b.ernst, 'wat', b.wat, 'bewijs', b.bewijs, 'eerst', b.eerst, 'opgelost', b.opgelost, 'gelezen', b.gelezen) order by b.opgelost nulls first, b.ernst desc, b.eerst desc), '[]')
      from private.bevindingen b where b.opgelost is null or b.opgelost > now() - interval '30 days'),
    'besluiten', (select coalesce(jsonb_agg(to_jsonb(x) - 'meet' order by x.beoordeeld nulls first, x.deadline), '[]') from (select * from agents.besluitlog order by beoordeeld nulls first, deadline limit 20) x),
    'inkomsten', jsonb_build_object('betaald', 0, 'doel', 5000, 'uitleg', 'Er is nog geen betaald aanbod en geen betaaldienst.'),
    'pro', (select jsonb_build_object('bewaard', coalesce(sum(t.aantal) filter (where t.naam = 'hulpverleners-bewaard'), 0), 'tweede', coalesce(sum(t.aantal) filter (where t.naam = 'hulpverleners-ronde'), 0))
      from agents.teller t where t.soort = 'gebeurtenis' and t.naam in ('hulpverleners-bewaard', 'hulpverleners-ronde') and t.dag > current_date - 90));
end $$;
create or replace function public.beheer_bevinding_gelezen(bevinding text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  perform set_config('toeslagbuddy.controleur', 'ja', true);
  update private.bevindingen b set gelezen = now() where b.sleutel = bevinding and b.gelezen is null;
  perform set_config('toeslagbuddy.controleur', '', true);
  perform private.log('bevinding_gelezen', null, left(bevinding, 60));
  return public.beheer_controle();
end $$;

alter table agents.besluitlog enable row level security;
alter table private.bevindingen enable row level security;
alter table private.controle_run enable row level security;
revoke all on agents.besluitlog, private.bevindingen, private.controle_run from public, anon, authenticated, service_role;
revoke all on function agents.post_bewijs(), agents.besluitlog_vast(), private.bevinding_vast(), private.controles(), private.controleur() from public, anon, authenticated, service_role;
revoke all on function public.beheer_controle(), public.beheer_bevinding_gelezen(text) from public, anon, authenticated, service_role;
grant execute on function public.beheer_controle(), public.beheer_bevinding_gelezen(text) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('toeslagbuddy-controleur', '53 * * * *', 'select private.controleur()');
  end if;
end $$;
