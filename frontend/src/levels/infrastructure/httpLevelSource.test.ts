import { topOfBothLists } from "./httpLevelSource";

test("los que tienen rate llevan el puesto de la Demonlist; los que no, el de la Rated+", () => {
  const level = (name: string, position: number, rated_position: number | null) =>
    ({ id: position, name, position, rated_position, level_id: position, publisher: { name: "Autor" } });
  const levels = topOfBothLists([
    level("Azure Flare", 27, null), level("Acheron", 31, 27), level("Último", 173, 150), level("Afuera", 174, 151), level("Abocto", 158, null),
  ]);
  expect(levels.map(l => [l.name, l.position, l.unratedBy])).toEqual([["Acheron", 27, undefined], ["Último", 150, undefined], ["Azure Flare", 27, "Autor"]]);
});
