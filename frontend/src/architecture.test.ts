// Cada capa solo puede importar de estas (y de sí misma).
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ["domain"],
  infrastructure: ["domain", "application"],
  ui: ["domain", "application", "react"],
  presentation: ["domain", "application", "react"],
};

const files = import.meta.glob<string>("./*/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

test.each(Object.keys(files))("%s respeta las capas", path => {
  const layerOf = (file: string) => file.split("/").find(part => part in ALLOWED)!; // src/capa/ o src/bloque/capa/
  const layer = layerOf(path);
  const targets = [...files[path].matchAll(/(?:\bfrom|^import) "([^"]+)"/gm)].map(([, target]) =>
    target.startsWith(".") ? layerOf(new URL(target, `http://x/${path}`).pathname) : target);
  expect([layer, ...ALLOWED[layer]]).toEqual(expect.arrayContaining(targets));
});
