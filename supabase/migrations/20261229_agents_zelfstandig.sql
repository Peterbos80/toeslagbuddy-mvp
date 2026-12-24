-- Agentorganisatie, tweede fase (docs/agents-audit.md): zelf starten zonder GitHub, uitval
-- melden, reservekopie, gebruik van de rekenhulp op andere websites, kansenlijst, geschiedenis
-- van de trechter en versies van het geheugen. Alleen toevoegingen: de vorige code blijft werken.

-- ── Leads: koopintentie en geschiedenis ─────────────────────────────
-- 0 = onbekend; 60 = zoekt aantoonbaar iets als dit (aanbesteding); 80 = gebruikt de rekenhulp; 90 = vroeg er zelf om
alter table agents.leads add column if not exists koopintentie smallint not null default 0 check (koopintentie between 0 and 100);

-- Elke stap in de trechter wordt vastgelegd, ook als een agent hem zet. De eigenaar legt
-- zijn eigen stappen vast (met notitie) in beheer_lead_zetten; die tellen we niet dubbel.
create or replace function agents.lead_overgang() returns trigger
language plpgsql set search_path = '' as $$
begin
  if auth.uid() is not null or current_setting('agents.terugzetten', true) = 'ja' then return null; end if;
  if tg_op = 'INSERT' then
    if new.status <> 'nieuw' then insert into agents.lead_log (lead, naar, door) values (new.id, new.status, 'agent'); end if;
  elsif new.status is distinct from old.status then
    insert into agents.lead_log (lead, van, naar, door) values (new.id, old.status, new.status, 'agent');
  end if;
  return null;
end $$;
drop trigger if exists lead_overgang on agents.leads;
create trigger lead_overgang after insert or update of status on agents.leads for each row execute function agents.lead_overgang();

-- Volgorde van de fasen; 0 = afgevallen (hoe ver iemand kwam staat in lead_log)
create or replace function agents.rang(p_status text) returns integer
language sql immutable set search_path = '' as $$
  select coalesce(array_position(array['nieuw', 'gekwalificeerd', 'benaderd', 'interesse', 'demo', 'pilot', 'klant'], p_status), 0)
$$;

-- Verwijderverzoek: alles weg, ook uit de reservekopieën, en het register zet de organisatie
-- er niet opnieuw in. We bewaren alleen een onleesbare afdruk (sha256) van het webadres.
create table if not exists agents.nooit (
  afdruk text primary key,
  op timestamptz not null default now()
);
create or replace function agents.lead_mag() returns trigger
language plpgsql set search_path = '' as $$
begin
  if exists (select 1 from agents.nooit n where n.afdruk = encode(sha256(convert_to(lower(new.sleutel), 'UTF8')), 'hex')) then return null; end if;
  return new;
end $$;
drop trigger if exists lead_mag on agents.leads;
create trigger lead_mag before insert on agents.leads for each row execute function agents.lead_mag();

