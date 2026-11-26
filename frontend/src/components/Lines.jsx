import { useEffect } from "react";
import { CircleMarker, Polyline, Popup, useMap } from "react-leaflet";

/** Metro is drawn as a thick solid line; surface routes as a dashed one. */
const pathStyle = (line) =>
  line.type === "METRO" ? { weight: 7 } : { weight: 5, dashArray: "10 8" };

/** Zooms once so that every line is visible. */
function FitToLines({ lines }) {
  const map = useMap();
  useEffect(() => {
    const points = lines.flatMap((line) => line.directions.flatMap((d) => d.path));
    if (points.length) map.fitBounds(points, { padding: [20, 20] });
  }, [map, lines]);
  return null;
}

export default function Lines({ lines }) {
  return (
    <>
      <FitToLines lines={lines} />
      {lines.map((line) =>
        line.directions.map((direction) => (
          <Polyline
            key={`${line.id}-${direction.id}`}
            positions={direction.path}
            pathOptions={{ color: line.color, ...pathStyle(line) }}
          />
        )),
      )}
      {/* Both directions share their stops, so one marker per stop is enough. */}
      {lines.map((line) =>
        line.directions[0].stops.map((stop) => (
          <CircleMarker
            key={`${line.id}-${stop.id}`}
            center={[stop.lat, stop.lon]}
            radius={6}
            pathOptions={{ color: line.color, weight: 3, fillColor: "#fff", fillOpacity: 1 }}
          >
            <Popup>
              <strong>{stop.name}</strong>
              <br />
              {line.name}
            </Popup>
          </CircleMarker>
        )),
      )}
    </>
  );
}
