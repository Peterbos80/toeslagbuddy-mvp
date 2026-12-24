-- De AI-agentorganisatie (docs/agents.md): taken, leads, metingen, rapporten en besluiten.
--
-- De broncode en de logs van ToeslagBuddy zijn openbaar. Alles wat over organisaties,
-- omzet of aanvragen gaat staat daarom alleen hier, in een eigen schema waar de site
-- niet bij kan. De agents werken via de beheer-API van Supabase (GitHub Actions); de
-- eigenaar ziet en beslist via /beheer/ (inloggen met code én authenticator-app).
--
-- Van organisaties bewaren we alleen zakelijke, openbare gegevens: naam, website en de
-- contactpagina. Geen namen van medewerkers, geen persoonlijke e-mailadressen.
-- Een mailadres staat er alleen als de organisatie zelf toestemming gaf.
create schema if not exists agents;
revoke all on schema agents from public;

-- Taakadministratie: elke opdracht van elke agent
create table if not exists agents.taken (
  id bigint generated always as identity primary key,
  sleutel text not null check (char_length(sleutel) between 1 and 200),
  soort text not null check (soort ~ '^[a-z]+\.[a-z-]+$'),
  agent text not null check (agent ~ '^[a-z]{3,20}$'),
  van text not null default 'orkestrator' check (van ~ '^[a-z]{3,20}$'),
  uitvoerder text not null default 'automaat' check (uitvoerder in ('automaat', 'claude', 'eigenaar')),
  invoer jsonb not null default '{}',
  status text not null default 'open' check (status in ('open', 'bezig', 'klaar', 'mislukt', 'vervallen')),
  prioriteit numeric not null default 0,
  deadline date,
  niet_voor timestamptz not null default now(),
  pogingen integer not null default 0,
  resultaat jsonb,
  bronnen jsonb not null default '[]',
  fout text,
  aangemaakt timestamptz not null default now(),
  gestart timestamptz,
  afgerond timestamptz
);
-- Hetzelfde werk kan maar één keer openstaan: twee agents doen nooit dubbel werk
create unique index if not exists agents_taken_open on agents.taken (sleutel) where status in ('open', 'bezig');
create index if not exists agents_taken_soort on agents.taken (soort, afgerond desc);

-- Geheugen van de orkestrator (ritme per taak, geleerde gewichten, marktsegmenten)
create table if not exists agents.geheugen (
  sleutel text primary key,
  waarde jsonb not null,
  bijgewerkt timestamptz not null default now()
);

create table if not exists agents.leads (
  id bigint generated always as identity primary key,
  sleutel text not null unique, -- domein van de website: elke organisatie één keer
  soort text not null default 'klant' check (soort in ('klant', 'partner')),
  organisatie text not null check (char_length(organisatie) between 2 and 200),
  website text check (website ~ '^https?://' and char_length(website) <= 300),
  segment text not null check (segment ~ '^[a-z-]{2,40}$'),
  contactroute text check (contactroute ~ '^https?://' and char_length(contactroute) <= 400),
  behoefte text check (char_length(behoefte) <= 500),
  productfit smallint check (productfit between 0 and 100),
  omvang numeric,
  waarde_per_jaar numeric check (waarde_per_jaar >= 0),
  waarde_soort text not null default 'aanname' check (waarde_soort in ('meting', 'aanname', 'hypothese')),
  score smallint not null default 0 check (score between 0 and 100),
  status text not null default 'nieuw' check (status in ('nieuw', 'gekwalificeerd', 'benaderd', 'interesse', 'demo', 'pilot', 'klant', 'afgevallen')),
  toestemming text not null default 'geen' check (toestemming in ('geen', 'zelf_contact', 'gegeven', 'uitgeschreven')),
  kanaal text not null default 'onderzoek' check (kanaal ~ '^[a-z-]{2,40}$'),
  bezwaar text check (char_length(bezwaar) <= 300),
  voorstel text check (char_length(voorstel) <= 6000),
  bron text not null check (char_length(bron) between 3 and 400),
  vervolgactie text check (char_length(vervolgactie) <= 300),
  bericht uuid references public.berichten (id) on delete set null,
  -- Mailen mag alleen met toestemming (Telecommunicatiewet 11.7): wanneer en hoe gegeven
  mailadres text check (mailadres ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(mailadres) <= 254),
  toestemming_op timestamptz,
  toestemming_bewijs text check (char_length(toestemming_bewijs) <= 200),
  afmeldcode uuid not null default gen_random_uuid() unique,
  kenmerken jsonb not null default '{}',
  aangemaakt timestamptz not null default now(),
  onderzocht timestamptz,
  gewijzigd timestamptz not null default now()
);
create index if not exists agents_leads_lijst on agents.leads (segment, status, score desc);

