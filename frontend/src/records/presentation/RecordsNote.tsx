interface Props {
  /** Cuándo se consultaron los envíos. null: nunca. */
  checkedAt: string | null;
}

/** Los aprobados se saben siempre; el resto, solo cuando su dueño los consulta con su clave. */
export function RecordsNote({ checkedAt }: Props) {
  return (
    <p className="records-note">
      {checkedAt
        ? <>Estados pendientes y rechazados al {new Date(checkedAt).toLocaleDateString("es")}: no se actualizan solos, solo con «Ver mis envíos». Los aprobados sí.</>
        : <>Solo se conocen los récords aprobados en la AREDL. Usa «Ver mis envíos» para saber cuáles están pendientes o rechazados.</>}
    </p>
  );
}
