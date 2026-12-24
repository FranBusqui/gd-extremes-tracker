import type { SaveProblem } from "../../application/ports";
import { useProblem } from "../TrackerContext";

const PROBLEMS: Record<SaveProblem, string> = {
  offline: "No pude guardar los últimos cambios. Sigo intentando; no cierres la página.",
  conflict: "Tu lista cambió en otro dispositivo y cargué esa versión. Revisa si falta tu último cambio.",
  expired: "Tu sesión venció y los últimos cambios no se guardaron. Guarda una copia desde tu lista y vuelve a entrar.",
  rejected: "El servidor no aceptó los últimos cambios. Guarda una copia desde tu lista y recarga la página.",
};

/** Avisa si el último cambio no se pudo guardar. */
export function ProblemAlert() {
  const problem = useProblem();
  return <p className="alert" role="alert">{problem && PROBLEMS[problem]}</p>;
}
