// Supabase Edge Function (Deno): aanmelden voor herinneringen per e-mail.
//
// Het formulier op /herinneringen/ stuurt { email, onderwerpen, gestart_op,
// website }. Deze functie controleert dat, vraagt de database of de limiet
// niet is bereikt (alleen een hash van het adres wordt geteld) en vraagt
// Brevo om een bevestigingsmail (dubbele opt-in). Het adres wordt hier niet
// opgeslagen en niet gelogd.
//
// Geheimen (gezet door scripts/supabase-installeren.js):
//   BREVO_API_KEY         API-sleutel van Brevo
//   BREVO_LIJSTEN         {"toeslagen": id, "zorg": id, "vastelasten": id, "vak": id}
//   BREVO_DOI_SJABLOON    id van het bevestigingssjabloon
//   DEALS_SITE_URL        https://www.toeslagbuddy.nl
// SUPABASE_URL en SUPABASE_SERVICE_ROLE_KEY zet Supabase zelf.
import { controleer, brevoVerzoek, leesLijsten, corsKoppen, ipVan } from './aanmelden.ts';

Deno.serve(async (req: Request) => {
  const cors = corsKoppen(req.headers.get('origin'));
  const antwoord = (status: number, data: Record<string, unknown>) =>
    new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
  if (req.method !== 'POST') return antwoord(405, { fout: 'alleen_post' });

  const brevo = Deno.env.get('BREVO_API_KEY') ?? '';
  const lijsten = leesLijsten(Deno.env.get('BREVO_LIJSTEN') ?? '');
  const sjabloon = Number(Deno.env.get('BREVO_DOI_SJABLOON') ?? '');
  const site = (Deno.env.get('DEALS_SITE_URL') ?? 'https://www.toeslagbuddy.nl').replace(/\/$/, '');
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const sleutel = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  if (!brevo || !url || !sleutel) return antwoord(503, { fout: 'niet_ingericht' });

  const body = await req.json().catch(() => null);
  const c = controleer(body);
  if ('stil' in c) return antwoord(200, { ok: true });
  if ('fout' in c) return antwoord(400, { fout: c.fout });

  const verzoek = brevoVerzoek(c.email, c.onderwerpen, lijsten, sjabloon, `${site}/herinneringen/bevestigd/`);
  if (!verzoek) return antwoord(503, { fout: 'niet_ingericht' });

  const kop = { apikey: sleutel, Authorization: `Bearer ${sleutel}`, 'Content-Type': 'application/json' };
  const limiet = await fetch(`${url}/rest/v1/rpc/herinnering_toegestaan`, {
    method: 'POST',
    headers: kop,
    body: JSON.stringify({ p_email: c.email, p_ip: ipVan(req.headers.get('x-forwarded-for')) }),
  });
  if (!limiet.ok) return antwoord(503, { fout: 'database' });
  if ((await limiet.json()) !== true) return antwoord(429, { fout: 'te_veel' });

  const r = await fetch('https://api.brevo.com/v3/contacts/doubleOptinConfirmation', {
    method: 'POST',
    headers: { 'api-key': brevo, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(verzoek),
  });
  if (r.ok) return antwoord(200, { ok: true });
  // Geen adres in het log: alleen Brevo's status en foutcode
  const reden = await r.json().catch(() => ({}));
  const code = String(reden?.code ?? '').slice(0, 60);
  console.error(`Brevo weigerde een aanmelding: HTTP ${r.status} ${code}`);
  if (r.status === 400 && /email|invalid_parameter/i.test(`${code} ${reden?.message ?? ''}`)) return antwoord(400, { fout: 'email' });
  return antwoord(502, { fout: 'brevo' });
});
