import { useEffect } from "react";
import { CircleMarker, Polyline, Popup, useMap } from "react-leaflet";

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
            pathOptions={{ color: line.color, weight: line.type === "METRO" ? 7 : 6 }}
          />
        )),
      )}
      {/* Surface routes look dashed: a white stripe over the line. Dashing the line itself
          would not work, because the two directions fill each other's gaps. */}
      {lines.filter((line) => line.type === "SURFACE").map((line) => (
        <Polyline
          key={`${line.id}-stripe`}
          positions={line.directions[0].path}
          pathOptions={{ color: "#fff", weight: 2, dashArray: "8 10" }}
          interactive={false}
        />
      ))}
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
