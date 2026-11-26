import L from "leaflet";
import { Polyline, useMap } from "react-leaflet";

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
export default function SharedTrack({ path, lines, zoom, stripe }) {
  const map = useMap();

  return lines.map((line, i) => (
    <Polyline
      key={line.id}
      positions={offsetPath(map, path, (i - (lines.length - 1) / 2) * stripe, zoom)}
      pathOptions={{ color: line.color, weight: stripe, lineCap: "butt" }}
    />
  ));
}
