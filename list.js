// Lógica de la lista, separada del DOM para poder probarla con `node test.js`.

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase();

// Primero por nombre: las versiones Solo y 2P de un nivel comparten level_id.
function findLevel(list, { name, levelId }) {
  return list.find(l => same(l.name, name)) ??
    (levelId == null ? undefined : list.find(l => l.level_id === levelId));
}

// Lugar inicial en la lista personal: el que le correspondería según la AREDL.
function insertAt(entries, entry, aredl) {
  const pos = findLevel(aredl, entry)?.position;
  const i = entries.findIndex(e => findLevel(aredl, e)?.position > pos);
  return entries.toSpliced(i < 0 ? entries.length : i, 0, entry);
}

function move(entries, from, to) {
  to = Math.max(0, Math.min(entries.length - 1, to));
  return entries.toSpliced(from, 1).toSpliced(to, 0, entries[from]);
}

// Puesto al terminar ese día (hora local). El historial de la AREDL viene del más nuevo al más viejo.
function positionAt(history, date) {
  const end = new Date(`${date}T23:59:59.999`);
  const event = history.find(h => new Date(h.action_at) <= end);
  return event?.status === "MainList" ? event.position : null;
}

// Valida datos que vienen de afuera (una copia importada). Lanza si no sirven.
function parseBackup(text) {
  const data = JSON.parse(text);
  const optional = (n, max) => n == null || (Number.isFinite(n) && n >= 0 && n <= max);
  const isDate = d => /^\d{4}-\d\d-\d\d$/.test(d) && !Number.isNaN(Date.parse(d));
  if (!Array.isArray(data)) throw new Error("no es una lista");
  return data.map((e, i) => {
    if (typeof e?.name !== "string" || !e.name.trim() ||
        !optional(e.attempts, Infinity) || !optional(e.enjoyment, 100) || !optional(e.levelId, Infinity) ||
        !optional(e.topThen, Infinity) || !(e.date == null || isDate(e.date)))
      throw new Error(`el nivel ${i + 1} tiene datos inválidos`);
    if (data.findIndex(o => typeof o?.name === "string" && same(o.name, e.name)) !== i)
      throw new Error(`"${e.name}" está repetido`);
    return {
      name: e.name.trim(), levelId: e.levelId ?? null, attempts: e.attempts ?? null,
      enjoyment: e.enjoyment ?? null, date: e.date ?? null, topThen: e.topThen ?? null,
    };
  });
}

if (typeof module !== "undefined") module.exports = { findLevel, insertAt, move, positionAt, parseBackup };
