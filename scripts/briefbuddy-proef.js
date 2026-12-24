// Proef: schrijft het AI-model de verhalen netjes op zonder iets te verzinnen?
// Draait in GitHub Actions (.github/workflows/briefbuddy-proef.yml): met de sleutel van
// Cloudflare op het model van de site, anders op hetzelfde open model dat de workflow
// zelf start (llama.cpp). Alle verhalen zijn verzonnen; er komt niets van bezoekers in.
import { readFileSync } from 'node:fs';
import { berichten, keur, schermAf, zetTerug } from '../src/calc/brief-ai.js';

const { verhalen } = JSON.parse(readFileSync(new URL('../test/fixtures/briefbuddy-verhalen.json', import.meta.url), 'utf8'));
const e = process.env;
const wacht = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function lokaal(model, messages) {
  const r = await fetch(`${e.LLM_URL}/v1/chat/completions`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, temperature: 0.2, max_tokens: 700, chat_template_kwargs: { enable_thinking: false } }) });
  if (!r.ok) throw new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
  return (await r.json()).choices[0].message.content;
}
async function cloudflare(model, messages) {
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${e.CLOUDFLARE_ACCOUNT_ID}/ai/run/${model}`, { method: 'POST', headers: { Authorization: `Bearer ${e.CLOUDFLARE_AI_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ messages, temperature: 0.2, max_tokens: 700, max_completion_tokens: 700, chat_template_kwargs: { enable_thinking: false } }) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const d = (await r.json()).result;
  return d.response ?? d.choices?.[0]?.message?.content;
}

const metCloudflare = e.CLOUDFLARE_ACCOUNT_ID && e.CLOUDFLARE_AI_TOKEN;
const modellen = metCloudflare ? (e.MODELLEN || '@cf/google/gemma-4-26b-a4b-it,@cf/mistralai/mistral-small-3.1-24b-instruct').split(',').map((x) => x.trim()) : [e.LLM_NAAM || 'lokaal'];

let slecht = 0;
for (const model of modellen) {
  let goed = 0; let totaal = 0;
  console.log(`\n═══ ${model}`);
  for (const v of verhalen) {
    const a = schermAf(v.verhaal, v.eigen);
    try {
      const uit = keur(a.tekst, await (metCloudflare ? cloudflare : lokaal)(model, berichten({ verhaal: a.tekst, van: v.van, doel: v.doel })), a.terug);
      totaal += 1;
      const mist = (v.moet || []).filter((m) => !new RegExp(m, 'i').test(zetTerug(uit.tekst || '', a.terug)));
      if (!uit.fout && !mist.length) goed += 1;
      console.log(`\n${uit.fout ? '✗' : mist.length ? '~' : '✓'} ${v.id}${uit.fout ? ` [${uit.fout.join('; ')}]` : ''}${mist.length ? ` [mist: ${mist.join(', ')}]` : ''}\n  ${zetTerug(uit.tekst || '', a.terug)}${uit.ontbreekt?.length ? `\n  tip: ${uit.ontbreekt.join(', ')}` : ''}`);
    } catch (f) { console.log(`\n! ${v.id}: ${f.message}`); }
    await wacht(300);
  }
  console.log(`\n${model}: ${goed} van ${totaal} goed`);
  // Het eerste model moet het goed doen; het tweede is reserve
  if (model === modellen[0] && goed < verhalen.length * 0.75) slecht = 1;
}
process.exitCode = slecht;
