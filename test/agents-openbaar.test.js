// De repository, het takenbord (issue) en de logboeken zijn openbaar. Aantallen
// leads, mails, berichten, bezoek en omzet horen daar niet in: die staan in /beheer/.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { bordMarkdown, openbareReden } from '../agents/orkestrator.js';
import { VRAGEN } from '../agents/controle.js';
import { versleutel, ontsleutel, VRAAG } from '../agents/bezoek.js';
import { generateKeyPairSync } from 'node:crypto';

const nu = new Date('2026-12-25T12:00:00Z');
const lees = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('takenbord: een opdracht uit leads of bezoek noemt alleen de openbare omschrijving', () => {
  const bord = [
    { sleutel: 'kwaliteit:genoeg-onderzocht', invoer: { titel: 'Niet in orde: genoeg onderzocht', reden: 'Leads: 31 van 912', openbaar: 'Leads' } },
    { sleutel: 'koers:interesse:2026-12', invoer: { titel: 'Gevonden worden', reden: 'Maak de pagina sterker. 5 van 912 organisaties' } },
    { sleutel: 'experiment:x', invoer: { titel: 'Doe y', reden: '3,1% (tussen 1% en 5%)', openbaar: 'Werkt z? De hypothese klopt' } },
    { sleutel: 'workflow:pages.yml', invoer: { titel: 'Herstel de automatisering', reden: 'laatste run mislukt' } },
  ];
  const t = bordMarkdown({ gedaan: [], mislukt: [], bord }, nu);
  assert.doesNotMatch(t, /912|31 van|3,1%/);
  assert.match(t, /genoeg onderzocht\*\* \(Leads\)/);
  assert.match(t, /laatste run mislukt/); // techniek mag gewoon op het bord
  assert.equal(openbareReden(bord[1]), 'cijfers staan in /beheer/');
});

test('controle in het openbare log: geen aantallen uit leads, mails, berichten, kansen of omzet', () => {
  for (const [naam, sql] of Object.entries(VRAGEN)) {
    if (!/from (agents\.(leads|mails|lead_log|kansen|metingen|teller)|public\.berichten)\b/.test(sql)) continue;
    assert.doesNotMatch(sql, /count\(\*\)|sum\(aantal\)|sum\(waarde\)/, naam);
  }
  assert.doesNotMatch(lees('agents/draai.js'), /console\.log\([^\n]*\$\{p\.nieuw\}/);
});

test('documenten noemen geen gemeten aantallen leads', () => {
  for (const f of readdirSync(new URL('../docs/', import.meta.url)).filter((x) => /^agents.*\.md$/.test(x))) {
    assert.doesNotMatch(lees(`docs/${f}`), /\b\d{2,} (leads|organisaties gevonden|onderzocht)\b/, f);
  }
});

test('bezoekcijfers: alleen versleuteld in het openbare log, en alleen uit de teller', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const sleutel = publicKey.export({ format: 'der', type: 'spki' }).toString('base64');
  const cijfers = { bezoeken: { vandaag: 123456 }, bronnen: [['google', 98765]] };
  const regel = versleutel(cijfers, sleutel);
  assert.doesNotMatch(regel, /123456|98765|google|bezoeken/);
  assert.deepEqual(ontsleutel(regel, privateKey), cijfers);
  assert.equal(versleutel({ n: 1 }, sleutel).length, versleutel({ n: 1e9 }, sleutel).length); // lengte verraadt niets
  for (const fout of ['', undefined, 'abc', generateKeyPairSync('rsa', { modulusLength: 1024 }).publicKey.export({ format: 'der', type: 'spki' }).toString('base64')]) assert.throws(() => versleutel(cijfers, fout));
  assert.doesNotMatch(VRAAG, /leads|mails|berichten|metingen|omzet/);
});
