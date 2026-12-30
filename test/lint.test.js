// Codecontrole (scripts/lint.js): syntax, imports die bestaan, geen ongebruikte namen.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { controleer, eigenBestanden, exports, imports, ongebruikt } from '../scripts/lint.js';

test('alle eigen bestanden: syntax goed, imports bestaan, niets ongebruikt', async () => {
  const lijst = eigenBestanden();
  assert.ok(lijst.length > 250, `${lijst.length} bestanden`);
  assert.deepEqual(await controleer(lijst), []);
});

test('de controle vindt echte fouten', () => {
  assert.deepEqual(ongebruikt("import { a, b as c } from './x.js';\nconst d = 1;\nfunction e() {}\nconsole.log(a);"), ['c', 'd', 'e']);
  assert.deepEqual(ongebruikt("import { a } from './x.js';\nconsole.log(`${a}`);"), []);
  assert.deepEqual([...exports('export const a = 1;\nexport async function b() {}\nconst c = 1;\nexport { c as d };')], ['a', 'b', 'd']);
  assert.equal(exports("export * from './x.js';"), null);
  assert.deepEqual(imports("import x, { y } from './z.js';")[0].namen.map((n) => n.bron), ['y', 'default']);
});
