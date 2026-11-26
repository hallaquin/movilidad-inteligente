"""Distances on the Earth and positions along a route."""
import math

EARTH_RADIUS_M = 6_371_000
Point = tuple[float, float]  # latitude, longitude


def haversine(a: Point, b: Point) -> float:
    """Great-circle distance in meters."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * EARTH_RADIUS_M * math.asin(math.sqrt(h))


def offsets(path: list[Point]) -> list[float]:
    """Distance travelled from the start of the path to each of its points."""
    travelled = [0.0]
    for a, b in zip(path, path[1:]):
        travelled.append(travelled[-1] + haversine(a, b))
    return travelled


def project(path: list[Point], travelled: list[float], point: Point) -> float:
    """Meters along the path at the place closest to a point (for example, a GPS fix)."""
    scale = math.cos(math.radians(point[0]))  # a degree of longitude is shorter than one of latitude
    best_offset, best_distance = 0.0, math.inf
    for i, (a, b) in enumerate(zip(path, path[1:])):
        dx, dy = (b[1] - a[1]) * scale, b[0] - a[0]
        px, py = (point[1] - a[1]) * scale, point[0] - a[0]
        length = dx * dx + dy * dy
        t = max(0.0, min(1.0, (px * dx + py * dy) / length)) if length else 0.0
        distance = (px - t * dx) ** 2 + (py - t * dy) ** 2
        if distance < best_distance:
            best_distance = distance
            best_offset = travelled[i] + t * (travelled[i + 1] - travelled[i])
    return best_offset