create table if not exists agents.lead_log (
  id bigint generated always as identity primary key,
  lead bigint not null references agents.leads (id) on delete cascade,
  van text,
  naar text not null,
  notitie text check (char_length(notitie) <= 300),
  door text not null default 'agent',
  op timestamptz not null default now()
);

-- Verstuurde mails: elke stap hoogstens één keer per organisatie
create table if not exists agents.mails (
  lead bigint not null references agents.leads (id) on delete cascade,
  stap smallint not null check (stap between 1 and 3),
  status text not null default 'bezig' check (status in ('bezig', 'verstuurd')),
  op timestamptz not null default now(),
  primary key (lead, stap)
);

-- Eén waarde per dag, maat en kanaal. soort: meting (geteld), aanname of hypothese.
create table if not exists agents.metingen (
  dag date not null,
  maat text not null check (maat ~ '^[a-z0-9_]{2,60}$'),
  kanaal text not null default 'totaal' check (char_length(kanaal) between 1 and 80),
  waarde numeric not null,
  soort text not null default 'meting' check (soort in ('meting', 'aanname', 'hypothese')),
  bron text not null,
  primary key (dag, maat, kanaal)
);

create table if not exists agents.logboek (
  id bigint generated always as identity primary key,
  op timestamptz not null default now(),
  agent text not null,
  taak bigint,
  niveau text not null default 'info' check (niveau in ('info', 'let-op', 'fout')),
  tekst text not null check (char_length(tekst) <= 1000),
  ms integer
);
create index if not exists agents_logboek_op on agents.logboek (op desc);

create table if not exists agents.rapporten (
  week text primary key check (week ~ '^\d{4}-W\d{2}$'),
  inhoud jsonb not null,
  tekst text not null,
  gemaild boolean not null default false,
  gemaakt timestamptz not null default now()
);

-- Beslissingen die alleen de eigenaar mag nemen
create table if not exists agents.besluiten (
  id bigint generated always as identity primary key,
  sleutel text not null unique,
  vraag text not null check (char_length(vraag) between 5 and 400),
  toelichting text check (char_length(toelichting) <= 1500),
  soort text not null check (soort ~ '^[a-z-]{2,40}$'),
  invoer jsonb not null default '{}',
  antwoord text check (antwoord in ('ja', 'nee', 'later')),
  gevraagd timestamptz not null default now(),
  beantwoord timestamptz,
  verwerkt timestamptz
);

do $$
declare
  t text;
begin
  foreach t in array array['taken', 'geheugen', 'leads', 'lead_log', 'mails', 'metingen', 'logboek', 'rapporten', 'besluiten'] loop
    execute format('alter table agents.%I enable row level security', t);
    execute format('revoke all on agents.%I from public, anon, authenticated, service_role', t);
  end loop;
end $$;

-- ── Functies voor de agents (alleen de eigenaar van de database) ───────────

