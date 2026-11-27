"""Closest stop to a place, for every line of the same area."""
from .geo import haversine
from .network import NETWORK
from .schemas import NearbyStop


def nearest_stops(lat: float, lon: float) -> list[NearbyStop]:
    """The closest stop of each line, nearest first.

    Only lines of the area of the closest one: a station in another city is of no use.
    """
    result, areas = [], {}
    for line in NETWORK.lines:
        # Each direction has its own platform coordinates.
        distance, stop = min(
            ((haversine((lat, lon), (s.lat, s.lon)), s) for d in line.directions for s in d.stops),
            key=lambda pair: pair[0],
        )
        areas[line.id] = line.area
        result.append(NearbyStop(
            line_id=line.id, stop_id=stop.id, name=stop.name,
            lat=stop.lat, lon=stop.lon, distance_m=round(distance),
        ))
    result.sort(key=lambda s: s.distance_m)
    return [s for s in result if areas[s.line_id] == areas[result[0].line_id]]
