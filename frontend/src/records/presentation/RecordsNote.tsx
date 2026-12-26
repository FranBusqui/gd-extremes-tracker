interface Props {
  /** Cuándo se consultaron los envíos. null: nunca. undefined: todavía no se sabe, y solo ocupa su lugar. */
  checkedAt: string | null | undefined;
  /** Para perfiles: sin decir cómo actualizarlos. */
  readOnly?: boolean;
}

/** Los aprobados se saben siempre; el resto, solo cuando su dueño los consulta con su clave. */
export function RecordsNote({ checkedAt, readOnly = false }: Props) {
  const day = checkedAt && new Date(checkedAt).toLocaleDateString("es");
  return (
    <p className="records-note">
      {checkedAt !== undefined && (day
        ? `Los récords aprobados se actualizan solos. Los pendientes y rechazados son del ${day}${readOnly ? "" : ": usa «Ver mis envíos» para ponerlos al día"}.`
        : `Solo se conocen los récords aprobados en la AREDL.${readOnly ? "" : " Usa «Ver mis envíos» para saber cuáles están pendientes o rechazados."}`)}
    </p>
  );
}