-- Taken toevoegen; bestaat hetzelfde werk al, dan alleen de prioriteit bijwerken.
create or replace function agents.taken_toevoegen(p jsonb) returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  insert into agents.taken (sleutel, soort, agent, van, uitvoerder, invoer, prioriteit, deadline, niet_voor)
  select x.sleutel, x.soort, x.agent, coalesce(x.van, 'orkestrator'), coalesce(x.uitvoerder, 'automaat'), coalesce(x.invoer, '{}'), coalesce(x.prioriteit, 0), x.deadline, coalesce(x.niet_voor, now())
  from jsonb_to_recordset(p) as x(sleutel text, soort text, agent text, van text, uitvoerder text, invoer jsonb, prioriteit numeric, deadline date, niet_voor timestamptz)
  on conflict (sleutel) where status in ('open', 'bezig') do nothing;
  get diagnostics n = row_count;
  update agents.taken t set prioriteit = x.prioriteit, invoer = coalesce(x.invoer, t.invoer)
  from jsonb_to_recordset(p) as x(sleutel text, invoer jsonb, prioriteit numeric)
  where t.sleutel = x.sleutel and t.status = 'open' and x.prioriteit is not null;
  return n;
end $$;

-- Eén taak pakken: hoogste prioriteit eerst, nooit twee keer dezelfde
create or replace function agents.taak_pakken(p_overslaan text[] default '{}') returns setof agents.taken
language sql set search_path = '' as $$
  update agents.taken set status = 'bezig', gestart = now(), pogingen = pogingen + 1
  where id = (
    select id from agents.taken
    where status = 'open' and uitvoerder = 'automaat' and niet_voor <= now() and not (soort = any (p_overslaan))
    order by prioriteit desc, id limit 1 for update skip locked)
  returning *
$$;

-- Leads opslaan. Nieuwe toevoegen; bestaande aanvullen zonder iets te wissen.
-- Een status gaat nooit vanzelf terug, en 'uitgeschreven' blijft altijd staan.
create or replace function agents.leads_opslaan(p jsonb) returns jsonb
language plpgsql set search_path = '' as $$
declare
  n_nieuw integer;
  n_totaal integer;
begin
  select count(distinct x.sleutel) into n_totaal from jsonb_to_recordset(p) as x(sleutel text);
  select n_totaal - count(*) into n_nieuw from agents.leads l where l.sleutel in (select x.sleutel from jsonb_to_recordset(p) as x(sleutel text));
  insert into agents.leads as l (sleutel, soort, organisatie, website, segment, contactroute, behoefte, productfit, omvang, waarde_per_jaar, waarde_soort, score, status, toestemming, kanaal, voorstel, bron, vervolgactie, bericht, kenmerken, onderzocht)
  select distinct on (x.sleutel) x.sleutel, coalesce(x.soort, 'klant'), x.organisatie, x.website, x.segment, x.contactroute, x.behoefte, x.productfit, x.omvang, x.waarde_per_jaar, coalesce(x.waarde_soort, 'aanname'), coalesce(x.score, 0), coalesce(x.status, 'nieuw'), coalesce(x.toestemming, 'geen'), coalesce(x.kanaal, 'onderzoek'), x.voorstel, x.bron, x.vervolgactie, x.bericht, coalesce(x.kenmerken, '{}'), x.onderzocht
  from jsonb_to_recordset(p) as x(sleutel text, soort text, organisatie text, website text, segment text, contactroute text, behoefte text, productfit smallint, omvang numeric, waarde_per_jaar numeric, waarde_soort text, score smallint, status text, toestemming text, kanaal text, voorstel text, bron text, vervolgactie text, bericht uuid, kenmerken jsonb, onderzocht timestamptz)
  on conflict (sleutel) do update set
    organisatie = excluded.organisatie,
    website = coalesce(excluded.website, l.website),
    contactroute = coalesce(excluded.contactroute, l.contactroute),
    behoefte = coalesce(excluded.behoefte, l.behoefte),
    productfit = coalesce(excluded.productfit, l.productfit),
    omvang = coalesce(excluded.omvang, l.omvang),
    waarde_per_jaar = coalesce(excluded.waarde_per_jaar, l.waarde_per_jaar),
    score = case when excluded.score > 0 then excluded.score else l.score end,
    status = case
      when l.status = 'nieuw' or (l.status = 'gekwalificeerd' and excluded.status not in ('nieuw')) or (l.status = 'benaderd' and excluded.status = 'interesse') then
        case when excluded.status = 'nieuw' then l.status else excluded.status end
      else l.status end,
    toestemming = case when l.toestemming = 'uitgeschreven' or excluded.toestemming = 'geen' then l.toestemming else excluded.toestemming end,
    voorstel = coalesce(excluded.voorstel, l.voorstel),
    vervolgactie = coalesce(excluded.vervolgactie, l.vervolgactie),
    bericht = coalesce(excluded.bericht, l.bericht),
    kenmerken = l.kenmerken || excluded.kenmerken,
    onderzocht = coalesce(excluded.onderzocht, l.onderzocht),
    gewijzigd = now();
  return jsonb_build_object('nieuw', n_nieuw, 'bijgewerkt', n_totaal - n_nieuw);
