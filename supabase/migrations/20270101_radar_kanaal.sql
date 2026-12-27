-- ToeslagenRadar per kanaal: via welke weg komen mensen binnen die de uitslag zien en een nieuwe kans vinden?
-- Alleen een aanvulling op de bestaande teller: aantallen per dag, geen personen en nooit welke kans.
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
      -- Kwam iemand op deze pagina binnen, dan ook per kanaal: rekenhulp begonnen, Radar afgerond, nieuwe kans gezien, partnerklik of code gekopieerd
      if v_bron ~ '^[a-z0-9][a-z0-9.-]{1,60}$' then
        if v_gebeurtenis like 'partner-%' then
          perform agents.tel_op('kanaal', v_bron, '/partner/');
        elsif v_gebeurtenis like 'start-%' then
          perform agents.tel_op('kanaal', v_bron, '/rekenhulp/');
        elsif v_gebeurtenis = 'radar-klaar' then
          perform agents.tel_op('kanaal', v_bron, '/radar-klaar/');
        elsif v_gebeurtenis = 'radar-kans' then
          perform agents.tel_op('kanaal', v_bron, '/radar-kans/');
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
