import { createService } from "../../shared/presentation/service";
import type { RecordSource } from "../application/ports";

export const [RecordsContext, useRecordSource] = createService<RecordSource>();
