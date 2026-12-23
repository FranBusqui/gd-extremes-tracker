const assert = require("node:assert");
const { findLevel, insertAt, move, positionAt, parseBackup } = require("./list.js");

const aredl = [
  { name: "A", position: 1, level_id: 10 },
  { name: "B (2P)", position: 2, level_id: 20 },
  { name: "B (Solo)", position: 3, level_id: 20 },
];
const [a, b, x] = [{ name: "A" }, { name: "b (solo)", levelId: 20 }, { name: "X" }];

assert.equal(findLevel(aredl, b).position, 3);
assert.equal(findLevel(aredl, { name: "Renombrado", levelId: 10 }).position, 1);
assert.equal(findLevel(aredl, x), undefined);

assert.deepEqual(insertAt([b], a, aredl), [a, b]);
assert.deepEqual(insertAt([x, a], b, aredl), [x, a, b]);
assert.deepEqual(insertAt([a, b], x, aredl), [a, b, x]);

assert.deepEqual(move([1, 2, 3], 0, 2), [2, 3, 1]);
assert.deepEqual(move([1, 2, 3], 2, 0), [3, 1, 2]);
assert.deepEqual(move([1, 2, 3], 0, 99), [2, 3, 1]);

const history = [
  { position: 40, status: "Legacy", action_at: "2026-09-01T12:00:00Z" },
  { position: 30, status: "MainList", action_at: "2026-06-10T12:00:00Z" },
  { position: 20, status: "MainList", action_at: "2026-01-10T12:00:00Z" },
];
assert.equal(positionAt(history, "2026-01-01"), null); // todavía no estaba en la lista
assert.equal(positionAt(history, "2026-03-01"), 20);
assert.equal(positionAt(history, "2026-06-11"), 30);
assert.equal(positionAt(history, "2026-10-01"), null); // legacy

const ok = [{ name: "A", levelId: 10, attempts: 5000, enjoyment: 80, date: "2026-02-05", topThen: 515 }];
assert.deepEqual(parseBackup(JSON.stringify(ok)), ok);
// Las copias anteriores a la fecha y al top siguen sirviendo.
assert.deepEqual(parseBackup('[{"name":"A","levelId":10,"attempts":1,"enjoyment":2}]'),
  [{ name: "A", levelId: 10, attempts: 1, enjoyment: 2, date: null, topThen: null }]);
for (const bad of ["{}", "nada", "[null]", '[{"name":""}]', '[{"name":"A","enjoyment":101}]', '[{"name":"A","attempts":"5"}]', '[{"name":"A","date":"ayer"}]', '[{"name":"A","date":"2026-13-01"}]', '[{"name":"A","topThen":"5"}]', '[{"name":"A"},{"name":"a"}]'])
  assert.throws(() => parseBackup(bad), bad);
console.log("ok");
