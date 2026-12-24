import { useState } from "react";
import { useLists } from "../../levels/presentation/useLists";
import type { Goal } from "../../list/domain/goal";
import { ProblemAlert } from "../../list/presentation/ProblemAlert";
import { GoalForm } from "./GoalForm";
import { useGoalActions, useGoals } from "./GoalsContext";
import { GoalsTable } from "./GoalsTable";

/** Los niveles que está jugando y los que quiere pasarse. */
export function GoalsPage({ notice }: { notice: string }) {
  const actions = useGoalActions();
  const goals = useGoals();
  const [status, setStatus] = useState("Cargando las listas…");
  const lists = useLists(setStatus);

  function complete(goal: Goal) {
    if (!confirm(`¿Completaste ${goal.name}? Pasa a tu lista con la fecha de hoy.`)) return;
    actions.completeGoal(goal, lists);
    setStatus(`¡GG! ${goal.name} ya está en tu lista. Ahí puedes corregir la fecha y agregar el enjoyment.`);
  }

  return (
    <main className="narrow">
      <a className="back" href={location.pathname}>Ir a mi lista</a>
      <header>
        <div>
          <h1>Mis pendientes</h1>
          <p>Los niveles que estás jugando y los que quieres pasarte. Se ven en tu perfil si es público.</p>
        </div>
      </header>
      {notice && <p className="alert">{notice}</p>}
      <ProblemAlert />
      <GoalForm lists={lists} />
      <p id="status" role="status">{status}</p>
      <GoalsTable goals={goals} lists={lists} onComplete={complete} />
    </main>
  );
}
