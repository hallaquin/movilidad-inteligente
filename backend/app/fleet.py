"""Last known position of every unit, kept in memory (single backend process)."""
import time

from .config import STALE_AFTER_SECONDS
from .network import NETWORK
from .schemas import Telemetry, Unit

ROUTES = {(line.id, direction.id) for line in NETWORK.lines for direction in line.directions}

_reports: dict[str, tuple[float, Telemetry]] = {}


def report(telemetry: Telemetry) -> None:
    _reports[telemetry.unit_id] = (time.monotonic(), telemetry)


def active_units() -> list[Unit]:
    now = time.monotonic()
    for unit_id, (received, _) in list(_reports.items()):
        if now - received > STALE_AFTER_SECONDS:
            del _reports[unit_id]
    return [
        Unit(**telemetry.model_dump(), seconds_ago=int(now - received))
        for _, (received, telemetry) in sorted(_reports.items())
    ]
