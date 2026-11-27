import { useEffect, useState } from "react";
import { fetchArrivals } from "../api.js";
import { formatDistance } from "../text.js";
import { departureAdvice, TOO_FAR_SECONDS, walkSeconds } from "../walk.js";
import DepartureAdvice from "./DepartureAdvice.jsx";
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
      {/* Only when the user marked where they are: the walk starts there. */}
      {stop.distance_m !== undefined && (
        <p className="walk">
          {walkSeconds(stop.distance_m) > TOO_FAR_SECONDS
            ? "Queda lejos para ir a pie."
            : `Caminando: ${Math.max(1, Math.round(walkSeconds(stop.distance_m) / 60))} min`}
        </p>
      )}
      {failed && <p className="error">No se pudo actualizar el tiempo de llegada.</p>}
      <div className="directions">
        {directions.map((direction) => {
          const walk = stop.distance_m === undefined ? null : walkSeconds(stop.distance_m);
          const walking = walk !== null && walk <= TOO_FAR_SECONDS;
          const target = walking ? departureAdvice(stop.distance_m, direction.arrivals).unitId : undefined;
          return (
          <div key={direction.direction}>
            <h3>Hacia {direction.headsign}</h3>
            {walking && direction.arrivals.length > 0 && (
              <DepartureAdvice distance={stop.distance_m} arrivals={direction.arrivals} />
            )}
            {direction.arrivals.length === 0 ? (
              <p className="muted">No viene ninguno.</p>
            ) : (
              <ul className="arrivals">
                {direction.arrivals.map((arrival) => (
                  <li key={arrival.unit_id}
                      className={!walking ? "" : arrival.unit_id === target ? "target"
                        : arrival.seconds < walk ? "missed" : ""}>
                    <strong>{waitText(arrival.seconds)}</strong>
                    {walking && arrival.seconds < walk && <span className="muted">No llega a tiempo</span>}
                    <VehicleIcon type={line.type} color={line.color} />
                  </li>
                ))}
              </ul>
            )}
          </div>
          );
        })}
      </div>
    </section>
  );
}
