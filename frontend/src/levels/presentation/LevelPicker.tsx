import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import type { Level, Lists } from "../domain/levels";
import { TierBadge } from "./TierBadge";

interface Props {
  value: string;
  onChange: (name: string) => void;
  lists: Lists;
}

const optionId = (level: Level) => `level-${level.id}`;

/** Buscador de niveles. No usa <datalist> porque Chrome muestra 512 opciones como máximo. */
export function LevelPicker({ value, onChange, lists: { aredl, pointercrate } }: Props) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [withUnrated, setWithUnrated] = useState(false);
  const list = useRef<HTMLUListElement>(null);
  const input = useRef<HTMLInputElement>(null);

  const query = value.trim().toLowerCase();
  const matches = (level: Level) => level.name.toLowerCase().includes(query);
  const known = new Set(aredl.map(l => l.levelId));
  const ranked = open ? aredl.filter(l => !l.legacy && matches(l)) : [];
  const unrated = open && withUnrated ? pointercrate.filter(l => l.unratedBy !== undefined && matches(l)) : [];
  const onlyPointercrate = open ? pointercrate.filter(l => l.unratedBy === undefined && !known.has(l.levelId) && matches(l)) : [];
  const legacy = open ? aredl.filter(l => l.legacy && matches(l)) : [];
  const options = [...unrated, ...ranked, ...onlyPointercrate, ...legacy];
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

  const option = (level: Level, position = "—") => (
    <li key={level.id} id={optionId(level)} role="option" aria-selected={level === activeLevel} onClick={() => pick(level)}>
      <span>{position}</span>
      {level.name}
      <TierBadge tier={level.tier} />
    </li>
  );

  return (
    <div className="combo">
      <label>
        Nivel{" "}
        <input
          ref={input} name="name" required maxLength={200} autoComplete="off" role="combobox"
          aria-expanded={expanded} aria-controls="levels" aria-autocomplete="list" aria-activedescendant={activeId}
          value={value}
          onChange={ev => { onChange(ev.target.value); toggle(true); }}
          onClick={() => toggle(true)}
          onBlur={() => toggle(false)}
          onKeyDown={onKeyDown}
        />
      </label>
      {/* form="": así, vaciar el formulario al agregar un nivel no la desmarca. */}
      <label className="with-unrated">
        <input type="checkbox" form="" checked={withUnrated} onChange={ev => {
          setWithUnrated(ev.target.checked);
          input.current!.focus();
          toggle(true);
        }} />
        Incluir sin rate (Rated+)
      </label>
      {/* preventDefault: el campo conserva el foco al hacer clic en la lista */}
      <ul id="levels" ref={list} role="listbox" aria-label="Niveles" hidden={!expanded} onMouseDown={ev => ev.preventDefault()}>
        {unrated.length > 0 && <li className="legacy" role="presentation">sin rate (Rated+)</li>}
        {unrated.map(level => option(level, `#${level.position}`))}
        {unrated.length > 0 && ranked.length > 0 && <li className="legacy" role="presentation">AREDL</li>}
        {ranked.map(level => option(level, `#${level.position}`))}
        {onlyPointercrate.map(level => option(level))}
        {legacy.length > 0 && <li className="legacy" role="presentation">legacy</li>}
        {legacy.map(level => option(level))}
      </ul>
    </div>
  );
}