-- leads_opslaan: koopintentie erbij (nooit lager door een nieuwe ronde)
create or replace function agents.leads_opslaan(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  n_nieuw integer;
  n_totaal integer;
begin
  select count(distinct x.sleutel) into n_totaal from jsonb_to_recordset(p) as x(sleutel text);
  select n_totaal - count(*) into n_nieuw from agents.leads l where l.sleutel in (select x.sleutel from jsonb_to_recordset(p) as x(sleutel text));
  insert into agents.leads as l (sleutel, soort, organisatie, website, segment, contactroute, behoefte, productfit, omvang, waarde_per_jaar, waarde_soort, score, status, toestemming, kanaal, voorstel, bron, vervolgactie, bericht, kenmerken, onderzocht, koopintentie)
  select distinct on (x.sleutel) x.sleutel, coalesce(x.soort, 'klant'), x.organisatie, x.website, x.segment, x.contactroute, x.behoefte, x.productfit, x.omvang, x.waarde_per_jaar, coalesce(x.waarde_soort, 'aanname'), coalesce(x.score, 0), coalesce(x.status, 'nieuw'), coalesce(x.toestemming, 'geen'), coalesce(x.kanaal, 'onderzoek'), x.voorstel, x.bron, x.vervolgactie, x.bericht, coalesce(x.kenmerken, '{}'), x.onderzocht, coalesce(x.koopintentie, 0)
  from jsonb_to_recordset(p) as x(sleutel text, soort text, organisatie text, website text, segment text, contactroute text, behoefte text, productfit smallint, omvang numeric, waarde_per_jaar numeric, waarde_soort text, score smallint, status text, toestemming text, kanaal text, voorstel text, bron text, vervolgactie text, bericht uuid, kenmerken jsonb, onderzocht timestamptz, koopintentie smallint)
  on conflict (sleutel) do update set
    organisatie = case when l.kanaal = 'rekenhulp' and excluded.kanaal <> 'rekenhulp' then excluded.organisatie when excluded.kanaal = 'rekenhulp' then l.organisatie else excluded.organisatie end,
    website = coalesce(excluded.website, l.website),
    contactroute = coalesce(excluded.contactroute, l.contactroute),
    behoefte = coalesce(excluded.behoefte, l.behoefte),
    productfit = coalesce(excluded.productfit, l.productfit),
    omvang = coalesce(excluded.omvang, l.omvang),
    waarde_per_jaar = coalesce(excluded.waarde_per_jaar, l.waarde_per_jaar),
    score = case when excluded.score > 0 then excluded.score else l.score end,
    status = case
      -- Wie de rekenhulp aantoonbaar gebruikt, doet mee, wat er ook in de lijst stond
      when excluded.status = 'pilot' and agents.rang(l.status) between 1 and 5 then 'pilot'
      when l.status = 'nieuw' or (l.status = 'gekwalificeerd' and excluded.status not in ('nieuw')) or (l.status = 'benaderd' and excluded.status = 'interesse') then
        case when excluded.status = 'nieuw' then l.status else excluded.status end
      else l.status end,
    toestemming = case when l.toestemming = 'uitgeschreven' or excluded.toestemming = 'geen' then l.toestemming else excluded.toestemming end,
    voorstel = coalesce(excluded.voorstel, l.voorstel),
    vervolgactie = coalesce(excluded.vervolgactie, l.vervolgactie),
    bericht = coalesce(excluded.bericht, l.bericht),
    kenmerken = l.kenmerken || excluded.kenmerken,
    onderzocht = coalesce(excluded.onderzocht, l.onderzocht),
    koopintentie = greatest(l.koopintentie, excluded.koopintentie),
    gewijzigd = now();
  return jsonb_build_object('nieuw', n_nieuw, 'bijgewerkt', n_totaal - n_nieuw);
end $$;

-- ── Kansenlijst van Market Intelligence ─────────────────────────────
create table if not exists agents.kansen (
  id bigint generated always as identity primary key,
  sleutel text not null unique check (char_length(sleutel) between 3 and 200),
  soort text not null check (soort in ('doelgroep', 'aanbesteding', 'zoekvraag', 'partner', 'product')),
  titel text not null check (char_length(titel) between 3 and 200),
  onderbouwing text not null check (char_length(onderbouwing) between 3 and 1000),
  bron text not null check (char_length(bron) between 3 and 400),
  klantwaarde numeric check (klantwaarde >= 0),
  waarde_soort text not null default 'aanname' check (waarde_soort in ('meting', 'aanname', 'hypothese')),
  haalbaarheid numeric not null default 0.5 check (haalbaarheid between 0 and 1),
  concurrentie text check (char_length(concurrentie) <= 300),
  vervolgstap text not null check (char_length(vervolgstap) between 3 and 300),
  score numeric not null default 0,
  status text not null default 'nieuw' check (status in ('nieuw', 'actief', 'gewonnen', 'afgevallen')),
  kenmerken jsonb not null default '{}',
  gevonden timestamptz not null default now(),
  gezien timestamptz not null default now()
);
create or replace function agents.kansen_opslaan(p jsonb) returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  with x as (
    select * from jsonb_to_recordset(p) as x(sleutel text, soort text, titel text, onderbouwing text, bron text, klantwaarde numeric, waarde_soort text, haalbaarheid numeric, concurrentie text, vervolgstap text, score numeric, kenmerken jsonb)
  ), nieuw as (
    insert into agents.kansen as k (sleutel, soort, titel, onderbouwing, bron, klantwaarde, waarde_soort, haalbaarheid, concurrentie, vervolgstap, score, kenmerken)
    select distinct on (x.sleutel) x.sleutel, x.soort, x.titel, x.onderbouwing, x.bron, x.klantwaarde, coalesce(x.waarde_soort, 'aanname'), coalesce(x.haalbaarheid, 0.5), x.concurrentie, x.vervolgstap, coalesce(x.score, 0), coalesce(x.kenmerken, '{}') from x
    on conflict (sleutel) do update set titel = excluded.titel, onderbouwing = excluded.onderbouwing, bron = excluded.bron, klantwaarde = excluded.klantwaarde, waarde_soort = excluded.waarde_soort,
      haalbaarheid = excluded.haalbaarheid, concurrentie = excluded.concurrentie, vervolgstap = excluded.vervolgstap, score = excluded.score, kenmerken = k.kenmerken || excluded.kenmerken, gezien = now()
    returning (xmax = 0) as is_nieuw
  )
  select count(*) filter (where is_nieuw) into n from nieuw;
  return n;
end $$;

-- ── Geheugen met versies en herkomst ────────────────────────────────
create table if not exists agents.geheugen_versies (
  id bigint generated always as identity primary key,
  sleutel text not null,
  waarde jsonb not null,
  door text not null default 'onbekend',
  op timestamptz not null default now()
);
create index if not exists agents_versies on agents.geheugen_versies (sleutel, id desc);
create or replace function agents.geheugen_bewaren() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.sleutel in ('slot', 'ritmes', 'hartslag', 'pauze') or (tg_op = 'UPDATE' and new.waarde is not distinct from old.waarde) then return null; end if;
  insert into agents.geheugen_versies (sleutel, waarde, door) values (new.sleutel, new.waarde, coalesce(nullif(current_setting('agents.door', true), ''), 'onbekend'));
  delete from agents.geheugen_versies v where v.sleutel = new.sleutel and v.id <= (select x.id from agents.geheugen_versies x where x.sleutel = new.sleutel order by x.id desc offset 30 limit 1);
  return null;
end $$;
drop trigger if exists geheugen_bewaren on agents.geheugen;
create trigger geheugen_bewaren after insert or update on agents.geheugen for each row execute function agents.geheugen_bewaren();

create or replace function agents.onthoud(p_sleutel text, p_waarde jsonb, p_door text) returns void
language plpgsql set search_path = '' as $$
begin
  perform set_config('agents.door', p_door, true);
  perform agents.onthoud(p_sleutel, p_waarde);
end $$;

-- ── Hartslag, wekken en uitval ──────────────────────────────────────
create or replace function agents.hartslag(p_wie text) returns void
language sql set search_path = '' as $$
  insert into agents.geheugen as g (sleutel, waarde) values ('hartslag', jsonb_build_object(p_wie, now()))
  on conflict (sleutel) do update set waarde = g.waarde || excluded.waarde, bijgewerkt = now()
$$;

-- Start de agents in de Edge Function (zelfde orkestrator als in GitHub, alleen het lichte werk)
create or replace function private.agents_wekken(p_reden text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_url text := (select i.waarde from private.instellingen i where i.sleutel = 'agents_url');
  v_geheim text := (select i.waarde from private.instellingen i where i.sleutel = 'webhook_geheim');
begin
  if v_url is null or v_geheim is null or to_regnamespace('net') is null then return false; end if;
  execute 'select net.http_post(url := $1, body := $2, headers := $3, timeout_milliseconds := 10000)'
    using v_url, jsonb_build_object('reden', p_reden), jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_geheim);
  return true;
exception when others then
  raise warning 'agents niet gewekt: %', sqlerrm;
  return false;
end $$;

-- Een aanvraag van een organisatie wacht niet op de klok
create or replace function private.bij_aanvraag() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform private.agents_wekken('aanvraag');
  return null;
end $$;
drop trigger if exists agents_bij_aanvraag on public.berichten;
create trigger agents_bij_aanvraag after insert on public.berichten for each row
  when (new.soort like '%pilot%' or new.soort like '%organisatie%' or new.soort like '%zakelijk%') execute function private.bij_aanvraag();

create table if not exists private.agents_storing (
  id boolean primary key default true check (id),
  sinds timestamptz,
  waarom text
);
insert into private.agents_storing (id) values (true) on conflict do nothing;
alter table private.agents_storing enable row level security;
revoke all on private.agents_storing from public, anon, authenticated;

create or replace function private.agents_wacht() returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_slag jsonb := (select g.waarde from agents.geheugen g where g.sleutel = 'hartslag');
  v_waarom text;
  v_sinds timestamptz;
begin
  if v_slag is null then return 'nog niet gestart'; end if;
  v_waarom := case
    when (v_slag ->> 'database')::timestamptz < now() - interval '4 hours' then 'De agents hebben al meer dan vier uur niet gewerkt.'
    when (v_slag ->> 'github')::timestamptz < now() - interval '48 hours' then 'Het zware werk in GitHub (registers en websites lezen) is al twee dagen niet gestart.'
    when exists (select 1 from agents.taken t where t.status = 'open' and t.uitvoerder = 'automaat' and t.niet_voor < now() - interval '4 days') then 'Er ligt werk van de agents langer dan vier dagen stil.'
  end;
  select s.sinds into v_sinds from private.agents_storing s;
  if v_waarom is not null and v_sinds is null then
    update private.agents_storing set sinds = now(), waarom = v_waarom;
    perform private.storing_melden('De agents staan stil', v_waarom || ' De site zelf werkt gewoon. De dagelijkse werksessie kijkt ernaar; je hoeft niets te doen. Je krijgt bericht als het weer loopt.');
    return 'storing';
  elsif v_waarom is null and v_sinds is not null then
    update private.agents_storing set sinds = null, waarom = null;
    perform private.storing_melden('De agents werken weer', 'Alle agents zijn weer aan het werk.');
    return 'hersteld';
  end if;
  return case when v_waarom is null then 'goed' else 'storing' end;
end $$;

-- ── Reservekopie: veertien dagen, elke nacht ────────────────────────
create table if not exists agents.kopieen (
  dag date primary key,
  inhoud jsonb not null,
  gemaakt timestamptz not null default now()
);
create or replace function agents.kopie_maken() returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  insert into agents.kopieen (dag, inhoud) select current_date, jsonb_build_object(
    'leads', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.leads x),
    'lead_log', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.lead_log x),
    'mails', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.mails x),
    'metingen', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.metingen x),
    'kansen', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.kansen x),
    'besluiten', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.besluiten x),
    'rapporten', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.rapporten x),
    'geheugen', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from agents.geheugen x where x.sleutel not in ('slot', 'hartslag')))
  on conflict (dag) do update set inhoud = excluded.inhoud, gemaakt = now();
  delete from agents.kopieen where dag <= current_date - 14;
  select jsonb_array_length(k.inhoud -> 'leads') into n from agents.kopieen k where k.dag = current_date;
  return n;
