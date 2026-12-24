-- Commerciële sturing: per kanaal tellen wat bezoekers doen, en het beheeroverzicht aanvullen
-- met kosten en opbrengst, kanalen en betalingsbereidheid. Alleen toevoegen, niets weg.

alter table agents.teller drop constraint if exists teller_soort_check;
alter table agents.teller add constraint teller_soort_check check (soort in ('pagina', 'bron', 'apparaat', 'gebeurtenis', 'gebruik', 'kanaal'));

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
      -- Kwam iemand op deze pagina binnen, dan ook per kanaal: rekenhulp begonnen, partnerklik of code gekopieerd
      if v_bron ~ '^[a-z0-9][a-z0-9.-]{1,60}$' then
        if v_gebeurtenis like 'partner-%' then
          perform agents.tel_op('kanaal', v_bron, '/partner/');
        elsif v_gebeurtenis like 'start-%' then
          perform agents.tel_op('kanaal', v_bron, '/rekenhulp/');
        elsif v_gebeurtenis = 'code-gekopieerd' then
          perform agents.tel_op('kanaal', v_bron, '/code/');
        end if;
      end if;
    end if;
    return;
  end if;
  perform agents.tel_op('pagina', v_pagina, '');
  if v_bron ~ '^[a-z0-9][a-z0-9.-]{1,60}$' then
    perform agents.tel_op('bron', v_bron, v_pagina);
    perform agents.tel_op('apparaat', case when d ->> 'a' = 'm' then 'mobiel' else 'computer' end, '');
  end if;
end $$;

-- Het bestaande overzicht blijft zoals het is; er komen vier onderdelen bij
alter function public.beheer_agents() rename to beheer_agents_basis;
alter function public.beheer_agents_basis() set schema private;
revoke all on function private.beheer_agents_basis() from public, anon, authenticated, service_role;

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
    'betalen', (select g.waarde from agents.geheugen g where g.sleutel = 'betalen')));
end $$;
revoke all on function public.beheer_agents() from public, anon, authenticated, service_role;
grant execute on function public.beheer_agents() to authenticated;
