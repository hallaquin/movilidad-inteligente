import { useState } from "react";
import { normalize } from "../text.js";

const MAX_RESULTS = 8;

/** Finds a stop by name in every city. */
export default function StopSearch({ lines, onPick }) {
  const [query, setQuery] = useState("");
  const wanted = normalize(query);
  const results = wanted.length < 2 ? [] : lines.flatMap((line) =>
    line.directions[0].stops
      .filter((stop) => normalize(stop.name).includes(wanted))
      .map((stop) => ({ line, stop })),
  ).slice(0, MAX_RESULTS);

  function pick(result) {
    setQuery("");
    onPick(result.line, result.stop);
  }

  return (
    <form
      className="search"
      role="search"
      onSubmit={(event) => {
        event.preventDefault();
        if (results.length) pick(results[0]);
      }}
    >
      <input
        type="search"
        aria-label="Buscar parada"
        placeholder="Buscar parada…"
        maxLength={40}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        onKeyDown={(event) => event.key === "Escape" && setQuery("")}
      />
      {wanted.length >= 2 && (
        <ul className="results">
          {results.length === 0 && <li className="muted">No se encontraron paradas.</li>}
          {results.map((result) => (
            <li key={`${result.line.id}-${result.stop.id}`}>
              <button type="button" onClick={() => pick(result)}>
                <span className="dot" style={{ background: result.line.color }} />
                <strong>{result.stop.name}</strong>
                <span className="muted">{result.line.name} · {result.line.area}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  );
}
