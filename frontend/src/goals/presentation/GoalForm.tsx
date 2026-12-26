import { useState, type FormEvent } from "react";
import type { Lists } from "../../levels/domain/levels";
import { LevelPicker } from "../../levels/presentation/LevelPicker";
import { confirmUnknown } from "../../levels/presentation/confirmUnknown";
import { tell } from "../../shared/presentation/dialogs";
import { useGoalActions } from "./GoalsContext";

export function GoalForm({ lists }: { lists: Lists }) {
  const actions = useGoalActions();
  const [name, setName] = useState("");

  async function submit(ev: FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    const form = ev.currentTarget;
    const data = new FormData(form);
    const number = (field: string) => (data.get(field) ? Number(data.get(field)) : null);

    const goal = { name: name.trim(), progress: number("progress"), attempts: number("attempts") };
    if (!goal.name) return;
    const added = actions.addGoal(goal, lists);
    if (added.result === "duplicate") return tell(`${added.name} ya está en tus pendientes.`);
    if (added.result === "completed") return tell(`${added.name} ya está en tu lista de completados.`);
    if (added.result === "unknown") {
      if (!await confirmUnknown(added.name)) return;
      actions.addGoal(goal, lists, true);
    }
    form.reset();
    setName("");
    form.querySelector("input")?.focus();
  }

  return (
    <form className="short" onSubmit={submit}>
      <LevelPicker value={name} onChange={setName} lists={lists} />
      <label>Progreso (%) <input name="progress" type="number" min="0" max="99.99" step="any" /></label>
      <label>Intentos <input name="attempts" type="number" min="1" /></label>
      <button>Agregar</button>
    </form>
  );
}
