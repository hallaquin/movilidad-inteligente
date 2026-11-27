import { useEffect, useState } from "react";
import { fetchArrivals, fetchNetwork } from "./api.js";
import StationMap from "./components/StationMap.jsx";
import VehicleIcon from "./components/VehicleIcon.jsx";
import { stationLines, stationNames } from "./station.js";

// Several screens may share one address: refreshing every 5 s stays well within the limit.
const REFRESH_MS = 5000;

const waitText = (seconds) => (seconds === 0 ? "En la estación" : seconds < 60 ? "Llegando" : `${Math.round(seconds / 60)} min`);

/** First screen: choose the station once; the choice stays in the address. */
function Chooser({ lines }) {
  const areas = [...new Set(lines.map((l) => l.area))];
  const [area, setArea] = useState("Caracas");
  return (
    <main className="station-chooser">
      <h1>¿En qué estación está esta pantalla?</h1>
      <form method="get" action="/estacion">
        <label>
          Ciudad
          <select name="ciudad" value={area} onChange={(e) => setArea(e.target.value)}>
            {areas.map((a) => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label>
          Estación
          <select name="estacion" required key={area}>
            {stationNames(lines, area).map((n) => <option key={n}>{n}</option>)}
          </select>
        </label>
        <button>Mostrar pantalla</button>
      </form>
    </main>
  );
}

/** Arrivals of each line at its stop; null while unknown, so old times are never shown. */
function useArrivals(stops) {
  const [data, setData] = useState({});
  const [failed, setFailed] = useState(false);
  const key = stops.map((s) => `${s.line.id}/${s.stop.id}`).join();

  useEffect(() => {
    if (!key) return undefined;
    let current = true;
    const load = () =>
      Promise.all(stops.map((s) => fetchArrivals(s.line.id, s.stop.id).then((r) => [s.line.id, r]))).then(
        (entries) => current && (setData(Object.fromEntries(entries)), setFailed(false)),
        () => current && (setData({}), setFailed(true)),
      );
    load();
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      current = false;
      clearInterval(timer);
    };
  }, [key]);

  return { data, failed };
}

function LineName({ line }) {
  return (
    <span className="station-line">
      <VehicleIcon type={line.type} color={line.color} /> {line.name}
    </span>
  );
}

function Board({ lines, area, name }) {
  const { here, near } = stationLines(lines, area, name);
  const { data, failed } = useArrivals([...here, ...near]);
  const [clock, setClock] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setClock(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  if (!here.length) return <Chooser lines={lines} />;
  const cards = here.reduce((sum, h) => sum + (data[h.line.id]?.length ?? 0), 0);

  return (
    <div className="station">
      <header>
        <h1>{name}</h1>
        <time>{clock.toLocaleTimeString("es-VE", { hour: "2-digit", minute: "2-digit" })}</time>
      </header>
      {failed && <p className="station-offline" role="alert">Sin conexión. Reintentando…</p>}

      <div className="station-body">
      <StationMap lines={[...here, ...near].map((s) => s.line)} station={here[0].stop} />
      <main className={`station-here ${cards > 3 ? "two" : ""}`}>
        {here.flatMap(({ line }) =>
          (data[line.id] ?? []).map((direction) => {
            const [first, ...rest] = direction.arrivals;
            return (
              <section key={`${line.id}-${direction.direction}`} style={{ borderColor: line.color }}>
                <LineName line={line} />
                <h2>→ {direction.headsign}</h2>
                {first ? (
                  <p className={`station-first ${first.seconds < 60 ? "arriving" : ""}`}>{waitText(first.seconds)}</p>
                ) : (
                  <p className="station-none">No viene ninguno</p>
                )}
                {rest.length > 0 && <p className="station-next">Después: {rest.map((a) => waitText(a.seconds)).join(" · ")}</p>}
              </section>
            );
          }))}
      </main>
      </div>

      {near.length > 0 && (
        <footer>
          <h2>Líneas vecinas</h2>
          <ul>
            {near.map(({ line, stop, metres }) => (
              <li key={line.id}>
                <LineName line={line} />
                <small>{stop.name} · a {Math.round(metres / 10) * 10} m</small>
                {(data[line.id] ?? []).map((direction) => (
                  <span className="station-near" key={direction.direction}>
                    → {direction.headsign}
                    <strong>{direction.arrivals[0] ? waitText(direction.arrivals[0].seconds) : "—"}</strong>
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </footer>
      )}
    </div>
  );
}

/** Full screen for a television at a station: /estacion?ciudad=Caracas&estacion=Plaza%20Venezuela */
export default function Station() {
  const [lines, setLines] = useState(null);
  const [failed, setFailed] = useState(false);
  const query = new URLSearchParams(window.location.search);

  useEffect(() => {
    let timer;
    // An unattended screen keeps trying until the server answers.
    const load = () =>
      fetchNetwork().then(
        (network) => (setLines(network.lines), setFailed(false)),
        () => (setFailed(true), (timer = setTimeout(load, REFRESH_MS))),
      );
    load();
    return () => clearTimeout(timer);
  }, []);

  if (!lines) return <p className="station-offline">{failed ? "Sin conexión. Reintentando…" : "Cargando…"}</p>;
  const name = query.get("estacion");
  if (!name) return <Chooser lines={lines} />;
  return <Board lines={lines} area={query.get("ciudad") ?? "Caracas"} name={name} />;
}
