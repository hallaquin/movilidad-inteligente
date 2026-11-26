"""Estimated arrival of the next units at a stop.

time = distance left along the route / recent average speed
       + dwell time at each stop in between
"""
from . import fleet
from .geo import offsets, project
from .network import NETWORK
from .schemas import Arrival, Direction, DirectionArrivals, Line, Unit

# Used until a unit has reported some movement (km/h) and average time at a stop (s).
DEFAULT_SPEED = {"METRO": 40.0, "SURFACE": 18.0}
DWELL_SECONDS = {"METRO": 22.0, "SURFACE": 17.0}
AT_STOP_METERS = 30  # GPS tolerance to consider a unit is at a stop

MEASURES = {(line.id, d.id): offsets(d.path) for line in NETWORK.lines for d in line.directions}


def unit_offset(line: Line, direction: Direction, unit: Unit) -> float:
    return project(direction.path, MEASURES[line.id, direction.id], (unit.lat, unit.lon))


def stops_between(direction: Direction, start: float, end: float) -> int:
    return sum(start + AT_STOP_METERS < s.offset_m < end - AT_STOP_METERS for s in direction.stops)


def travel_seconds(meters: float, speed_kmh: float, stops: int, dwell: float) -> float:
    return meters / (speed_kmh / 3.6) + stops * dwell


def estimate(line: Line, direction: Direction, target: float, unit: Unit,
             speed_kmh: float) -> tuple[float, int] | None:
    """(seconds, meters) until the unit reaches `target` meters of `direction`."""
    dwell = DWELL_SECONDS[line.type]
    current = line.directions[unit.direction]
    position = unit_offset(line, current, unit)
    stopped_here = unit.speed_kmh == 0 and any(
        abs(s.offset_m - position) <= AT_STOP_METERS for s in current.stops)
    leaving = dwell / 2 if stopped_here else 0.0  # on average it is halfway through its stop

    if unit.direction == direction.id:
        remaining = target - position
        if remaining < -AT_STOP_METERS:
            return None  # already passed
        if abs(remaining) <= AT_STOP_METERS:
            return 0.0, 0
        stops = stops_between(current, position, target)
        return travel_seconds(remaining, speed_kmh, stops, dwell) + leaving, round(remaining)

    # Going the other way: it finishes its trip, turns around and comes back.
    to_terminal = max(current.length_m - position, 0.0)
    remaining = to_terminal + target
    stops = (stops_between(current, position, current.length_m)
             + stops_between(direction, 0, target)
             + (1 if target > AT_STOP_METERS else 0))  # the stop at the terminal
    return travel_seconds(remaining, speed_kmh, stops, dwell) + leaving, round(remaining)


def arrivals(line: Line, stop_id: str, units: list[Unit], limit: int = 3) -> list[DirectionArrivals]:
    """Next units at a stop, for each direction that departs from it."""
    result = []
    for direction in line.directions:
        stop = next((s for s in direction.stops if s.id == stop_id), None)
        if stop is None or stop is direction.stops[-1]:
            continue  # end of the line: nothing to board towards this terminal
        found = []
        for unit in units:
            if unit.line_id != line.id:
                continue
            speed = fleet.average_speed(unit.unit_id) or DEFAULT_SPEED[line.type]
            estimated = estimate(line, direction, stop.offset_m, unit, speed)
            if estimated:
                seconds, meters = estimated
                found.append(Arrival(unit_id=unit.unit_id, seconds=round(seconds), distance_m=meters,
                                     turns_around=unit.direction != direction.id))
        result.append(DirectionArrivals(
            direction=direction.id,
            headsign=direction.headsign,
            arrivals=sorted(found, key=lambda a: a.seconds)[:limit],
        ))
    return result