end $$;

create or replace function agents.meet(p jsonb) returns integer
language plpgsql set search_path = '' as $$
declare
  n integer;
begin
  insert into agents.metingen as m (dag, maat, kanaal, waarde, soort, bron)
  select x.dag, x.maat, coalesce(x.kanaal, 'totaal'), x.waarde, coalesce(x.soort, 'meting'), x.bron
  from jsonb_to_recordset(p) as x(dag date, maat text, kanaal text, waarde numeric, soort text, bron text)
  on conflict (dag, maat, kanaal) do update set waarde = excluded.waarde, soort = excluded.soort, bron = excluded.bron;
  get diagnostics n = row_count;
  return n;
end $$;

create or replace function agents.onthoud(p_sleutel text, p_waarde jsonb) returns void
language sql set search_path = '' as $$
  insert into agents.geheugen (sleutel, waarde) values (p_sleutel, p_waarde)
  on conflict (sleutel) do update set waarde = excluded.waarde, bijgewerkt = now()
$$;

-- Wie krijgt nu een mail? De database bewaakt zelf de grenzen: alleen met toestemming, hoogstens
-- drie mails (meteen, na 4 dagen, na nog 10 dagen), nooit na afmelden, en elke stap één keer.
create or replace function agents.mails_klaarzetten(p_max integer) returns table (lead bigint, stap integer, adres text, organisatie text, segment text, afmeldcode uuid)
language sql set search_path = '' as $$
  with kans as (
    select l.id, lower(coalesce(l.mailadres, b.email)) as adres, l.organisatie, l.segment, l.afmeldcode,
      (select count(*)::int from agents.mails m where m.lead = l.id) + 1 as stap,
      (select max(m.op) from agents.mails m where m.lead = l.id) as vorige
    from agents.leads l left join public.berichten b on b.id = l.bericht
    where l.toestemming in ('zelf_contact', 'gegeven') and l.status in ('interesse', 'demo', 'pilot')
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

-- Afmelden met de link onder elke mail; geldt voor alle aanvragen met hetzelfde adres
create or replace function public.mail_afmelden(code uuid) returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_adres text;
  v_id bigint;
begin
  if code is null or not private.tel('mail-afmelden:globaal', 300) then
    return false;
  end if;
  select l.id, lower(coalesce(l.mailadres, b.email)) into v_id, v_adres from agents.leads l left join public.berichten b on b.id = l.bericht where l.afmeldcode = code;
  if v_id is null then
    return false;
  end if;
  update agents.leads l set toestemming = 'uitgeschreven', status = 'afgevallen', gewijzigd = now()
  where l.id = v_id or (v_adres is not null and (lower(l.mailadres) = v_adres or l.bericht in (select b.id from public.berichten b where lower(b.email) = v_adres)));
  insert into agents.lead_log (lead, naar, notitie, door) values (v_id, 'uitgeschreven', 'Afgemeld via de link in de mail', 'organisatie');
  return true;
end $$;

-- ── Eigen bezoekersteller ────────────────────────────────────────────────
-- Alleen aantallen per dag. Geen cookies, geen IP-adres, geen herkenning van personen.
-- pagina = bekeken; bron = binnengekomen van buiten (is samen het aantal bezoeken).
create table if not exists agents.teller (
  dag date not null,
  soort text not null check (soort in ('pagina', 'bron', 'apparaat', 'gebeurtenis')),
  naam text not null check (char_length(naam) between 1 and 100),
  pagina text not null default '' check (char_length(pagina) <= 100),
  aantal integer not null default 0,
  primary key (dag, soort, naam, pagina)
);
alter table agents.teller enable row level security;
revoke all on agents.teller from public, anon, authenticated, service_role;

create or replace function agents.tel_op(p_soort text, p_naam text, p_pagina text) returns void
language plpgsql set search_path = '' as $$
declare
  v_dag date := (now() at time zone 'Europe/Amsterdam')::date;
begin
  update agents.teller t set aantal = t.aantal + 1 where t.dag = v_dag and t.soort = p_soort and t.naam = p_naam and t.pagina = p_pagina;
  if not found then
    -- Rem op verzonnen namen: na 4000 verschillende tellingen per dag gaat alles op één hoop
    if (select count(*) from agents.teller t where t.dag = v_dag) >= 4000 then
      p_naam := 'overig';
      p_pagina := '';
    end if;
    insert into agents.teller as t (dag, soort, naam, pagina, aantal) values (v_dag, p_soort, p_naam, p_pagina, 1)
    on conflict (dag, soort, naam, pagina) do update set aantal = t.aantal + 1;
  end if;
end $$;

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

-- Bewaartermijnen: AVG en de gratis opslag (500 MB)
create or replace function agents.opruimen() returns void
language plpgsql set search_path = '' as $$
begin
  delete from agents.logboek where op < now() - interval '60 days';
  delete from agents.teller where dag < current_date - 400;
  delete from agents.taken where status in ('klaar', 'mislukt', 'vervallen') and coalesce(afgerond, aangemaakt) < now() - interval '180 days';
  -- Nooit iets mee gedaan en een jaar niet meer onderzocht: weg
  delete from agents.leads where status in ('nieuw', 'afgevallen') and toestemming <> 'uitgeschreven' and coalesce(onderzocht, aangemaakt) < now() - interval '1 year';
end $$;

do $$
declare
  f text;
begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace where n.nspname = 'agents' loop
    execute format('revoke all on function %s from public, anon, authenticated, service_role', f);
  end loop;
end $$;

-- ── Beheer: alleen de eigenaar, met authenticator-app ────────────────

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
      select l.id, l.organisatie, l.website, l.segment, l.contactroute, l.behoefte, l.score, l.waarde_per_jaar, l.status, l.toestemming, l.vervolgactie, (select count(*) from agents.mails m where m.lead = l.id and m.status = 'verstuurd') as mails, l.voorstel, l.bron, l.gewijzigd
      from agents.leads l where l.status <> 'afgevallen'
      order by array_position(array['interesse', 'demo', 'pilot', 'benaderd', 'klant', 'gekwalificeerd', 'nieuw'], l.status), l.score desc, l.id limit 60) x), '[]'),
    'aantallen', coalesce((select jsonb_object_agg(s.status, s.n) from (select status, count(*) n from agents.leads group by status) s), '{}'),
    'agents', coalesce((select jsonb_agg(to_jsonb(a) order by a.agent) from (
      select t.agent, count(*) filter (where t.status = 'klaar' and t.afgerond > now() - interval '7 days') as klaar,
        count(*) filter (where t.status = 'mislukt' and t.afgerond > now() - interval '7 days') as mislukt,
        count(*) filter (where t.status = 'open') as open, max(t.afgerond) as laatst
      from agents.taken t group by t.agent) a), '[]'));
