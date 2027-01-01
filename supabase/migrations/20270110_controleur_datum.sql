-- De controleur zag de datum van een aanbesteding (2026-06-12) aan voor een mobiel nummer: '06-12'
-- begint ook met 06. Een mobiel nummer heeft na 06 nog acht cijfers, dus daar kijkt hij nu naar.
-- Elk echt nummer, met of zonder streepjes, spaties of +31, wordt nog steeds gevonden.
do $$
declare f text := pg_get_functiondef('private.controles()'::regprocedure); n text;
begin
  n := replace(f, '(\+316|\m06)[ -]?[0-9]{2}', '(\+31|\m0031|\m0)[ -]?6([ -]?[0-9]){8}(?![0-9])');
  if n = f and position('([ -]?[0-9]){8}' in f) = 0 then raise exception 'De controle op persoonsgegevens is niet gevonden'; end if;
  execute n;
end $$;
