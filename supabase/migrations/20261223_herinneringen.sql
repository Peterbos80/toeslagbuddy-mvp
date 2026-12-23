-- Herinneringen per e-mail (B11). Het e-mailadres komt niet in deze
-- database: de Edge Function herinnering-aanmelden geeft het direct door aan
-- Brevo, dat de bevestigingsmail (dubbele opt-in) en de afmeldingen regelt.
-- Hier alleen de limieten tegen misbruik; private.tel bewaart een hash van de
-- sleutel per uur, nooit het adres zelf.
create or replace function public.herinnering_toegestaan(p_email text, p_ip text default null)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(btrim(coalesce(p_email, '')));
  v_ip text := btrim(coalesce(p_ip, ''));
begin
  if v_email = '' then
    return false;
  end if;
  -- Hoogstens 2 bevestigingsmails per uur naar hetzelfde adres
  if not private.tel('herinnering:email:' || v_email, 2) then
    return false;
  end if;
  if v_ip <> '' and not private.tel('herinnering:ip:' || v_ip, 5) then
    return false;
  end if;
  return private.tel('herinnering:globaal', 60);
end $$;

revoke all on function public.herinnering_toegestaan(text, text) from public, anon, authenticated;
grant execute on function public.herinnering_toegestaan(text, text) to service_role;
