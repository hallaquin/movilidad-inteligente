import { useEffect, useState } from "react";
import { fetchArrivals } from "../api.js";
import { formatDistance } from "../text.js";
import VehicleIcon from "./VehicleIcon.jsx";

const REFRESH_MS = 3000;

function waitText(seconds) {
  if (seconds === 0) return "¡Ya está!";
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
    <section>
      <h2><VehicleIcon type={line.type} color={line.color} /> {stop.name}</h2>
      <p className="muted">
        {line.name}
        {stop.distance_m !== undefined && ` · la más cercana, a ${formatDistance(stop.distance_m)}`}
      </p>
      {failed && <p className="error">No se pudo actualizar el tiempo de llegada.</p>}
      <div className="directions">
        {directions.map((direction) => (
          <div key={direction.direction}>
            <h3>Hacia {direction.headsign}</h3>
            {direction.arrivals.length === 0 ? (
              <p className="muted">No viene ninguno.</p>
            ) : (
              <ul className="arrivals">
                {direction.arrivals.map((arrival) => (
                  <li key={arrival.unit_id}>
                    <strong>{waitText(arrival.seconds)}</strong>
                    <VehicleIcon type={line.type} color={line.color} />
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
