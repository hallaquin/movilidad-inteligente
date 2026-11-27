"""Last known position of every unit, kept in memory (single backend process)."""
import time
from collections import defaultdict, deque

from .config import STALE_AFTER_SECONDS
from .network import NETWORK
from .schemas import Telemetry, Unit

ROUTES = {(line.id, direction.id) for line in NETWORK.lines for direction in line.directions}

# How many recent moving speeds are averaged (30 reports is one minute at 2 s each).
SPEED_SAMPLES = 30

_reports: dict[str, tuple[float, Telemetry]] = {}
_speeds: dict[str, deque[float]] = defaultdict(lambda: deque(maxlen=SPEED_SAMPLES))


def report(telemetry: Telemetry) -> None:
    _reports[telemetry.unit_id] = (time.monotonic(), telemetry)
    if telemetry.speed_kmh > 0:  # stops are counted apart, as dwell time
        _speeds[telemetry.unit_id].append(telemetry.speed_kmh)


def average_speed(unit_id: str) -> float | None:
    """Recent average speed in km/h while moving, or None if it has not moved yet."""
    samples = _speeds.get(unit_id)
    return sum(samples) / len(samples) if samples else None


def active_units() -> list[Unit]:
    now = time.monotonic()
    for unit_id, (received, _) in list(_reports.items()):
        if now - received > STALE_AFTER_SECONDS:
            del _reports[unit_id]
            _speeds.pop(unit_id, None)
    return [
        Unit(**telemetry.model_dump(), seconds_ago=int(now - received))
        for _, (received, telemetry) in sorted(_reports.items())
    ]
