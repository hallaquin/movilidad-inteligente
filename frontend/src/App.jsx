import { useEffect, useState } from "react";
import { fetchNearest, fetchNetwork } from "./api.js";
import ArrivalsPanel from "./components/ArrivalsPanel.jsx";
import Legend from "./components/Legend.jsx";
import Lines from "./components/Lines.jsx";
import SelectedStop from "./components/SelectedStop.jsx";
import TransitMap from "./components/TransitMap.jsx";
import Units from "./components/Units.jsx";
import UserPoint from "./components/UserPoint.jsx";
import useUnits from "./hooks/useUnits.js";

export default function App() {
  const [lines, setLines] = useState([]);
  const [failed, setFailed] = useState(false);
  const { units, live } = useUnits();
  const [point, setPoint] = useState(null);
  const [nearby, setNearby] = useState([]); // closest stop of each line, nearest first
  const [selected, setSelected] = useState(null);
  const [locationError, setLocationError] = useState("");

  useEffect(() => {
    fetchNetwork().then((network) => setLines(network.lines), () => setFailed(true));
  }, []);

  async function pickPoint(coordinates) {
    setPoint(coordinates);
    setLocationError("");
    try {
      const stops = await fetchNearest(coordinates);
      setNearby(stops);
      setSelected(stops[0]);
    } catch {
      setLocationError("No se pudo buscar la parada más cercana.");
    }
  }

  function useMyLocation() {
    const unavailable = () =>
      setLocationError("No se pudo obtener su ubicación. Toque el mapa para marcar un punto.");
    if (!navigator.geolocation) return unavailable();
    navigator.geolocation.getCurrentPosition(
      (position) => pickPoint([position.coords.latitude, position.coords.longitude]),
      unavailable,
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  const selectedLine = selected && lines.find((line) => line.id === selected.line_id);

  return (
    <>
      <header className="topbar">
        <img src="/logo-gob-mincyt.png" className="gov-logo"
             alt="República Bolivariana de Venezuela · Ministerio del Poder Popular para Ciencia y Tecnología" />
        <span className="brand">Transporte Caracas</span>
      </header>
      {failed && <p className="error">No se pudieron cargar las rutas. Recargue la página.</p>}
      {!live && <p className="error">Sin conexión en vivo. Reintentando…</p>}
      <TransitMap>
        <Lines lines={lines} onSelect={setSelected} />
        <SelectedStop stop={selected} />
        <UserPoint point={point} nearest={nearby[0]} onPick={pickPoint} />
        <Units units={units} lines={lines} />
      </TransitMap>
      <Legend lines={lines} />
      <div className="panel">
        <div className="actions">
          <button type="button" onClick={useMyLocation}>Usar mi ubicación</button>
          <span className="muted">o toque el mapa para marcar un punto</span>
        </div>
        {locationError && <p className="error">{locationError}</p>}
        {nearby.length > 1 && (
          <div className="actions">
            {nearby.map((stop) => (
              <button
                key={stop.line_id}
                type="button"
                className="chip"
                aria-pressed={selected?.line_id === stop.line_id && selected?.stop_id === stop.stop_id}
                onClick={() => setSelected(stop)}
              >
                {lines.find((line) => line.id === stop.line_id)?.name}: {stop.name} · {stop.distance_m} m
              </button>
            ))}
          </div>
        )}
        {selectedLine && <ArrivalsPanel stop={selected} line={selectedLine} />}
      </div>
    </>
  );
}
