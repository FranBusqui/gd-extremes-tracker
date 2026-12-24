import { useState } from "react";
import { findLevel } from "../../levels/domain/levels";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import { useLists } from "../../levels/presentation/useLists";
import type { Goal } from "../../list/domain/goal";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { CellInput } from "../../shared/presentation/CellInput";
import { sortGoals, started } from "../domain/goals";
import { GoalForm } from "./GoalForm";
import { useGoalActions, useGoals } from "./GoalsContext";

/** Los niveles que está jugando y los que quiere pasarse. */
export function GoalsPage({ notice }: { notice: string }) {
  const actions = useGoalActions();
  const goals = sortGoals(useGoals());
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);
  const active = goals.filter(started).length;

  function complete(goal: Goal) {
    if (!confirm(`¿Completaste ${goal.name}? Pasa a tu lista con la fecha de hoy.`)) return;
    actions.completeGoal(goal, lists);
    setStatus(`¡GG! ${goal.name} ya está en tu lista. Ahí puedes corregir la fecha y agregar el enjoyment.`);
  }

  const heading = (text: string, count: number) => <tr key={text}><th colSpan={7}>{text} ({count})</th></tr>;

  function row(goal: Goal) {
    const { name } = goal;
    const level = findLevel(lists.aredl, goal);
    return (
      <tr key={`level-${name}`} style={tierStyle(level?.tier)}>
        <td className="name">{name}</td>
        <td><TierBadge tier={level?.tier} /></td>
        <td className={level && !level.legacy ? undefined : "none"}>{level ? (level.legacy ? "Legacy" : `#${level.position}`) : "—"}</td>
        <td>
          <CellInput
            type="number" min={0} max={99.99} step="any" aria-label={`Progreso en ${name}`} value={goal.progress}
            onCommit={value => actions.updateGoal(name, { progress: value === null ? null : Number(value) })}
          />
        </td>
        <td>
          <CellInput
            type="number" min={1} aria-label={`Intentos en ${name}`} value={goal.attempts}
            onCommit={value => actions.updateGoal(name, { attempts: value === null ? null : Number(value) })}
          />
        </td>
        {/* Sin la AREDL no se sabe en qué lugar de la lista va. */}
        <td><button aria-label={`Completé ${name}`} disabled={!lists.aredl.length} onClick={() => complete(goal)}>Lo completé</button></td>
        <td>
          <button aria-label={`Quitar ${name}`} onClick={() => confirm(`¿Quitar ${name} de tus pendientes?`) && actions.removeGoal(name)}>Quitar</button>
        </td>
      </tr>
    );
  }

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Mis pendientes</h1>
          <p>Los niveles que estás jugando y los que quieres pasarte. Solo los ves tú, aunque tu perfil sea público.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <GoalForm lists={lists} />
      <p id="status" role="status">{status}</p>
      <div className="scroll compact">
        {goals.length > 0 ? (
          <table>
            <thead>
              <tr><th data-sort="name">Nivel</th><th>Tier</th><th>AREDL</th><th>Progreso (%)</th><th>Intentos</th><th /><th /></tr>
            </thead>
            {/* Un solo array: al anotar el primer progreso, la fila cambia de grupo sin perder el foco. */}
            <tbody id="rows">
              {[
                active > 0 && heading("En progreso", active),
                ...goals.slice(0, active).map(row),
                active < goals.length && heading("Quiero pasármelos", goals.length - active),
                ...goals.slice(active).map(row),
              ]}
            </tbody>
          </table>
        ) : <p id="empty">Todavía no hay pendientes. Agrega arriba un nivel; si aún no lo empezaste, deja el progreso y los intentos vacíos.</p>}
      </div>
    </main>
  );
}
