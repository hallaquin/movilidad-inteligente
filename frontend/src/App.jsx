import { useEffect, useState } from "react";
import { fetchNearest, fetchNetwork } from "./api.js";
import ArrivalsPanel from "./components/ArrivalsPanel.jsx";
import Filters, { WHOLE_COUNTRY } from "./components/Filters.jsx";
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
  const [area, setArea] = useState("Caracas");
  const [type, setType] = useState("ALL");
  const [hidden, setHidden] = useState(() => new Set()); // lines switched off in the legend

  const areas = [...new Set(lines.map((line) => line.area))];
  const ofType = lines.filter((line) => type === "ALL" || line.type === type);
  const visible = ofType.filter((line) => !hidden.has(line.id)); // drawn in every city
  const inLegend = ofType.filter((line) => area === WHOLE_COUNTRY || line.area === area);
  const findVisible = (id) => visible.find((line) => line.id === id);
  const nearbyVisible = nearby.filter((stop) => findVisible(stop.line_id));

  function changeArea(name) {
    setArea(name);
    setPoint(null);
    setNearby([]);
    setSelected(null);
  }

  function toggleLine(id) {
    setHidden((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  useEffect(() => {
    fetchNetwork().then((network) => setLines(network.lines), () => setFailed(true));
  }, []);

  async function pickPoint(coordinates) {
    setPoint(coordinates);
    setLocationError("");
    try {
      const stops = await fetchNearest(coordinates);
      setNearby(stops);
      const closest = lines.find((line) => line.id === stops[0].line_id);
      if (closest) setArea(closest.area);
      // Prefer a line that passes the filters.
      setSelected(stops.find((stop) => {
        const line = lines.find((l) => l.id === stop.line_id);
        return line && !hidden.has(line.id) && (type === "ALL" || line.type === type);
      }) ?? null);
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

  const selectedLine = selected && findVisible(selected.line_id);
  // Other lines stopping at a station with the same name.
  const transfers = selected
    ? visible.filter((line) => line.id !== selected.line_id && line.area === selectedLine?.area
        && line.directions[0].stops.some((stop) => stop.id === selected.stop_id))
    : [];

  function selectTransfer(line) {
    const stop = line.directions[0].stops.find((s) => s.id === selected.stop_id);
    setSelected({ line_id: line.id, stop_id: stop.id, name: stop.name, lat: stop.lat, lon: stop.lon });
  }

  return (
    <>
      <header className="topbar">
        <img src="/logo-gob-mincyt.png" className="gov-logo"
             alt="República Bolivariana de Venezuela · Ministerio del Poder Popular para Ciencia y Tecnología" />
        <span className="brand">Transporte Público</span>
      </header>
      <Filters areas={areas} area={area} onArea={changeArea} type={type} onType={setType} />
      {failed && <p className="error">No se pudieron cargar las rutas. Recargue la página.</p>}
      {!live && <p className="error">Sin conexión en vivo. Reintentando…</p>}
      <TransitMap>
        <Lines lines={visible} allLines={lines} area={area} onSelect={setSelected} />
        <SelectedStop stop={selectedLine ? selected : null} />
        <UserPoint point={point} nearest={nearbyVisible[0]} onPick={pickPoint} />
        <Units units={units} lines={visible} />
      </TransitMap>
      <Legend lines={inLegend} hidden={hidden} onToggle={toggleLine} />
      <div className="panel">
        <div className="actions">
          <button type="button" onClick={useMyLocation}>Usar mi ubicación</button>
          <span className="muted">o toque el mapa para marcar un punto</span>
        </div>
        {locationError && <p className="error">{locationError}</p>}
        {nearbyVisible.length > 1 && (
          <div className="actions">
            {nearbyVisible.slice(0, 3).map((stop) => (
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
        {selectedLine && transfers.length > 0 && (
          <div className="actions">
            <span className="muted">También pasan por aquí:</span>
            {transfers.map((line) => (
              <button key={line.id} type="button" className="chip" onClick={() => selectTransfer(line)}>
                {line.name}
              </button>
            ))}
          </div>
        )}
      </div>
    </>
  );
}
