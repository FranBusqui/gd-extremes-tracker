import { Fragment } from "react";
import { findLevel, type Lists } from "../../levels/domain/levels";
import { ProgressBar } from "../../levels/presentation/ProgressBar";
import { TierBadge } from "../../levels/presentation/TierBadge";
import { tierStyle } from "../../levels/presentation/tiers";
import type { Goal } from "../../list/domain/goal";
import { CellInput } from "../../shared/presentation/CellInput";
import { ask } from "../../shared/presentation/dialogs";
import { sortGoals, started } from "../domain/goals";
import { useGoalActions } from "./GoalsContext";

interface Props {
  goals: Goal[];
  lists: Lists;
  onComplete?: (goal: Goal) => void;
  /** Para perfiles: muestra los datos sin poder editarlos. */
  readOnly?: boolean;
}

/** Los pendientes: primero los que está jugando, después los que quiere pasarse. */
export function GoalsTable({ goals: unsorted, lists, onComplete, readOnly = false }: Props) {
  const actions = useGoalActions();
  const goals = sortGoals(unsorted);
  const active = goals.filter(started).length;

  const heading = (text: string, count: number) => <tr key={text}><th colSpan={readOnly ? 5 : 7}>{text} ({count})</th></tr>;

  function numberCell(goal: Goal, field: "progress" | "attempts", label: string, limits: { min: number; max?: number; step?: string }) {
    if (readOnly) return <td className={goal[field] === null ? "none" : undefined}>{goal[field]?.toLocaleString("es") ?? "—"}</td>;
    return (
      <td>
        <CellInput
          type="number" aria-label={label} {...limits} value={goal[field]}
          onCommit={value => actions.updateGoal(goal.name, { [field]: value === null ? null : Number(value) })}
        />
      </td>
    );
  }

  function row(goal: Goal) {
    const { name } = goal;
    const level = findLevel(lists.aredl, goal);
    return (
      <Fragment key={`level-${name}`}>
        <tr style={tierStyle(level?.tier)}>
          <td className="name">{name}</td>
          <td><TierBadge tier={level?.tier} /></td>
          <td className={level && !level.legacy ? undefined : "none"}>{level ? (level.legacy ? "Legacy" : `#${level.position}`) : "—"}</td>
          {numberCell(goal, "progress", `Progreso en ${name}`, { min: 0, max: 99.99, step: "any" })}
          {numberCell(goal, "attempts", `Intentos en ${name}`, { min: 1 })}
          {!readOnly && <>
            {/* Sin la AREDL no se sabe en qué lugar de la lista va. */}
            <td><button aria-label={`Completé ${name}`} disabled={!lists.aredl.length} onClick={() => onComplete?.(goal)}>Lo completé</button></td>
            <td>
              <button aria-label={`Quitar ${name}`} onClick={async () => {
                if (await ask(`¿Quitar ${name} de tus pendientes?`, "Quitar", "Se borran el progreso y los intentos que anotaste. No se puede deshacer.", true)) actions.removeGoal(name);
              }}>Quitar</button>
            </td>
          </>}
        </tr>
        {started(goal) && <tr className="progress-row" style={tierStyle(level?.tier)}>
          <td colSpan={readOnly ? 5 : 7}><ProgressBar percent={goal.progress} /></td>
        </tr>}
      </Fragment>
    );
  }

  return (
    <div className="scroll compact played">
      {goals.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th data-sort="name">Nivel</th><th>Tier</th><th>AREDL</th><th>Progreso (%)</th><th>Intentos</th>
              {!readOnly && <><th /><th /></>}
            </tr>
          </thead>
          {/* Un solo array: al anotar el primer progreso, la fila cambia de grupo sin perder el foco. */}
          <tbody id="rows">
            {[
              active > 0 && heading("En progreso", active),
              ...goals.slice(0, active).map(row),
              active < goals.length && heading(readOnly ? "Quiere pasárselos" : "Quiero pasármelos", goals.length - active),
              ...goals.slice(active).map(row),
            ]}
          </tbody>
        </table>
      ) : (
        <p id="empty">
          Todavía no hay pendientes.{!readOnly && " Agrega arriba un nivel; si aún no lo empezaste, deja el progreso y los intentos vacíos."}
        </p>
      )}
    </div>
  );
}
