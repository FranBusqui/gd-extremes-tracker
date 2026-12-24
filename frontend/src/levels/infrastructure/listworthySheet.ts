// Tiers del top 150: la AREDL solo trae los de la NLW, que empiezan después.
const SHEET = "https://docs.google.com/spreadsheets/d/15YvW2rRQKlkNpdFMTaRt9CWefDkng6BSh6xRDXSw9r8/export?format=csv&gid=0";

/** Lee CSV con comillas: las descripciones tienen comas y saltos de línea. */
export function parseCsv(text: string) {
  const rows: string[][] = [[]];
  for (const [, quoted, plain, end] of text.matchAll(/(?:"((?:[^"]|"")*)"|([^",\r\n]*))(,|\r?\n|$)/g)) {
    rows.at(-1)!.push(quoted?.replaceAll('""', '"') ?? plain);
    if (end !== ",") rows.push([]);
  }
  return rows;
}

/** Cada tier empieza con una fila "| Nombre Tier" y sigue con sus niveles. Devuelve ID del nivel → tier. */
export function parseTiers(csv: string) {
  const rows = parseCsv(csv);
  const idColumn = rows[0].indexOf("Level ID");
  const tiers = new Map<number, string>();
  let tier: string | undefined;
  for (const row of rows) {
    tier = row[1]?.match(/^\| (.+) Tier$/)?.[1] ?? tier;
    const id = Number(row[idColumn]);
    if (tier && id) tiers.set(id, tier);
  }
  return tiers;
}

let last = new Map<number, string>();

/** Si la planilla no responde, quedan los últimos tiers: los colores no deben frenar la lista. */
export async function fetchListworthyTiers() {
  try {
    const res = await fetch(SHEET, { signal: AbortSignal.timeout(6000) });
    if (res.ok) last = parseTiers(await res.text());
  } catch { /* sin planilla, sin tiers nuevos */ }
  return last;
}
