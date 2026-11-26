/** Finds where routes run along the same corridor, so they can be drawn as one multicolor line. */
const SAME_CORRIDOR_METERS = 20;
const MIN_SHARED_METERS = 300; // shorter than this is just two lines crossing
const STEP_METERS = 50;
const TOUCHING_METERS = 3;
const MAX_JOIN_METERS = 400;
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

function distanceToPath(point, path) {
  let best = Infinity;
  for (let i = 1; i < path.length; i += 1) {
    best = Math.min(best, distanceToSegment(point, path[i - 1], path[i]));
  }
  return best;
}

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
    const near = others.filter((other) => distanceToPath(middle, other.meters) < SAME_CORRIDOR_METERS);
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

/** The [lat, lon] on a path that is closest to a point. */
function closestOn(point, path) {
  const [px, py] = toMeters(point);
  let best;
  let bestDistance = Infinity;
  for (let i = 1; i < path.length; i += 1) {
    const [ax, ay] = toMeters(path[i - 1]);
    const [bx, by] = toMeters(path[i]);
    const dx = bx - ax;
    const dy = by - ay;
    const t = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)));
    const distance = Math.hypot(px - ax - t * dx, py - ay - t * dy);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = [0, 1].map((k) => path[i - 1][k] + (path[i][k] - path[i - 1][k]) * t);
    }
  }
  return best;
}

/**
 * A branch counts as shared while it is still close to the corridor it leaves, so that part
 * is not drawn. This returns it, starting where the branch begins and going away from the
 * `owner` that draws the corridor, until the two actually touch.
 */
function joinPoints(skipped, owner) {
  const ownerMeters = owner.map(toMeters);
  let meters = 0;
  for (let i = 0; i < skipped.length; i += 1) {
    if (distanceToPath(toMeters(skipped[i]), ownerMeters) < TOUCHING_METERS) return skipped.slice(0, i + 1);
    if (i) {
      const [ax, ay] = toMeters(skipped[i - 1]);
      const [bx, by] = toMeters(skipped[i]);
      meters += Math.hypot(bx - ax, by - ay);
      if (meters > MAX_JOIN_METERS) break;
    }
  }
  // A parallel track that never touches: leave it out and step across to the corridor.
  return [skipped[0], closestOn(skipped[0], owner)];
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
      const runs = splitRuns(direction.path, others);
      // Another line draws this run, or this line's first direction already did.
      const skipped = (run) =>
        run.near.length > 0 && (d !== 0 || run.near.some((other) => other.index < index));

      runs.forEach((run, n) => {
        if (skipped(run)) return;
        let { path } = run;
        const before = runs[n - 1];
        const after = runs[n + 1];
        if (before && skipped(before)) {
          const join = joinPoints([...before.path].reverse(), before.near[0].line.directions[0].path);
          path = [...join.reverse(), ...path.slice(1)];
        }
        if (after && skipped(after)) {
          path = [...path, ...joinPoints(after.path, after.near[0].line.directions[0].path).slice(1)];
        }
        const piece = { key: `${line.id}-${d}-${n}`, line, path };
        if (!run.near.length) single.push(piece);
        else shared.push({ ...piece, lines: [line, ...run.near.map((other) => other.line)] });
      });
    });
  }
  return { single, shared };
}
