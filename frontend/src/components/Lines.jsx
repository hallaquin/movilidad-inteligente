import { useEffect } from "react";
import { CircleMarker, Polyline, Tooltip, useMap } from "react-leaflet";
import { WHOLE_COUNTRY } from "./Filters.jsx";

/** Zooms to a line, a city or the whole country, when it is first shown or changed. */
function FitToView({ lines, area, only }) {
  const map = useMap();
  useEffect(() => {
    const wanted = (line) => (only ? line.id === only : area === WHOLE_COUNTRY || line.area === area);
    const points = lines.filter(wanted)
      .flatMap((line) => line.directions.flatMap((d) => d.path));
    if (points.length) map.fitBounds(points, { padding: [20, 20] });
  }, [map, lines, area, only]);
  return null;
}

export default function Lines({ lines, allLines, area, only, onSelect }) {
  return (
    <>
      <FitToView lines={allLines} area={area} only={only} />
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
            bubblingMouseEvents={false} // a click on a stop must not move the user's point
            eventHandlers={{
              click: () => onSelect({
                line_id: line.id, stop_id: stop.id, name: stop.name, lat: stop.lat, lon: stop.lon,
              }),
            }}
          >
            <Tooltip>{stop.name}</Tooltip>
          </CircleMarker>
        )),
      )}
    </>
  );
}