end $$;

-- Terugzetten vult aan wat ontbreekt. Met p_alles gaat de stand van die dag vóór de huidige;
-- wie zich intussen afmeldde of liet wissen, blijft afgemeld en gewist.
create or replace function agents.kopie_terugzetten(p_dag date, p_alles boolean default false) returns jsonb
language plpgsql set search_path = '' as $$
declare
  v jsonb := (select k.inhoud from agents.kopieen k where k.dag = p_dag);
  v_af text[] := (select coalesce(array_agg(l.sleutel), '{}') from agents.leads l where l.toestemming = 'uitgeschreven');
begin
  if v is null then raise exception 'geen kopie van %', p_dag; end if;
  perform set_config('agents.terugzetten', 'ja', true);
  if p_alles then
    delete from agents.leads;
    delete from agents.kansen;
    delete from agents.geheugen where sleutel not in ('slot', 'hartslag');
  end if;
  insert into agents.leads overriding system value select (jsonb_populate_record(null::agents.leads, x || case when exists (select 1 from public.berichten b where b.id = (x ->> 'bericht')::uuid) then '{}'::jsonb else '{"bericht": null}'::jsonb end)).* from jsonb_array_elements(v -> 'leads') x on conflict do nothing;
  update agents.leads set toestemming = 'uitgeschreven', status = 'afgevallen', mailadres = null where sleutel = any (v_af);
  delete from agents.lead_log g where p_alles or g.lead not in (select l.id from agents.leads l);
  insert into agents.lead_log overriding system value select r.* from jsonb_populate_recordset(null::agents.lead_log, v -> 'lead_log') r where r.lead in (select l.id from agents.leads l) on conflict do nothing;
  insert into agents.mails select r.* from jsonb_populate_recordset(null::agents.mails, v -> 'mails') r where r.lead in (select l.id from agents.leads l) on conflict do nothing;
  insert into agents.metingen select r.* from jsonb_populate_recordset(null::agents.metingen, v -> 'metingen') r on conflict do nothing;
  insert into agents.kansen overriding system value select r.* from jsonb_populate_recordset(null::agents.kansen, v -> 'kansen') r on conflict do nothing;
  insert into agents.besluiten overriding system value select r.* from jsonb_populate_recordset(null::agents.besluiten, v -> 'besluiten') r on conflict do nothing;
  insert into agents.rapporten select r.* from jsonb_populate_recordset(null::agents.rapporten, v -> 'rapporten') r on conflict do nothing;
  insert into agents.geheugen select r.* from jsonb_populate_recordset(null::agents.geheugen, v -> 'geheugen') r on conflict do nothing;
  perform setval(pg_get_serial_sequence('agents.leads', 'id'), greatest((select max(id) from agents.leads), 1));
  perform setval(pg_get_serial_sequence('agents.lead_log', 'id'), greatest((select max(id) from agents.lead_log), 1));
  perform setval(pg_get_serial_sequence('agents.kansen', 'id'), greatest((select max(id) from agents.kansen), 1));
  perform setval(pg_get_serial_sequence('agents.besluiten', 'id'), greatest((select max(id) from agents.besluiten), 1));
  perform set_config('agents.terugzetten', '', true);
  return jsonb_build_object('leads', (select count(*) from agents.leads), 'geheugen', (select count(*) from agents.geheugen));
