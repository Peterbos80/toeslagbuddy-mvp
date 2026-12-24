// Proef: schrijft een taalmodel de verhalen netjes op zonder iets te verzinnen?
// Draait in GitHub Actions (.github/workflows/briefbuddy-proef.yml) met GitHub Models
// (gratis met de eigen token van de workflow) of, als de sleutel er is, Cloudflare.
// Alle verhalen zijn verzonnen; er komen geen gegevens van bezoekers in.
import { readFileSync } from 'node:fs';
import { berichten, keur, schermAf, zetTerug } from '../src/calc/brief-ai.js';

const { verhalen } = JSON.parse(readFileSync(new URL('../test/fixtures/briefbuddy-verhalen.json', import.meta.url), 'utf8'));
const e = process.env;
const wacht = (ms) => new Promise((r) => { setTimeout(r, ms); });

async function github(model, messages) {
  const r = await fetch('https://models.github.ai/inference/chat/completions', { method: 'POST', headers: { Authorization: `Bearer ${e.GITHUB_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ model, messages, temperature: 0.2, max_tokens: 700 }) });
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
let modellen = (e.MODELLEN || '').split(',').map((s) => s.trim()).filter(Boolean);
if (!metCloudflare && !modellen.length) {
  const r = await fetch('https://models.github.ai/catalog/models', { headers: { Authorization: `Bearer ${e.GITHUB_TOKEN}` } });
  const lijst = r.ok ? await r.json() : [];
  console.log(`Catalogus: HTTP ${r.status}, ${lijst.length} modellen: ${lijst.map((m) => m.id).join(' ')}`);
  const zoek = [/mistral-small/i, /llama-4-scout/i, /gemma/i, /gpt-oss-120b/i, /llama-3\.3-70b/i];
  modellen = zoek.map((re) => lijst.find((m) => re.test(m.id))?.id).filter(Boolean).slice(0, 4);
}
if (metCloudflare && !modellen.length) modellen = ['@cf/google/gemma-4-26b-a4b-it', '@cf/mistralai/mistral-small-3.1-24b-instruct'];

for (const model of modellen) {
  let goed = 0; let totaal = 0;
  console.log(`\n═══ ${model}`);
  for (const v of verhalen) {
    const a = schermAf(v.verhaal, v.eigen);
    try {
      const uit = keur(a.tekst, await (metCloudflare ? cloudflare : github)(model, berichten({ verhaal: a.tekst, van: v.van, doel: v.doel })), a.terug);
      totaal += 1;
      const mist = (v.moet || []).filter((m) => !new RegExp(m, 'i').test(zetTerug(uit.tekst || '', a.terug)));
      if (!uit.fout && !mist.length) goed += 1;
      console.log(`\n${uit.fout ? '✗' : mist.length ? '~' : '✓'} ${v.id}${uit.fout ? ` [${uit.fout.join('; ')}]` : ''}${mist.length ? ` [mist: ${mist.join(', ')}]` : ''}\n  ${zetTerug(uit.tekst || '', a.terug)}${uit.ontbreekt?.length ? `\n  tip: ${uit.ontbreekt.join(', ')}` : ''}`);
    } catch (f) { console.log(`\n! ${v.id}: ${f.message}`); }
    await wacht(metCloudflare ? 300 : 6500);
  }
  console.log(`\n${model}: ${goed} van ${totaal} goed`);
}
