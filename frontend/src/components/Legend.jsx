export default function Legend({ lines }) {
  return (
    <ul className="legend">
      {lines.map((line) => (
        <li key={line.id}>
          <span
            className="swatch"
            style={{ borderColor: line.color, borderStyle: line.type === "METRO" ? "solid" : "dashed" }}
          />
          {line.name}
          <span className="muted">{line.type === "METRO" ? "Subterráneo" : "Superficie"}</span>
        </li>
      ))}
    </ul>
  );
}
