import type { Records, RecordStatus } from "../domain/records";

export const RECORD_LABELS: Record<RecordStatus, string> = {
  approved: "Aprobado",
  considered: "En consideración",
  review: "En revisión",
  pending: "Pendiente",
  denied: "Rechazado",
};

interface Props {
  record: ReturnType<Records["get"]>;
  /** false: solo se conocen los aprobados. */
  complete: boolean;
}

export function RecordBadge({ record, complete }: Props) {
  if (record) return <span className={`record ${record.status}`} title={record.note ?? undefined}>{RECORD_LABELS[record.status]}</span>;
  return complete
    ? <span className="none">No</span>
    : <span className="none" title="No está aprobado. Para saber si está pendiente o rechazado, su dueño tiene que usar «Ver mis envíos»">Sin consultar</span>;
}
