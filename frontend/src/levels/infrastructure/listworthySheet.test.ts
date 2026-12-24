import { parseCsv, parseTiers } from "./listworthySheet";

test("parseCsv respeta comillas, comas y saltos de línea dentro de un campo", () => {
  expect(parseCsv('a,"b, ""c""\nd",\r\n,e').slice(0, 2)).toEqual([["a", 'b, "c"\nd', ""], ["", "e"]]);
});

test("parseTiers asigna a cada nivel el tier que lo encabeza", () => {
  const csv = [
    ", Levle Names,Creator(s),Description/Notes,Level ID",
    "⭐,| Shortcuts,Clicks on the tier names,,",
    ',Merciless,Unreal,"Welcome!\n\nto LW",',
    "6,| Unfathomable Tier,,,",
    '#ERROR!,Amethyst,iMist,"Wave, 20",119550490',
    "8,| Nightmare Tier,,,",
    "#ERROR!,Flamewall,Narwall,Largo,126242564",
    ",Sin ID,,,N/A",
  ].join("\r\n");
  expect([...parseTiers(csv)]).toEqual([[119550490, "Unfathomable"], [126242564, "Nightmare"]]);
});

test("parseTiers no falla si la planilla cambia de formato", () => {
  expect(parseTiers("<html>otra cosa</html>").size).toBe(0);
});
