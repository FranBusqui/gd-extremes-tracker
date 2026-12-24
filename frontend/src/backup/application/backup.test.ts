import { EMPTY } from "../../list/domain/entries";
import { parseBackup, writeBackup } from "./backup";

test("acepta copias válidas, también las que no tienen los campos más nuevos", () => {
  const ok = [{ ...EMPTY, name: "A", levelId: 10, attempts: 5000, enjoyment: 80, date: "2026-02-05", topThen: 515, worstFail: 97.5, video: "https://youtu.be/x", notes: "Nota", gameplay: 90, decoration: 72.5, song: 0 }];
  const goals = [{ name: "B", levelId: null, attempts: 5, progress: 87.5 }];
  expect(parseBackup(writeBackup(ok, goals))).toEqual({ entries: ok, goals });
  expect(parseBackup('[{"name":"A","levelId":10,"attempts":1,"enjoyment":2}]'))
    .toEqual({ entries: [{ ...EMPTY, name: "A", levelId: 10, attempts: 1, enjoyment: 2 }], goals: undefined });
});

test.each([
  "{}", "nada", "[null]", '[{"name":""}]', '[{"name":"A","enjoyment":101}]', '[{"name":"A","attempts":"5"}]', '[{"name":"A","attempts":1.5}]',
  '[{"name":"A","date":"ayer"}]', '[{"name":"A","date":"2026-13-01"}]', '[{"name":"A","topThen":"5"}]',
  '[{"name":"A","worstFail":101}]', '[{"name":"A","gameplay":101}]', '[{"name":"A","song":"9"}]', '[{"name":"A","video":"javascript:alert(1)"}]', '[{"name":"A","notes":5}]',
  '[{"name":"A"},{"name":"a"}]',
  '{"entries":[],"goals":{}}', '{"goals":[]}', '{"entries":[],"goals":[{"name":"A","progress":101}]}', '{"entries":[],"goals":[{"name":"A"},{"name":"a"}]}',
])("rechaza %s", bad => {
  expect(() => parseBackup(bad)).toThrow();
});
