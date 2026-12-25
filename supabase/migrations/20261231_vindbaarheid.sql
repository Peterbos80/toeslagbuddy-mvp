-- Vindbaarheid: zoekcijfers uit Google en Bing in de eigen database, het groeidashboard in
-- /beheer/ en ruimte voor negen vragen over groei in het weekrapport. Alleen toevoegen.

create table if not exists agents.zoekvragen (
  bron text not null check (bron in ('google', 'bing')),
  zoekvraag text not null check (char_length(zoekvraag) <= 120),
  pagina text not null check (char_length(pagina) <= 200),
  klikken integer not null default 0,
  vertoningen integer not null default 0,
  positie numeric(6, 1),
  klikken_voor integer not null default 0,
  vertoningen_voor integer not null default 0,
  gelezen timestamptz not null default now(),
  primary key (bron, zoekvraag, pagina)
);
comment on table agents.zoekvragen is 'Totalen per zoekvraag en pagina over 28 dagen, zonder personen. Elke dag vervangen.';
alter table agents.zoekvragen enable row level security;
revoke all on agents.zoekvragen from public, anon, authenticated;

-- Alleen het weekrapport van de agents mag langer zijn dan een bericht van een bezoeker
alter table public.berichten drop constraint if exists berichten_tekst_check;
alter table public.berichten add constraint berichten_tekst_check check (char_length(tekst) <= case when soort = 'weekrapport' then 9000 else 5000 end);

create or replace function public.beheer_agents() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  v jsonb;
begin
  perform private.vereis_beheerder();
  v := private.beheer_agents_basis();
  return jsonb_set(v, '{stand}', (v -> 'stand') || jsonb_build_object(
    'economie', (select g.waarde from agents.geheugen g where g.sleutel = 'economie'),
    'kanalen', (select g.waarde from agents.geheugen g where g.sleutel = 'kanalen'),
    'betalen', (select g.waarde from agents.geheugen g where g.sleutel = 'betalen'),
    'bereik', (select g.waarde from agents.geheugen g where g.sleutel = 'bereik'),
    'controles', (select g.waarde -> 'controles' from agents.geheugen g where g.sleutel = 'vindbaar'),
    'zoekkansen', (select g.waarde from agents.geheugen g where g.sleutel = 'zoekkansen'),
    'zoekvragen', coalesce((select jsonb_agg(to_jsonb(z)) from (
      select bron, zoekvraag, pagina, klikken, vertoningen, positie, vertoningen_voor from agents.zoekvragen
      where zoekvraag <> '' order by vertoningen desc limit 15) z), '[]'::jsonb)));
end $$;
revoke all on function public.beheer_agents() from public, anon, authenticated, service_role;
grant execute on function public.beheer_agents() to authenticated;
