import { useEffect, useState } from "react";
import { fetchArrivals } from "../api.js";

const REFRESH_MS = 3000;

function waitText(seconds) {
  if (seconds === 0) return "En la parada";
  if (seconds < 60) return "Llegando";
  return `${Math.round(seconds / 60)} min`;
}

/** Next arrivals at the selected stop, refreshed every few seconds. */
export default function ArrivalsPanel({ stop, line }) {
  const [directions, setDirections] = useState([]);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true; // ignore answers that arrive after changing stops
    const load = () =>
      fetchArrivals(stop.line_id, stop.stop_id).then(
        (result) => current && (setDirections(result), setFailed(false)),
        () => current && setFailed(true),
      );
    setDirections([]);
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [stop.line_id, stop.stop_id]);

  return (
    <section aria-live="polite">
      <h2>{stop.name}</h2>
      <p className="muted">
        {line.name}
        {stop.distance_m !== undefined && ` · parada más cercana, a ${stop.distance_m} m en línea recta`}
      </p>
      {failed && <p className="error">No se pudo actualizar el tiempo de llegada.</p>}
      <div className="directions">
        {directions.map((direction) => (
          <div key={direction.direction}>
            <h3>Hacia {direction.headsign}</h3>
            {direction.arrivals.length === 0 ? (
              <p className="muted">Sin unidades en camino.</p>
            ) : (
              <ul className="arrivals">
                {direction.arrivals.map((arrival) => (
                  <li key={arrival.unit_id}>
                    <strong>{waitText(arrival.seconds)}</strong>
                    <span className="muted">{arrival.unit_id}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
