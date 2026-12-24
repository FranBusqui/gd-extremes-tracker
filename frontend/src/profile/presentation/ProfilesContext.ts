import { createService } from "../../shared/presentation/service";
import type { ProfileSource } from "../application/ports";

export const [ProfilesContext, useProfiles] = createService<ProfileSource>();
