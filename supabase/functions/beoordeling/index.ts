// Supabase Edge Function (Deno): een beoordeling van een bezoeker plaatsen.
//
// Het blok 'Hielp dit je?' (public/js/beoordelen.js) stuurt { onderdeel,
// sterren, tekst, voornaam, gestart_op, website }. Deze functie controleert dat:
// persoonsgegevens en links worden geweigerd, bij twijfel wacht de tekst op de
// beheerder. Hoge en lage scores worden precies hetzelfde behandeld.
// De tekst en het IP-adres komen nooit in het log.
//
// SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY zet Supabase zelf.
import { controleer, corsKoppen, ipVan } from './beoordelen.ts';

Deno.serve(async (req: Request) => {
  const cors = corsKoppen(req.headers.get('origin'));
  const antwoord = (status: number, data: Record<string, unknown>) =>
    new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return antwoord(405, { fout: 'alleen_post' });

  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const sleutel = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!url || !sleutel) return antwoord(503, { fout: 'niet_ingericht' });

  const c = controleer(await req.json().catch(() => null));
  if ('stil' in c) return antwoord(200, { ok: true, status: 'zichtbaar' });
  if ('fout' in c) return antwoord(400, { fout: c.fout });

  const r = await fetch(`${url}/rest/v1/rpc/beoordeling_plaatsen`, {
    method: 'POST',
    headers: { apikey: sleutel, Authorization: `Bearer ${sleutel}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_onderdeel: c.onderdeel, p_sterren: c.sterren, p_tekst: c.tekst, p_voornaam: c.voornaam, p_status: c.status, p_ip: ipVan(req.headers.get('x-forwarded-for')) }),
  });
  if (!r.ok) {
    console.error(`Beoordeling niet opgeslagen: HTTP ${r.status}`);
    return antwoord(503, { fout: 'database' });
  }
  if ((await r.json()) !== true) return antwoord(429, { fout: 'te_veel' });
  return antwoord(200, { ok: true, status: c.status });
});
