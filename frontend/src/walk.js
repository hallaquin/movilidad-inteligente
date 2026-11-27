// "Should I leave now?": compares the walk to the stop with the next arrivals.

const METRES_PER_SECOND = 1.2; // an unhurried adult
const DETOUR = 1.3; // streets are longer than the straight line
const MARGIN_SECONDS = 60; // to reach the platform without running
export const TOO_FAR_SECONDS = 30 * 60;

export const walkSeconds = (straightMetres) => (straightMetres * DETOUR) / METRES_PER_SECOND;

/**
 * Advice for one direction: leave now, leave in some minutes, or no unit can be caught.
 * `arrivals` come sorted, soonest first; `unitId` is the one the advice is about.
 */
export function departureAdvice(straightMetres, arrivals) {
  const walk = walkSeconds(straightMetres);
  const unit = arrivals.find((a) => a.seconds >= walk);
  if (!unit) return { kind: "none" };
  // Under a minute of slack means now.
  const minutes = Math.floor((unit.seconds - walk - MARGIN_SECONDS) / 60);
  return minutes < 1
    ? { kind: "now", unitId: unit.unit_id }
    : { kind: "later", minutes, unitId: unit.unit_id };
}
