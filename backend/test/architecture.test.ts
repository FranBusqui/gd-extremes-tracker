import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Cada capa solo puede importar de estas (y de sí misma), en su bloque o en otro.
const LAYERS: Record<string, string[]> = {
  domain: [],
  application: ["domain", "node:crypto"],
  infrastructure: ["domain", "application", "node:fs", "pg"],
  presentation: ["domain", "application", "node:crypto", "fastify"],
};
// De abajo hacia arriba: un bloque solo puede importar de sí mismo y de los anteriores.
const BLOCKS = ["shared", "account", "list", "records", "profile"];

test("cada capa y cada bloque importan solo de los permitidos", () => {
  const src = new URL("../src/", import.meta.url);
  const files = globSync("*/**/*.ts", { cwd: src });
  assert.ok(files.length > 0);
  for (const file of files.map(f => f.replaceAll("\\", "/"))) {
    const [block, layer] = file.split("/") as [string, string];
    assert.ok(BLOCKS.includes(block) && layer in LAYERS, `${file} no está en un bloque y una capa conocidos`);
    for (const [, target] of readFileSync(new URL(file, src), "utf8").matchAll(/(?:\bfrom|^import) "([^"]+)"/gm)) {
      const local = target!.startsWith(".");
      const [, toBlock, toLayer] = new URL(target!, `http://x/${file}`).pathname.split("/");
      const source = local ? toLayer! : target!.split("/")[0]!;
      assert.ok([layer, ...LAYERS[layer]!].includes(source), `${file} no puede importar ${target}: es de otra capa`);
      if (local) assert.ok(BLOCKS.slice(0, BLOCKS.indexOf(block) + 1).includes(toBlock!), `${file} no puede importar ${target}: es de un bloque de más arriba`);
    }
  }
});
