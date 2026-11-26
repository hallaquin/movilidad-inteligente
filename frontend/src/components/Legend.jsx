import { useState } from "react";

/**
 * Legend of the lines on screen; each entry also shows or hides its line.
 * On phones it stays folded behind a button, to leave room for the map.
 */
export default function Legend({ lines, hidden, onToggle }) {
  const [open, setOpen] = useState(false);
  if (!lines.length) return <p className="legend muted">No hay líneas de este tipo en la ciudad.</p>;
  const shown = lines.filter((line) => !hidden.has(line.id)).length;
  return (
    <>
      <button type="button" className="legend-toggle" aria-expanded={open} onClick={() => setOpen(!open)}>
        Líneas en el mapa: {shown} de {lines.length} {open ? "▾" : "▸"}
      </button>
      <ul className={open ? "legend open" : "legend"}>
        {lines.map((line) => (
          <li key={line.id}>
            <button type="button" aria-pressed={!hidden.has(line.id)} onClick={() => onToggle(line.id)}>
              <span
                className="swatch"
                style={{ borderColor: line.color, borderStyle: line.type === "METRO" ? "solid" : "dashed" }}
              />
              {line.name}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
