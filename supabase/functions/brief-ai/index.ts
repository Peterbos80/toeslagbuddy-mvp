// Supabase Edge Function (Deno): BriefBuddy laat een verhaal netjes opschrijven.
//
// GET  → { ai: true } als de sleutel van Cloudflare er is; anders blijft de knop weg.
// POST { verhaal, van, doel, gestart_op, website } → { tekst, ontbreekt } of { fout }.
//
// Het model draait bij Cloudflare Workers AI op het gratis pakket: is de dagruimte op,
// dan weigert Cloudflare en zegt deze functie 'op'. Er kan nooit een rekening komen.
// Er wordt niets opgeslagen: geen verhaal, geen antwoord, geen IP-adres (alleen een
// telling per dag via private.tel). In het log staan alleen foutcodes.
import { beoordeel, corsKoppen, ipVan, vraagModel, MODELLEN } from './logica.ts';
import { berichten, keur } from './brief-ai.js';

Deno.serve(async (req: Request) => {
  const cors = corsKoppen(req.headers.get('origin'));
  const antwoord = (status: number, data: Record<string, unknown>) =>
    new Response(JSON.stringify(data), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

  const account = Deno.env.get('CLOUDFLARE_ACCOUNT_ID') ?? '';
  const token = Deno.env.get('CLOUDFLARE_AI_TOKEN') ?? '';
  const aan = Boolean(account && token);
  if (req.method === 'GET') return antwoord(200, { ai: aan });
  if (req.method !== 'POST') return antwoord(405, { fout: 'alleen_post' });
  if (!aan) return antwoord(503, { fout: 'storing' });

  const c = beoordeel(await req.json().catch(() => null));
  if ('fout' in c) return antwoord(400, { fout: c.fout });

  // Limiet per dag: per bezoeker en voor de hele site
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const sleutel = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  const mag = await fetch(`${url}/rest/v1/rpc/brief_ai_mag`, {
    method: 'POST',
    headers: { apikey: sleutel, Authorization: `Bearer ${sleutel}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_ip: ipVan(req.headers.get('x-forwarded-for')) }),
  }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (mag === null) return antwoord(503, { fout: 'storing' });
  if (mag !== 'ja') return antwoord(429, { fout: mag === 'op' ? 'op' : 'te_veel' });

  let laatste = 'storing';
  for (const model of MODELLEN) {
    const r = await vraagModel({ account, token, model, messages: berichten(c) });
    if ('fout' in r) {
      laatste = r.fout;
      console.error(`brief-ai ${model}: ${r.fout} ${r.status}`);
      if (r.fout === 'op') break;
      continue;
    }
    const uit = keur(c.verhaal, r.ruw);
    if (!uit.fout) return antwoord(200, { tekst: uit.tekst, ontbreekt: uit.ontbreekt });
    laatste = 'keur';
    console.error(`brief-ai ${model}: afgekeurd (${uit.fout.length})`);
  }
  return antwoord(laatste === 'keur' ? 422 : 503, { fout: laatste });
});
