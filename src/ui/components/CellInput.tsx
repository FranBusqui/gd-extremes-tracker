import { useEffect, useEffectEvent, useRef, type InputHTMLAttributes } from "react";

interface Props extends Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange"> {
  value: string | number | null;
  onCommit: (value: string | null) => void;
}

/** Celda editable: avisa cuando se confirma un valor válido, no con cada tecla. */
export function CellInput({ value, onCommit, ...props }: Props) {
  const ref = useRef<HTMLInputElement>(null);
  const saved = String(value ?? "");

  useEffect(() => {
    if (ref.current!.value !== saved) ref.current!.value = saved;
  }, [saved]);

  const commit = useEffectEvent((input: HTMLInputElement) => {
    // Al teclear el año, la fecha pasa por valores inválidos (0002, 0020…): se ignoran sin avisar.
    if (!(input.type === "date" ? input.checkValidity() : input.reportValidity())) return;
    onCommit(input.value || null);
  });

  // El onChange de React salta con cada tecla; el evento nativo "change", al confirmar.
  useEffect(() => {
    const input = ref.current!;
    const onChange = () => commit(input);
    input.addEventListener("change", onChange);
    return () => input.removeEventListener("change", onChange);
  }, []);

  function restoreInvalidDate() {
    const input = ref.current!;
    if (input.type === "date" && !input.checkValidity()) input.value = saved;
  }

  return <input ref={ref} onBlur={restoreInvalidDate} {...props} />;
}
