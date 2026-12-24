-- BriefBuddy met AI: limiet per bezoeker en voor de hele site, per uur. Er wordt alleen
-- geteld (gehashte sleutel in rate_limit, zelfde als bij formulieren); geen verhaal,
-- geen antwoord en geen IP-adres. De Edge Function 'brief-ai' roept dit aan.
create or replace function public.brief_ai_mag(p_ip text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_ip text := btrim(coalesce(p_ip, ''));
begin
  if v_ip <> '' and not private.tel('brief-ai:ip:' || v_ip, 8) then
    return 'te_veel';
  end if;
  if not private.tel('brief-ai:globaal', 120) then
    return 'op';
  end if;
  return 'ja';
end $$;

revoke all on function public.brief_ai_mag(text) from public, anon, authenticated;
grant execute on function public.brief_ai_mag(text) to service_role;
