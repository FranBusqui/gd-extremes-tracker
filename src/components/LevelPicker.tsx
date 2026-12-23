import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { isLegacy, type Level } from "../lib/entries";

interface Props {
  value: string;
  onChange: (name: string) => void;
  aredl: Level[];
  pointercrate: Level[];
}

const optionId = (level: Level) => `level-${level.id}`;

/** Buscador de niveles. No usa <datalist> porque Chrome muestra 512 opciones como máximo. */
export function LevelPicker({ value, onChange, aredl, pointercrate }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const list = useRef<HTMLUListElement>(null);

  const query = value.trim().toLowerCase();
  const matches = (level: Level) => level.name.toLowerCase().includes(query);
  const known = new Set(aredl.map(l => l.level_id));
  const current = open
    ? [...aredl.filter(l => !isLegacy(l)), ...pointercrate.filter(l => !known.has(l.level_id))].filter(matches)
    : [];
  const legacy = open ? aredl.filter(isLegacy).filter(matches) : [];
  const options = [...current, ...legacy];
  const expanded = options.length > 0;
  const activeLevel = options[active];
  const activeId = activeLevel && optionId(activeLevel);

  useEffect(() => {
    if (activeId) document.getElementById(activeId)?.scrollIntoView({ block: "nearest" });
    else if (list.current) list.current.scrollTop = 0;
  }, [activeId, query]);

  function toggle(next: boolean) {
    setOpen(next);
    setActive(-1);
  }

  function pick(level: Level) {
    onChange(level.name);
    toggle(false);
  }

  function onKeyDown(ev: KeyboardEvent) {
    if (ev.key === "Escape") toggle(false);
    else if (ev.key === "Enter") {
      if (activeLevel) {
        ev.preventDefault(); // elegir no envía el formulario
        pick(activeLevel);
      } else toggle(false);
    } else if (ev.key === "ArrowDown" || ev.key === "ArrowUp") {
      ev.preventDefault();
      if (!open) toggle(true);
      else if (ev.key === "ArrowDown") setActive((active + 1) % options.length || 0);
      else setActive(active <= 0 ? options.length - 1 : active - 1);
    }
  }

  const option = (level: Level) => (
    <li key={level.id} id={optionId(level)} role="option" aria-selected={level === activeLevel} onClick={() => pick(level)}>
      <span>{level.status === "MainList" ? `#${level.position}` : "—"}</span>
      {level.name}
    </li>
  );

  return (
    <div className="combo">
      <label>
        Nivel{" "}
        <input
          name="name" required autoComplete="off" role="combobox"
          aria-expanded={expanded} aria-controls="levels" aria-autocomplete="list" aria-activedescendant={activeId}
          value={value}
          onChange={ev => { onChange(ev.target.value); toggle(true); }}
          onClick={() => toggle(true)}
          onBlur={() => toggle(false)}
          onKeyDown={onKeyDown}
        />
      </label>
      {/* preventDefault: el campo conserva el foco al hacer clic en la lista */}
      <ul id="levels" ref={list} role="listbox" aria-label="Niveles" hidden={!expanded} onMouseDown={ev => ev.preventDefault()}>
        {current.map(option)}
        {legacy.length > 0 && <li className="legacy" role="presentation">legacy</li>}
        {legacy.map(option)}
      </ul>
    </div>
  );
}
