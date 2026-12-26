import { useState, type FormEvent } from "react";
import type { Lists } from "../../levels/domain/levels";
import { LevelPicker } from "../../levels/presentation/LevelPicker";
import { confirmUnknown } from "../../levels/presentation/confirmUnknown";
import { GD_RELEASE, today } from "../../shared/domain/dates";
import { tell } from "../../shared/presentation/dialogs";
import { useTracker } from "./TrackerContext";

interface Props {
  lists: Lists;
  onDate: (name: string, date: string) => void;
}

export function AddForm({ lists, onDate }: Props) {
  const tracker = useTracker();
  const [name, setName] = useState("");

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = new FormData(form);
    const text = (field: string) => (data.get(field) as string) || null;
    const number = (field: string) => (text(field) === null ? null : Number(text(field)));

    const draft = { name: name.trim(), attempts: number("attempts"), enjoyment: number("enjoyment"), date: text("date"), worstFail: number("worstFail") };
    if (!draft.name) return;
    const added = tracker.addEntry(draft, lists);
    if (added.result === "duplicate") return tell(`${added.name} ya está en tu lista.`);
    if (added.result === "unknown") {
      if (!await confirmUnknown(added.name)) return;
      tracker.addEntry(draft, lists, true);
    }
    if (draft.date) onDate(added.name, draft.date);
    form.reset();
    setName("");
    form.querySelector("input")?.focus();
  }

  return (
    <form id="add" onSubmit={submit}>
      <LevelPicker value={name} onChange={setName} lists={lists} />
      <label>Intentos <input name="attempts" type="number" min="1" /></label>
      <label>Worst fail (%) <input name="worstFail" type="number" min="0" max="100" step="any" /></label>
      <label>Enjoyment (0–100) <input name="enjoyment" type="number" min="0" max="100" step="any" /></label>
      <label>Completado el <input name="date" type="date" min={GD_RELEASE} max={today()} /></label>
      <button>Agregar</button>
    </form>
  );
}
