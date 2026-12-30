// Kan ons gratis Brevo-account ook mail ontvángen? Dan kunnen de agents antwoorden zelf lezen.
//   node scripts/brevo-ontvangen.js         alleen kijken (verandert niets)
// Het log is openbaar: alleen statuscodes, geen adressen en geen inhoud.
const API = 'https://api.brevo.com/v3';
export const DOMEIN = 'antwoord.toeslagbuddy.nl';

export async function vraag(pad, { sleutel, haal = fetch, ...opties } = {}) {
  try {
    const r = await haal(API + pad, { ...opties, headers: { 'api-key': sleutel, accept: 'application/json', 'content-type': 'application/json' }, signal: AbortSignal.timeout(20000) });
    return { status: r.status, data: await r.json().catch(() => ({})) };
  } catch (e) { return { status: 0, data: { code: e.name } }; }
}

export async function stand(opties) {
  const [haken, post, domeinen, plan] = await Promise.all([vraag('/webhooks?type=inbound', opties), vraag('/inbound/events?limit=1', opties), vraag('/senders/domains', opties), vraag('/account', opties)]);
  const lijst = domeinen.data.domains || [];
  return {
    webhook: haken.status === 200 ? (haken.data.webhooks || []).length : 0,
    regels: [
      `webhooks voor ontvangst: ${haken.status} ${haken.data.code || `(${(haken.data.webhooks || []).length})`}`,
      `lijst met ontvangen mail: ${post.status} ${post.data.code || 'mag'}`,
      `domeinen: ${domeinen.status} ${lijst.map((d) => `${d.domain_name || d.domain}: ${d.authenticated ? 'bevestigd' : 'niet bevestigd'}`).join(', ')}`,
      `pakket: ${plan.status} ${(plan.data.plan || []).map((p) => p.type).join(', ')}`,
    ],
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  if (!process.env.BREVO_API_KEY) { console.log('– Brevo-sleutel ontbreekt'); process.exit(0); }
  for (const r of (await stand({ sleutel: process.env.BREVO_API_KEY })).regels) console.log(`• Brevo ${r}`);
}
