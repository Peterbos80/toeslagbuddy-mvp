// Hulpfuncties voor de Edge Function 'brief-ai' (los getest in test/brief-ai.test.js).
import { DOEL, MAX_VERHAAL, MIN_VERHAAL, nietAfgeschermd, WIE } from './brief-ai.js';

export const HERKOMST = ['https://www.toeslagbuddy.nl', 'https://toeslagbuddy.nl'];

// Eerst het lichte model; keurt onze controle het af, dan één poging met een ander.
// Beide zitten in het gratis pakket van Workers AI (gecontroleerd 24 december 2026).
export const MODELLEN = ['@cf/google/gemma-4-26b-a4b-it', '@cf/mistralai/mistral-small-3.1-24b-instruct'];

type Aanvraag = { verhaal: string; van: string; doel: string };

export function beoordeel(body: unknown, nu = Date.now()): Aanvraag | { fout: string } {
  const b = (body && typeof body === 'object' ? body : {}) as Record<string, unknown>;
  // `website` is een verborgen veld dat alleen robots invullen
  if (String(b.website ?? '').trim() !== '') return { fout: 'storing' };
  const van = String(b.van ?? '');
  const doel = String(b.doel ?? '');
  if (!Object.hasOwn(WIE, van) || !Object.hasOwn(DOEL, doel)) return { fout: 'keuze' };
  const gestart = Number(b.gestart_op);
  if (!Number.isFinite(gestart) || (gestart <= nu && nu - gestart < 1500)) return { fout: 'te_snel' };
  const verhaal = String(b.verhaal ?? '').normalize('NFC').replace(/[^\P{C}\n]/gu, ' ').trim();
  if (verhaal.length < MIN_VERHAAL || verhaal.length > MAX_VERHAAL + 200) return { fout: 'lengte' };
  // De browser schermt af; komt er toch een nummer of adres binnen, dan gaat het niet door
  if (nietAfgeschermd(verhaal)) return { fout: 'persoonsgegevens' };
  return { verhaal, van, doel };
}

export function corsKoppen(herkomst: string | null): Record<string, string> {
  const k: Record<string, string> = { Vary: 'Origin' };
  if (herkomst && HERKOMST.includes(herkomst)) {
    k['Access-Control-Allow-Origin'] = herkomst;
    k['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    k['Access-Control-Allow-Headers'] = 'content-type';
    k['Access-Control-Max-Age'] = '86400';
  }
  return k;
}

export const ipVan = (kop: string | null) => String(kop ?? '').split(',')[0].trim().slice(0, 64);

type Vraag = { account: string; token: string; model: string; messages: unknown[]; haal?: typeof fetch; ms?: number };
export async function vraagModel({ account, token, model, messages, haal = fetch, ms = 20000 }: Vraag): Promise<{ ruw: unknown } | { fout: 'op' | 'storing'; status: number }> {
  try {
    const r = await haal(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account)}/ai/run/${model}`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages, temperature: 0.2, max_tokens: 700, max_completion_tokens: 700, chat_template_kwargs: { enable_thinking: false } }),
      signal: AbortSignal.timeout(ms),
    });
    const d = await r.json().catch(() => null) as { result?: { response?: unknown; choices?: { message?: { content?: unknown } }[] }; errors?: { code?: number; message?: string }[] } | null;
    if (!r.ok) {
      // Dagruimte van het gratis pakket op: Cloudflare geeft 429 met een melding over neurons
      const op = r.status === 429 || (d?.errors ?? []).some((x) => /neuron|daily|allocation/i.test(x.message ?? ''));
      return { fout: op ? 'op' : 'storing', status: r.status };
    }
    const ruw = d?.result?.response ?? d?.result?.choices?.[0]?.message?.content;
    return ruw ? { ruw } : { fout: 'storing', status: r.status };
  } catch {
    return { fout: 'storing', status: 0 };
  }
}
