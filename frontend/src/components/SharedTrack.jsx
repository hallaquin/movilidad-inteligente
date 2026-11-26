import L from "leaflet";
import { useState } from "react";
import { Polyline, useMap, useMapEvents } from "react-leaflet";

const STRIPE_PIXELS = 4;

/** Moves a path sideways by a number of screen pixels at the given zoom. */
function offsetPath(map, path, pixels, zoom) {
  // Simplified first: vertices closer than a pixel make the sideways direction jitter.
  const points = L.LineUtil.simplify(path.map((p) => map.project(p, zoom)), 1);
  return points.map((point, i) => {
    const ahead = points[Math.min(i + 1, points.length - 1)];
    const behind = points[Math.max(i - 1, 0)];
    const along = ahead.subtract(behind);
    const length = Math.hypot(along.x, along.y) || 1;
    const sideways = L.point(-along.y / length, along.x / length).multiplyBy(pixels);
    return map.unproject(point.add(sideways), zoom);
  });
}

/** A corridor used by several lines: one thin stripe per line, side by side. */
export default function SharedTrack({ path, lines }) {
  const map = useMap();
  const [zoom, setZoom] = useState(() => map.getZoom());
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) });

  return lines.map((line, i) => (
    <Polyline
      key={line.id}
      positions={offsetPath(map, path, (i - (lines.length - 1) / 2) * STRIPE_PIXELS, zoom)}
      pathOptions={{ color: line.color, weight: STRIPE_PIXELS, lineCap: "butt" }}
    />
  ));
}
