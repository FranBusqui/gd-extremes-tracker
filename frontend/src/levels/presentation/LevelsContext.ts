import { createService } from "../../shared/presentation/service";
import type { Levels } from "../application/levels";

export const [LevelsContext, useLevels] = createService<Levels>();
