"""Closest stop to a place, for every line."""
from .geo import haversine
from .network import NETWORK
from .schemas import NearbyStop


def nearest_stops(lat: float, lon: float) -> list[NearbyStop]:
    """The closest stop of each line, nearest first."""
    result = []
    for line in NETWORK.lines:
        # Each direction has its own platform coordinates.
        distance, stop = min(
            ((haversine((lat, lon), (s.lat, s.lon)), s) for d in line.directions for s in d.stops),
            key=lambda pair: pair[0],
        )
        result.append(NearbyStop(
            line_id=line.id, stop_id=stop.id, name=stop.name,
            lat=stop.lat, lon=stop.lon, distance_m=round(distance),
        ))
    return sorted(result, key=lambda s: s.distance_m)
