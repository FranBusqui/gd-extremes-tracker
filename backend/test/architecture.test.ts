import assert from "node:assert/strict";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";

// Cada capa solo puede importar de estas (y de sí misma).
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ["domain", "node:crypto"],
  infrastructure: ["domain", "application", "node:fs", "pg"],
  http: ["domain", "application", "node:crypto", "fastify", "@fastify"],
  presentation: ["domain", "application", "node:crypto", "fastify"],
};

test("cada capa importa solo de las permitidas", () => {
  const layerOf = (file: string) => file.split("/").find(part => part in ALLOWED)!; // src/capa/ o src/bloque/capa/
  const src = new URL("../src/", import.meta.url);
  const files = globSync("*/**/*.ts", { cwd: src });
  assert.ok(files.length > 0);
  for (const file of files.map(f => f.replaceAll("\\", "/"))) {
    const layer = layerOf(file);
    for (const [, target] of readFileSync(new URL(file, src), "utf8").matchAll(/(?:\bfrom|^import) "([^"]+)"/gm)) {
      const source = target!.startsWith(".") ? layerOf(new URL(target!, `http://x/${file}`).pathname) : target!.split("/")[0]!;
      assert.ok([layer, ...ALLOWED[layer]!].includes(source), `${file} no puede importar ${target}`);
    }
  }
});
