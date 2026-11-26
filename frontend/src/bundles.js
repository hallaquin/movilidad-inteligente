/** Finds where routes run along the same corridor, so they can be drawn as one multicolor line. */
const SAME_CORRIDOR_METERS = 60;
const MIN_SHARED_METERS = 300; // shorter than this is just two lines crossing
const STEP_METERS = 50;
const METERS_PER_DEGREE = 111320;

// Flat approximation, good enough for distances of a few hundred meters.
const toMeters = ([lat, lon]) => [
  lon * METERS_PER_DEGREE * Math.cos((lat * Math.PI) / 180),
  lat * 110540,
];

function distanceToSegment([px, py], [ax, ay], [bx, by]) {
  const dx = bx - ax;
  const dy = by - ay;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(px - ax - t * dx, py - ay - t * dy);
}

const isNear = (point, path) =>
  path.some((a, i) => i > 0 && distanceToSegment(point, path[i - 1], a) < SAME_CORRIDOR_METERS);

/** Adds vertices so that no segment is long, to cut paths precisely. */
function densify(path) {
  const points = [path[0]];
  for (let i = 1; i < path.length; i += 1) {
    const [aLat, aLon] = path[i - 1];
    const [bLat, bLon] = path[i];
    const [ax, ay] = toMeters(path[i - 1]);
    const [bx, by] = toMeters(path[i]);
    const parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / STEP_METERS));
    for (let k = 1; k <= parts; k += 1) {
      points.push([aLat + ((bLat - aLat) * k) / parts, aLon + ((bLon - aLon) * k) / parts]);
    }
  }
  return points;
}

/** Splits a path into runs of consecutive segments that share the corridor with the same lines. */
function splitRuns(path, others) {
  const points = densify(path);
  const runs = [];
  for (let i = 1; i < points.length; i += 1) {
    const middle = toMeters([
      (points[i - 1][0] + points[i][0]) / 2,
      (points[i - 1][1] + points[i][1]) / 2,
    ]);
    const near = others.filter((other) => isNear(middle, other.meters));
    const key = near.map((other) => other.index).join();
    const last = runs[runs.length - 1];
    if (last?.key === key) last.path.push(points[i]);
    else runs.push({ key, near, path: [points[i - 1], points[i]] });
  }
  for (const run of runs) {
    const meters = run.path.map(toMeters);
    const length = meters.reduce(
      (total, [x, y], i) => (i ? total + Math.hypot(x - meters[i - 1][0], y - meters[i - 1][1]) : 0), 0);
    if (length < MIN_SHARED_METERS) run.near = [];
  }
  return runs;
}

/**
 * Returns `single` pieces (one line alone) and `shared` pieces (with the lines on them).
 * A shared corridor is returned once, following the first of its lines.
 */
export function bundleLines(lines) {
  const indexed = lines.map((line, index) => ({
    line, index, meters: line.directions[0].path.map(toMeters),
  }));
  const single = [];
  const shared = [];
  for (const { line, index } of indexed) {
    const others = indexed.filter((other) => other.index !== index);
    line.directions.forEach((direction, d) => {
      splitRuns(direction.path, others).forEach((run, n) => {
        const piece = { key: `${line.id}-${d}-${n}`, line, path: run.path };
        if (!run.near.length) single.push(piece);
        else if (d === 0 && run.near.every((other) => other.index > index)) {
          shared.push({ ...piece, lines: [line, ...run.near.map((other) => other.line)] });
        }
      });
    });
  }
  return { single, shared };
}
