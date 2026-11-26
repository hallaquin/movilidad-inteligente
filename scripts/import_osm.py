"""Builds backend/app/data/network.json from OpenStreetMap route relations.

Usage: python3 scripts/import_osm.py
Data © OpenStreetMap contributors, ODbL: https://www.openstreetmap.org/copyright
"""
import json
import math
import re
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

OVERPASS = "https://overpass-api.de/api/interpreter"
OUTPUT = Path(__file__).parent.parent / "backend/app/data/network.json"

# One relation per direction. Metro Line 2 has two branches, listed as two lines.
LINES = [
    {"id": "metro-l1", "name": "Metro Línea 1", "area": "Caracas", "type": "METRO",
     "color": "#e8711a", "relations": [5130935, 5130934]},
    {"id": "metro-l2", "name": "Metro Línea 2", "area": "Caracas", "type": "METRO",
     "color": "#2e8b3d", "relations": [3691989, 13349839]},
    {"id": "metro-l2-zoo", "name": "Metro Línea 2 (Zoológico)", "area": "Caracas", "type": "METRO",
     "color": "#7bb83a", "relations": [3640375, 13349851]},
    {"id": "metro-l3", "name": "Metro Línea 3", "area": "Caracas", "type": "METRO",
     "color": "#1f6fb2", "relations": [3031307, 3395516]},
    {"id": "metro-l4", "name": "Metro Línea 4", "area": "Caracas", "type": "METRO",
     "color": "#e3b505", "relations": [13350008, 2772730]},
    {"id": "teques-l1", "name": "Metro Los Teques", "area": "Caracas", "type": "METRO",
     "color": "#c0392b", "relations": [4420867, 4420866]},
    {"id": "buscaracas", "name": "BusCaracas", "area": "Caracas", "type": "SURFACE",
     "color": "#8e44ad", "relations": [2790312, 4436389]},
    {"id": "maracaibo-l1", "name": "Metro de Maracaibo", "area": "Maracaibo", "type": "METRO",
     "color": "#00897b", "relations": [7680722, 7734068]},
    {"id": "valencia-l1", "name": "Metro de Valencia", "area": "Valencia", "type": "METRO",
     "color": "#d81b60", "relations": [7734070, 7680781]},
]


def distance(a, b):
    """Haversine distance in meters between two (lat, lon) points."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6_371_000 * math.asin(math.sqrt(h))


def clean(name):
    """Drops line tags such as "(L2)" from stop names."""
    return re.sub(r"\s*\(L\d\)$", "", name)


def slug(text):
    ascii_text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_text.lower()).strip("-")


def fetch():
    ids = ",".join(str(r) for line in LINES for r in line["relations"])
    query = f"[out:json][timeout:90];relation(id:{ids})->.r;.r out geom;node(r.r);out body;"
    request = urllib.request.Request(
        OVERPASS,
        data=urllib.parse.urlencode({"data": query}).encode(),
        headers={"User-Agent": "transport-demo/0.1"},
    )
    with urllib.request.urlopen(request, timeout=180) as response:
        return json.load(response)["elements"]


def join_ways(ways):
    """Chains the way geometries of a route into one polyline."""
    segments = [[(p["lat"], p["lon"]) for p in way["geometry"]] for way in ways]
    path = segments[0]
    if len(segments) == 1:
        return path
    # Orient the first way so that its end touches the second one.
    if min(distance(path[0], p) for p in (segments[1][0], segments[1][-1])) < \
       min(distance(path[-1], p) for p in (segments[1][0], segments[1][-1])):
        path = path[::-1]
    for segment in segments[1:]:
        if distance(path[-1], segment[-1]) < distance(path[-1], segment[0]):
            segment = segment[::-1]
        path += segment[1:]
    return path


def build_direction(relation, node_names):
    members = relation["members"]
    path = join_ways([m for m in members if m["type"] == "way" and not m["role"].startswith("platform")])
    stops = [m for m in members if m["type"] == "node" and m["role"].startswith("stop")]

    # The path must start next to the first stop (a single way may come reversed).
    first = (stops[0]["lat"], stops[0]["lon"])
    if distance(first, path[-1]) < distance(first, path[0]):
        path = path[::-1]

    # Stop positions are points of the path: look for each one after the previous one.
    indexes, start = [], 0
    for stop in stops:
        point = (stop["lat"], stop["lon"])
        index = min(range(start, len(path)), key=lambda i: distance(point, path[i]))
        assert distance(point, path[index]) < 50, f"{node_names[stop['ref']]} is off the route"
        indexes.append(index)
        start = index

    # Cut the path at the terminals and measure how far along it each stop is.
    path = path[indexes[0]:indexes[-1] + 1]
    travelled = [0.0]
    for a, b in zip(path, path[1:]):
        travelled.append(travelled[-1] + distance(a, b))

    return {
        "headsign": clean(node_names[stops[-1]["ref"]]),
        "length_m": round(travelled[-1]),
        "path": [[round(lat, 6), round(lon, 6)] for lat, lon in path],
        "stops": [
            {
                "id": slug(clean(node_names[s["ref"]])),
                "name": clean(node_names[s["ref"]]),
                "lat": s["lat"],
                "lon": s["lon"],
                "offset_m": round(travelled[i - indexes[0]]),
            }
            for s, i in zip(stops, indexes)
        ],
    }


def main():
    elements = fetch()
    node_names = {e["id"]: e.get("tags", {}).get("name") for e in elements if e["type"] == "node"}
    relations = {e["id"]: e for e in elements if e["type"] == "relation"}

    lines = []
    for line in LINES:
        directions = []
        for number, relation_id in enumerate(line["relations"]):
            directions.append({"id": number, **build_direction(relations[relation_id], node_names)})
        lines.append({**{k: line[k] for k in ("id", "name", "area", "type", "color")}, "directions": directions})

    OUTPUT.write_text(
        json.dumps({"attribution": "© colaboradores de OpenStreetMap (ODbL)", "lines": lines},
                   ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    for line in lines:
        for d in line["directions"]:
            print(f"{line['name']} → {d['headsign']}: {len(d['stops'])} stops, {d['length_m']} m")


if __name__ == "__main__":
    main()
