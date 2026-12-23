// Cada capa solo puede importar de estas (y de sí misma).
const ALLOWED: Record<string, string[]> = {
  domain: [],
  application: ["domain"],
  infrastructure: ["domain", "application"],
  ui: ["domain", "application", "react"],
};

const files = import.meta.glob<string>("./*/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

test.each(Object.keys(files))("%s respeta las capas", path => {
  const layer = path.split("/")[1];
  const targets = [...files[path].matchAll(/(?:\bfrom|^import) "([^"]+)"/gm)].map(([, target]) =>
    target.startsWith(".") ? new URL(target, `http://x/${path}`).pathname.split("/")[1] : target);
  expect([layer, ...ALLOWED[layer]]).toEqual(expect.arrayContaining(targets));
});
