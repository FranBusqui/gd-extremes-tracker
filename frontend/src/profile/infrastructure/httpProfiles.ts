import { getJson, orNull } from "../../shared/infrastructure/http";
import type { Profile, ProfileSource } from "../application/ports";

export const httpProfiles: ProfileSource = {
  profile: id => orNull(getJson<Profile>(`/api/profiles/${encodeURIComponent(id)}`)),
};
