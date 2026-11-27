"""GPS emulator: moves units along the real routes and reports their position.

It is a separate program that only talks to the backend through its public API, the same
way real GPS devices would. No dependencies outside the standard library.

Usage: python3 simulator/simulator.py
"""
import http.client
import json
import math
import os
import random
import time
import urllib.request
from bisect import bisect_right
from urllib.parse import urlsplit

API_URL = os.getenv("API_URL", "http://localhost:8003")
API_KEY = os.getenv("TELEMETRY_KEY", "telemetry-demo-key")
INTERVAL = float(os.getenv("INTERVAL_SECONDS", "2"))
# "unit": one request per unit, like independent GPS devices. "list": one with all of them.
SEND_MODE = os.getenv("SEND_MODE", "unit")

# Cruising speed range (km/h) and time stopped at each stop (s).
PROFILES = {
    "METRO": {"speed": (28, 55), "dwell": (15, 30), "prefix": "TREN", "meters_per_unit": 4500},
    "SURFACE": {"speed": (10, 28), "dwell": (10, 25), "prefix": "BUS", "meters_per_unit": 1800},
}


def units_for(length_m, profile):
    """Longer routes get more units per direction, between 2 and 4."""
    return min(max(round(length_m / profile["meters_per_unit"]), 2), 4)


def distance(a, b):
    """Haversine distance in meters between two (lat, lon) points."""
    lat1, lon1, lat2, lon2 = map(math.radians, (*a, *b))
    h = math.sin((lat2 - lat1) / 2) ** 2 + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    return 2 * 6_371_000 * math.asin(math.sqrt(h))


class Route:
    """One direction of a line: turns "meters travelled" into a coordinate."""

    def __init__(self, direction):
        self.path = direction["path"]
        self.travelled = [0.0]
        for a, b in zip(self.path, self.path[1:]):
            self.travelled.append(self.travelled[-1] + distance(a, b))
        self.length = self.travelled[-1]
        self.stops = [stop["offset_m"] for stop in direction["stops"]]

    def position(self, offset):
        i = min(bisect_right(self.travelled, offset), len(self.path) - 1)
        start, end = self.travelled[i - 1], self.travelled[i]
        ratio = 0 if end == start else min((offset - start) / (end - start), 1)
        (lat1, lon1), (lat2, lon2) = self.path[i - 1], self.path[i]
        return lat1 + (lat2 - lat1) * ratio, lon1 + (lon2 - lon1) * ratio


class Vehicle:
    def __init__(self, unit_id, line, routes, direction, offset):
        self.unit_id = unit_id
        self.line = line
        self.routes = routes  # one Route per direction
        self.profile = PROFILES[line["type"]]
        self.direction = direction
        self.offset = offset
        self.dwell = 0.0
        self.speed = random.uniform(*self.profile["speed"])

    @property
    def route(self):
        return self.routes[self.direction]

    def advance(self, seconds):
        """Moves the unit; returns its current speed (0 while stopped)."""
        if self.dwell > 0:
            self.dwell -= seconds
            return 0.0

        # Speed drifts a little on every step, within the profile limits.
        low, high = self.profile["speed"]
        self.speed = min(max(self.speed + random.uniform(-3, 3), low), high)
        target = self.offset + self.speed / 3.6 * seconds

        # Stop distances are whole metres and may exceed the path by a fraction, so arriving
        # is measured against whichever comes first. Otherwise a unit stays stuck at the end.
        last_stop = self.route.stops[-1]
        next_stop = next((s for s in self.route.stops if s > self.offset + 0.5), last_stop)
        if target >= min(next_stop, self.route.length):
            self.offset = next_stop
            self.dwell = random.uniform(*self.profile["dwell"])
            if next_stop >= self.route.stops[-1]:  # terminal: start the way back
                self.direction = 1 - self.direction
                self.offset = 0.0
            return 0.0

        self.offset = min(target, self.route.length)
        return self.speed

    def report(self, speed):
        lat, lon = self.route.position(self.offset)
        return {
            "unit_id": self.unit_id,
            "line_id": self.line["id"],
            "direction": self.direction,
            "lat": round(lat, 6),
            "lon": round(lon, 6),
            "speed_kmh": round(speed, 1),
        }


def build_fleet(network):
    fleet, counters = [], {}
    for line in network["lines"]:
        routes = [Route(direction) for direction in line["directions"]]
        profile = PROFILES[line["type"]]
        for direction, route in enumerate(routes):
            count = units_for(route.length, profile)
            for i in range(count):
                # Numbered across all lines: the backend identifies units by this id.
                counters[profile["prefix"]] = counters.get(profile["prefix"], 0) + 1
                unit_id = f"{profile['prefix']}-{counters[profile['prefix']]:02d}"
                # Spread them evenly along the route.
                offset = route.length * (i + random.uniform(0.2, 0.8)) / count
                fleet.append(Vehicle(unit_id, line, routes, direction, offset))
    return fleet


class Uplink:
    """One connection to the backend, kept open and reused for every report."""

    def __init__(self, url):
        parts = urlsplit(url)
        secure = parts.scheme == "https"
        factory = http.client.HTTPSConnection if secure else http.client.HTTPConnection
        self.connection = factory(parts.netloc, timeout=5)
        self.path = f"{parts.path.rstrip('/')}/api/telemetry"

    def send(self, payload):
        """Sends one position or a list of them; returns the HTTP status."""
        try:
            self.connection.request(
                "POST", self.path, body=json.dumps(payload),
                headers={"Content-Type": "application/json", "X-API-Key": API_KEY},
            )
            response = self.connection.getresponse()
            response.read()  # must be consumed before the connection can be reused
            return response.status
        except (OSError, http.client.HTTPException):
            self.connection.close()  # it reconnects on the next request
            raise


def load_network():
    while True:
        try:
            with urllib.request.urlopen(f"{API_URL}/api/network", timeout=5) as response:
                return json.load(response)
        except OSError:
            print("Esperando al backend...", flush=True)
            time.sleep(2)


def main():
    fleet = build_fleet(load_network())
    print(f"{len(fleet)} unidades reportando cada {INTERVAL:g} s a {API_URL}", flush=True)
    uplink = Uplink(API_URL)
    last = time.monotonic()
    while True:
        time.sleep(INTERVAL)
        now = time.monotonic()
        elapsed, last = now - last, now
        reports = [vehicle.report(vehicle.advance(elapsed)) for vehicle in fleet]
        for payload in [reports] if SEND_MODE == "list" else reports:
            try:
                status = uplink.send(payload)
            except (OSError, http.client.HTTPException):
                print("Sin conexión con el backend", flush=True)
                break
            if status == 401:
                raise SystemExit("El backend rechazó la clave de telemetría (TELEMETRY_KEY)")
            if status != 204:
                print(f"El backend respondió con error {status}", flush=True)


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
