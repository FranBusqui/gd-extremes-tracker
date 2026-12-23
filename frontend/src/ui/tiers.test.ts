import { textOn, tierRank, tierStyle } from "./tiers";

test("ordena del más difícil al más fácil, y un tier desconocido no rompe nada", () => {
  expect(tierRank("Unfathomable")).toBe(0);
  expect(tierRank("Monstrous")).toBeLessThan(tierRank("Merciless")!);
  for (const tier of [null, undefined, "Nuevo"]) {
    expect(tierRank(tier)).toBeNull();
    expect(tierStyle(tier)).toBeUndefined();
  }
});

test("elige un texto legible sobre cada color", () => {
  expect(textOn("#ffff00")).toBe("#000");
  expect(textOn("#832828")).toBe("#fff");
  expect(textOn("#000000")).toBe("#fff");
});