end $$;

create or replace function public.beheer_agents_besluit(besluit bigint, antwoord text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  perform private.vereis_beheerder();
  if antwoord is null or antwoord not in ('ja', 'nee', 'later') then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  update agents.besluiten b set antwoord = beheer_agents_besluit.antwoord, beantwoord = now() where b.id = besluit and b.verwerkt is null;
  if not found then
    raise exception 'niet_gevonden' using errcode = 'P0002';
  end if;
  perform private.log('agents_besluit', null, besluit::text, jsonb_build_object('antwoord', antwoord));
  return public.beheer_agents();
end $$;

create or replace function public.beheer_lead_zetten(lead bigint, status text, notitie text default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_oud text;
begin
  perform private.vereis_beheerder();
  if status is null or status not in ('gekwalificeerd', 'benaderd', 'interesse', 'demo', 'pilot', 'klant', 'afgevallen', 'uitgeschreven') then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  select l.status into v_oud from agents.leads l where l.id = lead for update;
  if v_oud is null then
    raise exception 'niet_gevonden' using errcode = 'P0002';
  end if;
  update agents.leads l set
    status = case when beheer_lead_zetten.status = 'uitgeschreven' then 'afgevallen' else beheer_lead_zetten.status end,
    toestemming = case when beheer_lead_zetten.status = 'uitgeschreven' then 'uitgeschreven' else l.toestemming end,
    bezwaar = coalesce(case when beheer_lead_zetten.status in ('afgevallen', 'uitgeschreven') then left(btrim(notitie), 300) end, l.bezwaar),
    gewijzigd = now()
  where l.id = lead;
  insert into agents.lead_log (lead, van, naar, notitie, door) values (lead, v_oud, status, nullif(left(btrim(coalesce(notitie, '')), 300), ''), 'eigenaar');
  perform private.log('lead_gezet', null, lead::text, jsonb_build_object('status', status));
  return public.beheer_agents();
end $$;

-- Na een ja aan de telefoon: mailadres noteren, met datum als bewijs van toestemming
create or replace function public.beheer_lead_mag_mailen(lead bigint, adres text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_adres text := lower(btrim(coalesce(adres, '')));
  v_lead agents.leads;
begin
  perform private.vereis_beheerder();
  if v_adres !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' or char_length(v_adres) > 254 then
    raise exception 'ongeldig' using errcode = '22023';
  end if;
  select * into v_lead from agents.leads l where l.id = beheer_lead_mag_mailen.lead for update;
  if v_lead.id is null then
    raise exception 'niet_gevonden' using errcode = 'P0002';
  end if;
  if v_lead.toestemming = 'uitgeschreven' then
    raise exception 'afgemeld' using errcode = '22023';
  end if;
  update agents.leads l set mailadres = v_adres, toestemming = 'gegeven', toestemming_op = now(), toestemming_bewijs = 'Mondeling ja, genoteerd door de eigenaar in /beheer/',
    status = case when l.status in ('nieuw', 'gekwalificeerd', 'benaderd') then 'interesse' else l.status end, gewijzigd = now()
  where l.id = v_lead.id;
  insert into agents.lead_log (lead, van, naar, notitie, door) values (v_lead.id, v_lead.status, 'interesse', 'Toestemming om te mailen', 'eigenaar');
  perform private.log('lead_mag_mailen', null, v_lead.id::text);
  return public.beheer_agents();
end $$;

revoke all on function public.tel_bezoek(jsonb) from public, anon, authenticated, service_role;
grant execute on function public.tel_bezoek(jsonb) to anon, authenticated;
revoke all on function public.mail_afmelden(uuid), public.beheer_lead_mag_mailen(bigint, text) from public, anon, authenticated, service_role;
grant execute on function public.mail_afmelden(uuid) to anon, authenticated;
grant execute on function public.beheer_lead_mag_mailen(bigint, text) to authenticated;
revoke all on function public.beheer_agents(), public.beheer_agents_besluit(bigint, text), public.beheer_lead_zetten(bigint, text, text) from public, anon, authenticated, service_role;
grant execute on function public.beheer_agents(), public.beheer_agents_besluit(bigint, text), public.beheer_lead_zetten(bigint, text, text) to authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('toeslagbuddy-agents-opruimen', '37 3 * * *', 'select agents.opruimen()');
  end if;
end $$;