end $$;

create or replace function agents.wissen(p_sleutel text) returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  insert into agents.nooit (afdruk) values (encode(sha256(convert_to(lower(p_sleutel), 'UTF8')), 'hex')) on conflict do nothing;
  delete from agents.leads where sleutel = p_sleutel;
  get diagnostics n = row_count;
  update agents.kopieen k set inhoud = jsonb_set(k.inhoud, '{leads}', (select coalesce(jsonb_agg(x), '[]') from jsonb_array_elements(k.inhoud -> 'leads') x where x ->> 'sleutel' <> p_sleutel));
  return n;
end $$;

-- ── Gebruik van de rekenhulp op andere websites ─────────────────────
-- Alleen het domein van de website waar de rekenhulp op staat en hoe vaak hij is geopend of
-- gebruikt. Niets over de bezoeker, en het telt niet mee als bezoek aan onze eigen site.
alter table agents.teller drop constraint if exists teller_soort_check;
alter table agents.teller add constraint teller_soort_check check (soort in ('pagina', 'bron', 'apparaat', 'gebeurtenis', 'gebruik'));

create or replace function public.tel_bezoek(d jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_pagina text := d ->> 'p';
  v_bron text := d ->> 'b';
  v_gebeurtenis text := d ->> 'e';
begin
  if v_pagina is null or v_pagina !~ '^/[a-z0-9/-]{0,90}$' or not private.tel('teller:globaal', 30000) then
    return;
  end if;
  if v_pagina like '/widget/%/' then
    if v_bron ~ '^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$' and char_length(v_bron) <= 80 then
      perform agents.tel_op('gebruik', v_bron, v_pagina || case when v_gebeurtenis = 'berekend' then 'berekend/' else '' end);
    end if;
    return;
  end if;
  if v_gebeurtenis is not null then
    if v_gebeurtenis ~ '^[a-z0-9][a-z0-9/-]{1,98}$' then
      perform agents.tel_op('gebeurtenis', v_gebeurtenis, v_pagina);
    end if;
    return;
  end if;
  perform agents.tel_op('pagina', v_pagina, '');
  if v_bron ~ '^[a-z0-9][a-z0-9.-]{1,60}$' then
    perform agents.tel_op('bron', v_bron, v_pagina);
    perform agents.tel_op('apparaat', case when d ->> 'a' = 'm' then 'mobiel' else 'computer' end, '');
  end if;
end $$;

-- ── Beheer: één overzicht van de hele organisatie ───────────────────
create or replace function public.beheer_agents() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v_dag date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  perform private.vereis_beheerder();
  return jsonb_build_object(
    'rapport', (select jsonb_build_object('week', r.week, 'tekst', r.tekst, 'gemaakt', r.gemaakt) from agents.rapporten r order by r.week desc limit 1),
    'bezoek', (select jsonb_build_object(
      'sinds', min(t.dag),
      'vandaag', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag = v_dag), 0),
      'gisteren', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag = v_dag - 1), 0),
      'week', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag > v_dag - 7), 0),
      'maand', coalesce(sum(t.aantal) filter (where t.soort = 'bron' and t.dag > v_dag - 30), 0),
      'partnerkliks', coalesce(sum(t.aantal) filter (where t.soort = 'gebeurtenis' and t.naam like 'partner-%' and t.dag > v_dag - 30), 0),
      'paginas', coalesce((select jsonb_agg(to_jsonb(p)) from (select naam, sum(aantal) as n from agents.teller where soort = 'pagina' and dag > v_dag - 30 group by naam order by n desc, naam limit 10) p), '[]'),
      'bronnen', coalesce((select jsonb_agg(to_jsonb(p)) from (select naam, sum(aantal) as n from agents.teller where soort = 'bron' and dag > v_dag - 30 group by naam order by n desc, naam limit 10) p), '[]')) from agents.teller t),
    'besluiten', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'vraag', b.vraag, 'toelichting', b.toelichting, 'gevraagd', b.gevraagd) order by b.id) from agents.besluiten b where b.antwoord is null or b.antwoord = 'later'), '[]'),
    'leads', coalesce((select jsonb_agg(to_jsonb(x)) from (
      select l.id, l.organisatie, l.website, l.segment, l.contactroute, l.behoefte, l.score, l.koopintentie, l.waarde_per_jaar, l.status, l.toestemming, l.vervolgactie, (select count(*) from agents.mails m where m.lead = l.id and m.status = 'verstuurd') as mails, l.voorstel, l.bron, l.gewijzigd
      from agents.leads l where l.status <> 'afgevallen'
      order by array_position(array['interesse', 'demo', 'pilot', 'benaderd', 'klant', 'gekwalificeerd', 'nieuw'], l.status), l.koopintentie desc, l.score desc, l.id limit 60) x), '[]'),
    'aantallen', coalesce((select jsonb_object_agg(s.status, s.n) from (select status, count(*) n from agents.leads group by status) s), '{}'),
    'stand', jsonb_build_object(
      'hartslag', (select g.waarde from agents.geheugen g where g.sleutel = 'hartslag'),
      'storing', (select jsonb_build_object('sinds', s.sinds, 'waarom', s.waarom) from private.agents_storing s where s.sinds is not null),
      'kopie', (select max(k.gemaakt) from agents.kopieen k),
      'trechter', (select g.waarde from agents.geheugen g where g.sleutel = 'trechter'),
      'omzet', (select g.waarde from agents.geheugen g where g.sleutel = 'omzet'),
      'strategie', (select g.waarde from agents.geheugen g where g.sleutel = 'strategie'),
      'kwaliteit', (select g.waarde from agents.geheugen g where g.sleutel = 'kwaliteit'),
      'limieten', (select g.waarde from agents.geheugen g where g.sleutel = 'pauze'),
      'experimenten', (select g.waarde from agents.geheugen g where g.sleutel = 'experimenten'),
      'kansen', coalesce((select jsonb_agg(to_jsonb(x)) from (select k.titel, k.soort, k.onderbouwing, k.bron, k.klantwaarde, k.waarde_soort, k.vervolgstap, k.score from agents.kansen k where k.status in ('nieuw', 'actief') order by k.score desc, k.id limit 8) x), '[]'),
      'lopend', coalesce((select jsonb_agg(to_jsonb(x)) from (select coalesce(t.invoer ->> 'titel', t.soort) as wat, t.agent, t.uitvoerder, t.status, t.deadline from agents.taken t where t.status in ('open', 'bezig') order by t.status, t.prioriteit desc, t.id limit 12) x), '[]'),
      'gedaan', coalesce((select jsonb_agg(to_jsonb(x)) from (select l.agent, l.tekst, l.op, l.niveau from agents.logboek l where l.tekst !~ '^(Geen nieuwe aanvragen|Niemand is aan de beurt)' order by l.id desc limit 12) x), '[]')),
    'verbeteren', jsonb_build_object(
      'functies', (select g.waarde from agents.geheugen g where g.sleutel = 'functies'),
      'lus', (select g.waarde from agents.geheugen g where g.sleutel = 'lus'),
      'effecten', coalesce((select jsonb_agg(e.x order by e.n desc) from (select x, n from agents.geheugen g, jsonb_array_elements(g.waarde) with ordinality t (x, n) where g.sleutel = 'effecten' order by n desc limit 12) e), '[]'),
      'bezig', coalesce((select jsonb_agg(jsonb_build_object('titel', t.invoer->>'titel', 'reden', t.invoer->>'reden') order by t.prioriteit desc, t.id) from agents.taken t where t.agent = 'product' and t.uitvoerder = 'claude' and t.status = 'open'), '[]')),
    'agents', coalesce((select jsonb_agg(to_jsonb(a) order by a.agent) from (
      select t.agent, count(*) filter (where t.status = 'klaar' and t.afgerond > now() - interval '7 days') as klaar,
        count(*) filter (where t.status = 'mislukt' and t.afgerond > now() - interval '7 days') as mislukt,
        count(*) filter (where t.status = 'open') as open, max(t.afgerond) as laatst
      from agents.taken t group by t.agent) a), '[]'));
