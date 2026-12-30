// Supabase Edge Function (Deno): het tweede startpunt van de agentorganisatie (docs/agents.md).
// De database roept hem elk uur aan (pg_cron) en meteen bij elke nieuwe aanvraag, met de kop
// `x-webhook-secret`. Hij doet alleen het lichte werk: aanvragen, mail met toestemming, cijfers
// en het weekrapport. Het zware werk (registers, websites, de gebouwde site) blijft op GitHub.
//
// De code komt uit agents/ (scripts/agents-bundel.js zet hem in ./code voor het plaatsen).
// Geheimen: WEBHOOK_SECRET en BREVO_API_KEY (scripts/supabase-installeren.js); SUPABASE_DB_URL
// zet Supabase zelf.
import postgres from 'npm:postgres@3.4.7';
import { gelijkGeheim } from '../bericht-doorsturen/mail.ts';
import { DATA, VERSIE } from './code/data.js';
import { maakOpslag } from './code/opslag.js';
import { draai } from './code/orkestrator.js';
import { haal, maakVerstuurder } from './code/net.js';

const antwoord = (status: number, data: Record<string, unknown>) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } });
const RUW = 'https://raw.githubusercontent.com/Peterbos80/toeslagbuddy-mvp/claude/toeslagbuddy-mvp/';

// Doelgroepen, experimenten en aanpakken veranderen vaker dan de code: steeds de nieuwste lezen
async function gegevens(): Promise<Record<string, unknown>> {
  const vers: Record<string, unknown> = { ...DATA };
  await Promise.all(Object.keys(DATA).map(async (pad) => {
    const a = await haal(RUW + pad, { ms: 6000, max: 500000 });
    try { if (a.status === 200) vers[pad] = JSON.parse(a.tekst); } catch { /* de meegeleverde versie blijft */ }
  }));
  return vers;
}

async function werk(reden: string) {
  const db = postgres(Deno.env.get('SUPABASE_DB_URL') ?? '', {
    max: 1, prepare: false, idle_timeout: 5, connect_timeout: 15, onnotice: () => {},
    types: {
      getal: { to: 1700, from: [20, 1700], serialize: String, parse: Number },
      dag: { to: 1082, from: [1082], serialize: String, parse: (x: string) => x },
      tijd: { to: 1184, from: [1114, 1184], serialize: String, parse: (x: string) => new Date(x.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')).toISOString() },
    },
  });
  try {
    const opslag = maakOpslag(async (query: string) => [...await db.unsafe(query)]);
    const data = await gegevens();
    const aanvraag = reden === 'aanvraag';
    // Nieuwe code? Dan meteen nakijken of alles nog klopt
    const vernieuwd = (await opslag.geheugen('code', {})).versie !== VERSIE;
    const meteen = [...(aanvraag ? ['verkoop.aanvragen', 'verkoop.kantoren'] : []), ...(vernieuwd ? ['cijfers.betalen', 'cijfers.economie', 'cijfers.bereik', 'groei.kanalen', 'groei.experiment', 'techniek.kwaliteit'] : [])];
    // Is GitHub net bezig, dan wacht een aanvraag even; het uurwerk komt vanzelf terug
    for (let i = 0; i < (aanvraag ? 5 : 1); i++) {
      if (i) await new Promise((r) => setTimeout(r, 10000));
      const stand = await draai({
        opslag, haal, lees: (pad: string) => data[pad] ?? null, html: () => null, bestaat: () => true, github: () => Promise.resolve(null), tradetracker: () => Promise.resolve(null),
        verstuur: maakVerstuurder(Deno.env.get('BREVO_API_KEY')), nu: new Date(), wie: `database:${reden}`, plek: 'database', limiet: 40000,
      }, { maxTaken: 20, maxMs: 75000, meteen });
      if (stand.bezet) continue;
      opslag.namens('orkestrator');
      await opslag.onthoud('code', { versie: VERSIE });
      console.log(`Agents (${reden}): ${stand.gedaan.length} klaar, ${stand.mislukt.length} mislukt`);
      return;
    }
    console.log(`Agents (${reden}): er liep al een run`);
  } catch (e) {
    // Een databasefout kan gegevens bevatten: alleen het soort fout
    console.error(`Agents (${reden}) stopte: ${(e as Error).name} ${(e as { code?: string }).code ?? ''}`);
  } finally {
    await db.end({ timeout: 5 });
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== 'POST') return antwoord(405, { fout: 'alleen POST' });
  const geheim = Deno.env.get('WEBHOOK_SECRET') ?? '';
  if (!geheim || !Deno.env.get('SUPABASE_DB_URL')) return antwoord(500, { fout: 'geheimen ontbreken' });
  if (!(await gelijkGeheim(req.headers.get('x-webhook-secret') ?? '', geheim))) return antwoord(401, { fout: 'niet toegestaan' });
  const body = await req.json().catch(() => ({}));
  const reden = ['klok', 'aanvraag', 'test'].includes(body?.reden) ? body.reden : 'klok';
  // Meteen antwoorden (pg_net wacht maar kort); het werk loopt door
  // deno-lint-ignore no-explicit-any
  (globalThis as any).EdgeRuntime.waitUntil(werk(reden));
  return antwoord(202, { ok: true, versie: VERSIE });
});
