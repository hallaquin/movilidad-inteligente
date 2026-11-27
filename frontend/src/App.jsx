import { useEffect, useState } from "react";
import { fetchNearest, fetchNetwork } from "./api.js";
import ArrivalsPanel from "./components/ArrivalsPanel.jsx";
import Filters, { WHOLE_COUNTRY } from "./components/Filters.jsx";
import FocusStop from "./components/FocusStop.jsx";
import Legend from "./components/Legend.jsx";
import Lines from "./components/Lines.jsx";
import SelectedStop from "./components/SelectedStop.jsx";
import StopSearch from "./components/StopSearch.jsx";
import TransitMap from "./components/TransitMap.jsx";
import Units from "./components/Units.jsx";
import UserPoint from "./components/UserPoint.jsx";
import useUnits from "./hooks/useUnits.js";
import { formatDistance } from "./text.js";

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
  const [only, setOnly] = useState(""); // id of the single line being shown, or all
  const [focus, setFocus] = useState(null); // stop the map must center on
  const [lowered, setLowered] = useState(false); // bottom panel put away to see more map

  const areas = [...new Set(lines.map((line) => line.area))];
  const ofType = lines.filter((line) => type === "ALL" || line.type === type);
  const inArea = (line) => area === WHOLE_COUNTRY || line.area === area;
  // Drawn in every city, unless a single line was chosen.
  const visible = ofType.filter((line) => (only ? line.id === only : !hidden.has(line.id)));
  const inLegend = ofType.filter((line) => (only ? line.id === only : inArea(line)));
  const findVisible = (id) => visible.find((line) => line.id === id);
  const nearbyVisible = nearby.filter((stop) => findVisible(stop.line_id));

  function changeArea(name) {
    setArea(name);
    setOnly("");
    clearSelection();
  }

  function clearSelection() {
    setPoint(null);
    setNearby([]);
    setSelected(null);
    setFocus(null);
  }

  function changeType(value) {
    setType(value);
    setOnly("");
  }

  function showOnly(id) {
    setOnly(id);
    setFocus(null);
    const line = lines.find((l) => l.id === id);
    if (!line) return;
    setArea(line.area);
    toggleOn(line.id);
    if (selected && selected.line_id !== id) clearSelection();
  }

  function toggleOn(id) {
    setHidden((current) => new Set([...current].filter((other) => other !== id)));
  }

  function goToStop(line, stop) {
    // Make sure the filters do not hide what was searched for.
    if (type !== "ALL" && line.type !== type) setType("ALL");
    if (only && only !== line.id) setOnly("");
    toggleOn(line.id);
    setArea(line.area);
    setPoint(null);
    setNearby([]);
    const chosen = { line_id: line.id, stop_id: stop.id, name: stop.name, lat: stop.lat, lon: stop.lon };
    setSelected(chosen);
    setFocus(chosen);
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
    setFocus(null);
    setPoint(coordinates);
    setLocationError("");
    try {
      const stops = await fetchNearest(coordinates);
      // Far from every line (another country or city): a "closest stop" would be absurd.
      if (stops[0].distance_m > 30000) {
        setNearby([]);
        setSelected(null);
        setLocationError("Aquí no hay paradas cerca. Toque el mapa en Caracas, Maracaibo o Valencia.");
        return;
      }
      setNearby(stops);
      const closest = lines.find((line) => line.id === stops[0].line_id);
      if (closest) setArea(closest.area);
      // Prefer a line that passes the filters.
      setSelected(stops.find((stop) => {
        const line = lines.find((l) => l.id === stop.line_id);
        return line && !hidden.has(line.id) && (type === "ALL" || line.type === type)
          && (!only || line.id === only);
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

  // Choosing a place or a stop brings the panel back, or the answer would not be seen.
  useEffect(() => setLowered(false), [point, selected?.line_id, selected?.stop_id]);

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
      <Filters areas={areas} area={area} onArea={changeArea} lines={ofType.filter(inArea)}
               only={only} onOnly={showOnly} type={type} onType={changeType}>
        <StopSearch lines={lines} onPick={goToStop} />
      </Filters>
      {failed && <p className="error">No se pudieron cargar las rutas. Recargue la página.</p>}
      {!live && <p className="error">Sin conexión en vivo. Reintentando…</p>}
      <TransitMap>
        <Lines lines={visible} allLines={lines} area={area} only={only}
               onSelect={(stop) => { setFocus(null); setSelected(stop); }} />
        <FocusStop stop={focus} />
        <SelectedStop stop={selectedLine ? selected : null} />
        <UserPoint point={point} nearest={nearbyVisible[0]} onPick={pickPoint} />
        <Units units={units} lines={visible} />
      </TransitMap>
      <div className={lowered ? "sheet lowered" : "sheet"}>
      <button type="button" className="lower-toggle" aria-expanded={!lowered} onClick={() => setLowered(!lowered)}
              aria-label={lowered ? "Mostrar información" : "Ver más mapa"}
              title={lowered ? "Mostrar información" : "Ver más mapa"}>
        <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor"
             strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <path d={lowered ? "M5 15 l7 -7 7 7" : "M5 9 l7 7 7 -7"} />
        </svg>
      </button>
      <div hidden={lowered}>
      <Legend lines={inLegend} hidden={hidden} onToggle={toggleLine} />
      <div className="panel">
        <div className="actions">
          <button type="button" onClick={useMyLocation}>Usar mi ubicación</button>
          <span className="muted">o toque el mapa</span>
        </div>
        {locationError && <p className="error" role="alert">{locationError}</p>}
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
                {lines.find((line) => line.id === stop.line_id)?.name}: {stop.name} · {formatDistance(stop.distance_m)}
              </button>
            ))}
          </div>
        )}
      </div>
      </div>
      </div>
    </>
  );
}
