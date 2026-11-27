// Which lines a station screen has to show.

const NEIGHBOUR_METRES = 600; // a short walk
const MAX_NEIGHBOURS = 3;

/** Straight-line metres between two stops; precise enough at this scale. */
export function metresBetween(a, b) {
  const north = (b.lat - a.lat) * 111_320;
  const east = (b.lon - a.lon) * 111_320 * Math.cos((a.lat * Math.PI) / 180);
  return Math.hypot(north, east);
}

const stopsOf = (line) => line.directions.flatMap((d) => d.stops);

/** Station names of a city, for the chooser. */
export function stationNames(lines, area) {
  const names = lines.filter((l) => l.area === area).flatMap((l) => stopsOf(l).map((s) => s.name));
  return [...new Set(names)].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * `here`: lines stopping at the station. `near`: other lines with a stop a short walk away,
 * closest first.
 */
export function stationLines(lines, area, name) {
  const inArea = lines.filter((l) => l.area === area);
  const here = inArea.flatMap((line) => {
    const stop = stopsOf(line).find((s) => s.name === name);
    return stop ? [{ line, stop, metres: 0 }] : [];
  });
  if (!here.length) return { here, near: [] };
  const origin = here[0].stop;
  const near = inArea
    .filter((line) => !here.some((h) => h.line.id === line.id))
    .map((line) => {
      const stop = stopsOf(line).reduce((best, s) => (metresBetween(origin, s) < metresBetween(origin, best) ? s : best));
      return { line, stop, metres: metresBetween(origin, stop) };
    })
    .filter((n) => n.metres <= NEIGHBOUR_METRES)
    .sort((a, b) => a.metres - b.metres)
    .slice(0, MAX_NEIGHBOURS);
  return { here, near };
}
