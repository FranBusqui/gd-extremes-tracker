import { ask } from "../../shared/presentation/dialogs";

export const confirmUnknown = (name: string) =>
  ask(`¿Agregar "${name}" igual?`, "Agregar", "No lo encontré en la AREDL ni en el top 150 de Pointercrate.");
