import { useEffect, useRef, useState } from "react";
import { Icon } from "./Icons";

type Option = { value: string; label: string };

export function Dropdown({
  id,
  label,
  value,
  options,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: Option[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const search = useRef({ text: "", at: 0 });
  const selected = options.findIndex((option) => option.value === value);
  const listId = id + "-options";
  const show = () => {
    setActive(Math.max(0, selected));
    setOpen(true);
  };
  const choose = (index: number) => {
    if (!options[index]) return;
    setOpen(false);
    button.current?.focus();
    onChange(options[index].value);
  };

  useEffect(() => {
    if (!open) return;
    const outside = (event: Event) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("focusin", outside);
    };
  }, [open]);

  useEffect(() => {
    if (open)
      document
        .getElementById(listId + "-" + active)
        ?.scrollIntoView({ block: "nearest" });
  }, [open, active, listId]);

  return (
    <div className="dropdown" ref={root}>
      <button
        ref={button}
        id={id}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-controls={listId}
        aria-expanded={open}
        aria-activedescendant={open ? listId + "-" + active : undefined}
        className="dropdown-trigger"
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={(event) => {
          const { key } = event;
          if (key === "Escape" && open) {
            event.preventDefault();
            event.stopPropagation();
            setOpen(false);
          } else if (key === "Tab") {
            setOpen(false);
          } else if (key === "ArrowDown" || key === "ArrowUp") {
            event.preventDefault();
            if (!open) show();
            else
              setActive((index) =>
                Math.min(
                  options.length - 1,
                  Math.max(0, index + (key === "ArrowDown" ? 1 : -1)),
                ),
              );
          } else if (key === "Home" || key === "End") {
            event.preventDefault();
            setOpen(true);
            setActive(key === "Home" ? 0 : options.length - 1);
          } else if (key === "Enter" || key === " ") {
            event.preventDefault();
            if (open) choose(active);
            else show();
          } else if (
            key.length === 1 &&
            !event.ctrlKey &&
            !event.metaKey &&
            !event.altKey
          ) {
            const now = Date.now();
            const prefix =
              now - search.current.at < 600 ? search.current.text + key : key;
            search.current = { text: prefix, at: now };
            const match = options.findIndex((option) =>
              option.label
                .toLocaleLowerCase("pt-BR")
                .startsWith(prefix.toLocaleLowerCase("pt-BR")),
            );
            if (match >= 0) {
              event.preventDefault();
              setOpen(true);
              setActive(match);
            }
          }
        }}
      >
        <span>{options[selected]?.label || "Selecione"}</span>
        <Icon name="chevron" />
      </button>
      <ul
        id={listId}
        role="listbox"
        aria-label={label}
        aria-hidden={!open}
        inert={!open}
        className={`dropdown-options ${open ? "is-open" : ""}`}
      >
        {options.map((option, index) => (
          <li
            id={listId + "-" + index}
            key={option.value}
            role="option"
            aria-selected={option.value === value}
            className={index === active ? "active-option" : ""}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => choose(index)}
          >
            {option.label}
            {option.value === value && <Icon name="check" />}
          </li>
        ))}
      </ul>
    </div>
  );
}
