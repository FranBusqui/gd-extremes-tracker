// Cada capa solo puede importar de estas (y de sí misma), en su bloque o en otro.
const LAYERS: Record<string, string[]> = {
  domain: [],
  application: ["domain"],
  infrastructure: ["domain", "application"],
  presentation: ["domain", "application", "react"],
};
// De abajo hacia arriba: un bloque solo puede importar de sí mismo y de los anteriores.
const BLOCKS = ["shared", "levels", "records", "list", "goals", "quality", "stats", "backup", "profile", "account", "home"];

const files = import.meta.glob<string>("./*/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

test.each(Object.keys(files))("%s respeta las capas y los bloques", path => {
  const [, block, layer] = path.split("/");
  expect(BLOCKS).toContain(block);
  expect(Object.keys(LAYERS)).toContain(layer);
  for (const [, target] of files[path].matchAll(/(?:\bfrom|^import) "([^"]+)"/gm)) {
    const local = target.startsWith(".");
    const [, toBlock, toLayer] = new URL(target, `http://x/${path}`).pathname.split("/");
    expect([layer, ...LAYERS[layer]], `importa ${target}, de otra capa`).toContain(local ? toLayer : target);
    if (local) expect(BLOCKS.slice(0, BLOCKS.indexOf(block) + 1), `importa ${target}, de un bloque de más arriba`).toContain(toBlock);
  }
});
