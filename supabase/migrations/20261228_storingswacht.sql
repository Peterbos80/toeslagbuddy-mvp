-- Storingswacht: kijkt elke 10 minuten of de site werkt, los van GitHub (dat is de host).
-- Twee keer achter elkaar fout = één mail aan de beheerder; weer goed = nog één mail.
-- Gebruikt pg_net en pg_cron, die al draaien. Kost niets en bewaart geen bezoekersgegevens.
create table if not exists private.storingswacht (
  verzoek bigint primary key,
  gestart timestamptz not null default now(),
  status integer,
  goed boolean
);
create table if not exists private.storing (
  id boolean primary key default true check (id),
  sinds timestamptz
);
insert into private.storing (id, sinds) values (true, null) on conflict do nothing;
alter table private.storingswacht enable row level security;
alter table private.storing enable row level security;
revoke all on private.storingswacht, private.storing from public, anon, authenticated;

create or replace function private.storing_melden(p_onderwerp text, p_tekst text) returns void
language sql security definer set search_path = '' as $$
  insert into public.berichten (soort, onderwerp, email, naam, tekst) values ('storing', p_onderwerp, 'info@toeslagbuddy.nl', 'Storingswacht', p_tekst);
$$;

create or replace function private.storingswacht(p_url text default 'https://www.toeslagbuddy.nl/') returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_id bigint;
  v_fout integer;
  v_status integer;
  v_sinds timestamptz;
  v_uit text := 'goed';
begin
  if to_regnamespace('net') is null then return 'geen pg_net'; end if;
  -- Uitslag van de vorige keer; na 5 minuten zonder antwoord is het ook fout
  execute $q$update private.storingswacht s set status = r.status_code, goed = coalesce(r.status_code = 200 and r.content ilike '%toeslagbuddy%', false)
    from net._http_response r where r.id = s.verzoek and s.goed is null$q$;
  update private.storingswacht s set goed = false where s.goed is null and s.gestart < now() - interval '5 minutes';

  select count(*) filter (where not x.goed), max(x.status) into v_fout, v_status
    from (select s.goed, s.status from private.storingswacht s where s.goed is not null order by s.gestart desc, s.verzoek desc limit 2) x;
  select t.sinds into v_sinds from private.storing t;
  if v_fout = 2 and v_sinds is null then
    update private.storing set sinds = now();
    perform private.storing_melden('De site werkt niet', 'www.toeslagbuddy.nl gaf twee keer achter elkaar geen goed antwoord (' || coalesce('code ' || v_status, 'geen antwoord') || '). Je krijgt bericht als hij het weer doet.');
    v_uit := 'storing';
  elsif v_fout = 0 and v_sinds is not null then
    update private.storing set sinds = null;
    perform private.storing_melden('De site werkt weer', 'www.toeslagbuddy.nl is weer bereikbaar. De storing duurde ongeveer ' || ceil(extract(epoch from now() - v_sinds) / 60) || ' minuten.');
    v_uit := 'hersteld';
  elsif v_sinds is not null then
    v_uit := 'storing';
  end if;

  execute 'select net.http_get(url := $1, timeout_milliseconds := 15000)' into v_id using p_url;
  insert into private.storingswacht (verzoek) values (v_id) on conflict do nothing;
  delete from private.storingswacht s where s.gestart < now() - interval '3 days';
  return v_uit;
end $$;
revoke all on function private.storingswacht(text), private.storing_melden(text, text) from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('toeslagbuddy-storingswacht', '*/10 * * * *', 'select private.storingswacht()');
  end if;
end $$;
