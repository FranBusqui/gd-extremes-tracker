import { parseBackup, writeBackup } from "./backup";

test("acepta copias válidas, también las anteriores a la fecha y al top", () => {
  const ok = [{ name: "A", levelId: 10, attempts: 5000, enjoyment: 80, date: "2026-02-05", topThen: 515 }];
  expect(parseBackup(writeBackup(ok))).toEqual(ok);
  expect(parseBackup('[{"name":"A","levelId":10,"attempts":1,"enjoyment":2}]'))
    .toEqual([{ name: "A", levelId: 10, attempts: 1, enjoyment: 2, date: null, topThen: null }]);
});

test.each([
  "{}", "nada", "[null]", '[{"name":""}]', '[{"name":"A","enjoyment":101}]', '[{"name":"A","attempts":"5"}]', '[{"name":"A","attempts":1.5}]',
  '[{"name":"A","date":"ayer"}]', '[{"name":"A","date":"2026-13-01"}]', '[{"name":"A","topThen":"5"}]',
  '[{"name":"A"},{"name":"a"}]',
])("rechaza %s", bad => {
  expect(() => parseBackup(bad)).toThrow();
});
