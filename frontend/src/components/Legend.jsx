/** Legend of the lines on screen; each entry also shows or hides its line. */
export default function Legend({ lines, hidden, onToggle }) {
  if (!lines.length) return <p className="legend muted">No hay líneas de este tipo en la ciudad.</p>;
  return (
    <ul className="legend">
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
  );
}
