import { createService } from "../../shared/presentation/service";
import type { AccountService } from "../application/ports";

export const [AccountContext, useAccount] = createService<AccountService>();
