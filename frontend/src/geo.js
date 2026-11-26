/** Compass bearing (degrees, 0 = north) from one [lat, lon] point to another. */
function bearing([lat1, lon1], [lat2, lon2]) {
  const east = (lon2 - lon1) * Math.cos((lat1 * Math.PI) / 180);
  return (Math.atan2(east, lat2 - lat1) * 180) / Math.PI;
}

/** Direction the route follows at the segment closest to a point. */
export function headingOnPath(path, lat, lon) {
  const scale = Math.cos((lat * Math.PI) / 180);
  let best = 0;
  let bestDistance = Infinity;
  for (let i = 0; i < path.length - 1; i += 1) {
    const [aLat, aLon] = path[i];
    const dx = (path[i + 1][1] - aLon) * scale;
    const dy = path[i + 1][0] - aLat;
    const px = (lon - aLon) * scale;
    const py = lat - aLat;
    const t = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1)));
    const distance = (px - t * dx) ** 2 + (py - t * dy) ** 2;
    if (distance < bestDistance) {
      best = i;
      bestDistance = distance;
    }
  }
  return bearing(path[best], path[best + 1]);
}
