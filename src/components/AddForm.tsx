import { useState, type FormEvent } from "react";
import { GD_RELEASE, today } from "../lib/dates";
import { findLevel, insertAt, same, type Entry, type Level } from "../lib/entries";
import { saveEntries } from "../lib/store";
import { LevelPicker } from "./LevelPicker";

interface Props {
  entries: Entry[];
  aredl: Level[];
  pointercrate: Level[];
  onDate: (name: string, date: string) => void;
}

export function AddForm({ entries, aredl, pointercrate, onDate }: Props) {
  const [name, setName] = useState("");

  function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = new FormData(form);
    const text = (field: string) => (data.get(field) as string) || null;
    const number = (field: string) => (text(field) === null ? null : Number(text(field)));

    const typed = name.trim();
    if (!typed) return;
    const level = findLevel(aredl, { name: typed }) ?? findLevel(pointercrate, { name: typed });
    const date = text("date");
    const entry: Entry = {
      name: level?.name ?? typed,
      levelId: level?.level_id ?? null,
      attempts: number("attempts"),
      enjoyment: number("enjoyment"),
      date,
      // Sin fecha, vale el puesto de hoy; con fecha, lo completa onDate.
      topThen: !date && level?.status === "MainList" ? level.position : null,
    };
    if (entries.some(e => same(e.name, entry.name))) return alert(`${entry.name} ya está en tu lista.`);
    if (!level && !confirm(`No encontré "${entry.name}" en la AREDL ni en el top 150 de Pointercrate. ¿Agregarlo igual?`)) return;

    saveEntries(insertAt(entries, entry, aredl));
    if (date) onDate(entry.name, date);
    form.reset();
    setName("");
    form.querySelector("input")?.focus();
  }

  return (
    <form id="add" onSubmit={submit}>
      <LevelPicker value={name} onChange={setName} aredl={aredl} pointercrate={pointercrate} />
      <label>Intentos <input name="attempts" type="number" min="1" /></label>
      <label>Enjoyment (0–100) <input name="enjoyment" type="number" min="0" max="100" step="any" /></label>
      <label>Completado el <input name="date" type="date" min={GD_RELEASE} max={today()} /></label>
      <button>Agregar</button>
    </form>
  );
}
