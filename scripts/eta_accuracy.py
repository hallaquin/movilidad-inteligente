"""Measures how accurate the arrival estimate is, inside the simulation.

It asks for an estimate, keeps the simulator running until the unit really arrives and
compares both times. It runs offline, without the server.

Usage: backend/.venv/bin/python scripts/eta_accuracy.py
"""
import random
import statistics
import sys
from pathlib import Path

ROOT = Path(__file__).parent.parent
sys.path[:0] = [str(ROOT / "backend"), str(ROOT / "simulator")]

import simulator  # noqa: E402
from app import eta, fleet  # noqa: E402
from app.network import NETWORK  # noqa: E402
from app.schemas import Telemetry, Unit  # noqa: E402

STEP_SECONDS = 2
STEPS = 4000
BANDS = [("menos de 5 min", 300), ("de 5 a 15 min", 900), ("más de 15 min", float("inf"))]


def main():
    random.seed(7)
    lines = {line.id: line for line in NETWORK.lines}
    vehicles = simulator.build_fleet(NETWORK.model_dump())
    pending, results, clock = [], {}, 0

    for step in range(STEPS):
        clock += STEP_SECONDS
        for vehicle in vehicles:
            speed = vehicle.advance(STEP_SECONDS)
            report = vehicle.report(speed)
            fleet.report(Telemetry(**report))

            for item in [p for p in pending if p[0] is vehicle]:
                _, direction, target, asked_at, predicted = item
                if vehicle.direction == direction and vehicle.offset >= target - 1:
                    band = next(name for name, limit in BANDS if predicted < limit)
                    results.setdefault((vehicle.line["type"], band), []).append((clock - asked_at, predicted))
                    pending.remove(item)

            if step > 100 and random.random() < 0.01:
                direction = lines[vehicle.line["id"]].directions[vehicle.direction]
                # The terminal is left out: units turn around as soon as they reach it.
                ahead = [s for s in direction.stops[:-1] if s.offset_m > vehicle.offset + 100]
                if ahead:
                    stop = random.choice(ahead)
                    estimated = eta.estimate(
                        lines[vehicle.line["id"]], direction, stop.offset_m,
                        Unit(**report, seconds_ago=0), fleet.average_speed(vehicle.unit_id) or 30,
                    )
                    if estimated:
                        pending.append((vehicle, vehicle.direction, stop.offset_m, clock, estimated[0]))

    for kind in ("METRO", "SURFACE"):
        for band, _ in BANDS:
            samples = results.get((kind, band), [])
            if samples:
                errors = [abs(real - predicted) for real, predicted in samples]
                print(f"{kind:8} {band:15} muestras={len(samples):4} "
                      f"error medio={statistics.mean(errors):4.0f} s  mediana={statistics.median(errors):4.0f} s")


if __name__ == "__main__":
    main()