end $$;

create or replace function public.beheer_lead_wissen(lead bigint) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_sleutel text;
begin
  perform private.vereis_beheerder();
  select l.sleutel into v_sleutel from agents.leads l where l.id = lead;
  if v_sleutel is null then raise exception 'niet_gevonden' using errcode = 'P0002'; end if;
  perform agents.wissen(v_sleutel);
  perform private.log('lead_gewist', null, lead::text);
  return public.beheer_agents();
end $$;

-- Belbriefjes gaan voortaan alleen naar rechtspersonen: de oude opnieuw laten maken
update agents.leads set voorstel = null where soort = 'klant' and status = 'gekwalificeerd';

-- ── Bewaartermijnen, rechten en klok ────────────────────────────────
create or replace function agents.opruimen() returns void
language plpgsql set search_path = '' as $$
begin
  delete from agents.logboek where op < now() - interval '60 days';
  delete from agents.teller where dag < current_date - 400;
  -- Het uurwerk van Sales levert veel lege regels op: die hoeven niet lang te blijven
  delete from agents.taken where status = 'klaar' and soort in ('verkoop.aanvragen', 'verkoop.mailen') and coalesce((resultaat ->> 'nieuw')::numeric, 0) = 0 and afgerond < now() - interval '14 days';
  delete from agents.taken where status in ('klaar', 'mislukt', 'vervallen') and coalesce(afgerond, aangemaakt) < now() - interval '180 days';
  update agents.taken set status = 'vervallen', afgerond = now() where status = 'open' and uitvoerder = 'claude' and aangemaakt < now() - interval '60 days';
  delete from agents.geheugen_versies where op < now() - interval '400 days';
  delete from agents.kansen where status in ('nieuw', 'afgevallen') and gezien < now() - interval '1 year';
  -- Nooit iets mee gedaan en een jaar niet meer onderzocht: weg
  delete from agents.leads where status in ('nieuw', 'afgevallen') and toestemming <> 'uitgeschreven' and coalesce(onderzocht, aangemaakt) < now() - interval '1 year';
end $$;

do $$
declare
  t text;
  f text;
begin
  foreach t in array array['kansen', 'geheugen_versies', 'kopieen', 'nooit'] loop
    execute format('alter table agents.%I enable row level security', t);
    execute format('revoke all on agents.%I from public, anon, authenticated, service_role', t);
  end loop;
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'agents' loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end $$;
revoke all on function private.agents_wekken(text), private.bij_aanvraag(), private.agents_wacht() from public, anon, authenticated;
revoke all on function public.beheer_lead_wissen(bigint) from public, anon, authenticated, service_role;
grant execute on function public.beheer_lead_wissen(bigint) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('toeslagbuddy-agents-werk', '7 * * * *', 'select private.agents_wekken(''klok'')');
    perform cron.schedule('toeslagbuddy-agents-wacht', '41 * * * *', 'select private.agents_wacht()');
    perform cron.schedule('toeslagbuddy-agents-kopie', '47 2 * * *', 'select agents.kopie_maken()');
  end if;
end $$;
