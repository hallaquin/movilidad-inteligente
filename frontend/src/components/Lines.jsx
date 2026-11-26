import { useEffect, useMemo } from "react";
import { CircleMarker, Polyline, Tooltip, useMap } from "react-leaflet";
import { bundleLines } from "../bundles.js";
import { WHOLE_COUNTRY } from "./Filters.jsx";
import SharedTrack from "./SharedTrack.jsx";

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
  // `lines` is a new array on every render; recompute only when its content changes.
  const ids = lines.map((line) => line.id).join();
  const { single, shared } = useMemo(() => bundleLines(lines), [ids]);

  return (
    <>
      <FitToView lines={allLines} area={area} only={only} />
      {single.map(({ key, line, path }) => (
        <Polyline
          key={key}
          positions={path}
          pathOptions={{ color: line.color, weight: line.type === "METRO" ? 7 : 6 }}
        />
      ))}
      {shared.map((track) => (
        <SharedTrack key={track.key} path={track.path} lines={track.lines} />
      ))}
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
