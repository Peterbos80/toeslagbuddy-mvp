// Brevo-koppeling voor herinneringen, met een nagebootste API (geen netwerk).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { maakBrevo, zorgVoorLijsten, zorgVoorSjabloon, verstuur, sjabloonHtml, MAP, SJABLOON } from '../scripts/brevo.js';
import { kalender } from '../src/calc/herinneringen.js';

function nepBrevo(begin = {}) {
  const staat = { folders: [], lists: [], templates: [], campaigns: [], verstuurd: [], ...begin };
  let id = 100;
  const verzoeken = [];
  const haal = async (url, opt) => {
    const u = new URL(url);
    const pad = u.pathname.replace('/v3', '');
    const body = opt.body ? JSON.parse(opt.body) : null;
    verzoeken.push(`${opt.method} ${pad}`);
    assert.equal(opt.headers['api-key'], 'sleutel');
    const json = (d, status = 200) => ({ ok: status < 300, status, text: async () => (d === null ? '' : JSON.stringify(d)) });
    const lijst = (sleutel) => {
      const off = Number(u.searchParams.get('offset')), lim = Number(u.searchParams.get('limit'));
      return json({ [sleutel]: staat[sleutel].slice(off, off + lim) });
    };
    if (opt.method === 'GET' && pad === '/contacts/folders') return lijst('folders');
    if (opt.method === 'GET' && pad === '/contacts/lists') return lijst('lists');
    if (opt.method === 'GET' && pad === '/smtp/templates') return lijst('templates');
    if (opt.method === 'GET' && pad === '/emailCampaigns') return lijst('campaigns');
    const lid = pad.match(/^\/contacts\/lists\/(\d+)$/);
    if (opt.method === 'GET' && lid) return json({ id: Number(lid[1]), uniqueSubscribers: staat.leden ?? 3 });
    if (opt.method === 'POST' && pad === '/contacts/folders') { staat.folders.push({ id: ++id, name: body.name }); return json({ id }, 201); }
    if (opt.method === 'POST' && pad === '/contacts/lists') { staat.lists.push({ id: ++id, name: body.name, folderId: body.folderId }); return json({ id }, 201); }
    if (opt.method === 'POST' && pad === '/smtp/templates') { staat.templates.push({ id: ++id, name: body.templateName, ...body }); return json({ id }, 201); }
    if (opt.method === 'POST' && pad === '/emailCampaigns') { staat.campaigns.push({ id: ++id, name: body.name, status: 'draft', body }); return json({ id }, 201); }
    const m = pad.match(/^\/emailCampaigns\/(\d+)\/sendNow$/);
    if (opt.method === 'POST' && m) { staat.campaigns.find((c) => c.id === Number(m[1])).status = 'queued'; staat.verstuurd.push(Number(m[1])); return json(null, 204); }
    return json({ code: 'not_found', message: `onbekend ${pad}` }, 404);
  };
  return { staat, verzoeken, roep: maakBrevo({ sleutel: 'sleutel', haal }) };
}

test('brevo: lijsten in één map, idempotent op naam', async () => {
  const b = nepBrevo();
  const ids = await zorgVoorLijsten(b.roep);
  assert.deepEqual(Object.keys(ids), ['toeslagen', 'zorg', 'vastelasten', 'vak']);
  assert.equal(b.staat.folders.length, 1);
  assert.equal(b.staat.folders[0].name, MAP);
  assert.equal(b.staat.lists.length, 4);
  assert.ok(b.staat.lists.every((l) => l.folderId === b.staat.folders[0].id));
  assert.deepEqual(await zorgVoorLijsten(b.roep), ids, 'tweede keer: dezelfde lijsten');
  assert.equal(b.staat.lists.length, 4);
});

test('brevo: bevestigingssjabloon met optin-tag en {{ doubleoptin }}, één keer', async () => {
  const b = nepBrevo();
  const opt = { afzender: { email: 'info@toeslagbuddy.nl', name: 'ToeslagBuddy' }, basis: 'https://www.toeslagbuddy.nl' };
  const id = await zorgVoorSjabloon(b.roep, opt);
  assert.equal(await zorgVoorSjabloon(b.roep, opt), id);
  assert.equal(b.staat.templates.length, 1);
  const t = b.staat.templates[0];
  assert.equal(t.name, SJABLOON);
  assert.equal(t.tag, 'optin');
  assert.equal(t.isActive, true);
  assert.match(t.htmlContent, /href="\{\{ doubleoptin \}\}"/);
  assert.match(sjabloonHtml(), /niet aangemeld\? Dan hoef je niets te doen/);
});

test('brevo: herinnering hoogstens één keer versturen', async () => {
  const b = nepBrevo();
  const m = kalender(2027).find((x) => x.id === 'zorgpremies');
  const opt = { afzender: { email: 'info@toeslagbuddy.nl', name: 'ToeslagBuddy' }, basis: 'https://www.toeslagbuddy.nl', beheerder: 'Peter Bos', contact: 'info@toeslagbuddy.nl' };
  assert.deepEqual(await verstuur(b.roep, m, 42, opt), { naam: 'tb-herinnering-zorgpremies-2027-11-12', status: 'verstuurd' });
  assert.deepEqual(b.staat.campaigns[0].body.recipients, { listIds: [42] });
  assert.match(b.staat.campaigns[0].body.htmlContent, /\{\{ unsubscribe \}\}/);
  assert.deepEqual(await verstuur(b.roep, m, 42, opt), { naam: 'tb-herinnering-zorgpremies-2027-11-12', status: 'al verstuurd' });
  assert.equal(b.staat.verstuurd.length, 1);
});

test('brevo: lege lijst, dan geen campagne', async () => {
  const b = nepBrevo({ leden: 0 });
  const m = kalender(2027).find((x) => x.id === 'voorschot-januari');
  const r = await verstuur(b.roep, m, 42, { afzender: { email: 'info@toeslagbuddy.nl', name: 'ToeslagBuddy' }, basis: 'https://www.toeslagbuddy.nl', beheerder: 'Peter Bos', contact: 'info@toeslagbuddy.nl' });
  assert.equal(r.status, 'geen ontvangers');
  assert.equal(b.staat.campaigns.length, 0);
});

test('brevo: fouten zonder e-mailadressen in de melding', async () => {
  const haal = async () => ({ ok: false, status: 400, text: async () => JSON.stringify({ code: 'invalid_parameter', message: 'Sender jan@example.nl is not valid' }) });
  const roep = maakBrevo({ sleutel: 'x', haal });
  await assert.rejects(roep('GET', '/contacts/lists'), (e) => /HTTP 400 invalid_parameter/.test(e.message) && !/jan@example/.test(e.message));
  assert.throws(() => maakBrevo({ sleutel: '' }), /BREVO_API_KEY/);
});
