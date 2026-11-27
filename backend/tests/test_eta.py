import unittest

from app.eta import arrivals
from app.network import NETWORK
from app.schemas import Unit

LINE = next(line for line in NETWORK.lines if line.id == "metro-l1")
EASTBOUND = LINE.directions[0]


def train(stop_index, unit_id="TREN-01", direction=0, speed=36.0):
    """A train located exactly at a stop of its direction."""
    stop = LINE.directions[direction].stops[stop_index]
    return Unit(unit_id=unit_id, line_id=LINE.id, direction=direction, lat=stop.lat, lon=stop.lon,
                speed_kmh=speed, seconds_ago=0)


def towards_east(units, stop_index):
    result = arrivals(LINE, EASTBOUND.stops[stop_index].id, units)
    return next(d for d in result if d.direction == 0).arrivals


class EtaTest(unittest.TestCase):
    def test_time_is_distance_over_speed_plus_dwell(self):
        arrival = towards_east([train(0)], 3)[0]
        meters = EASTBOUND.stops[3].offset_m
        # 40 km/h by default (no history), 22 s at each of the two stops in between.
        self.assertAlmostEqual(arrival.seconds, meters / (40 / 3.6) + 2 * 22, delta=5)

    def test_closest_unit_comes_first_and_at_most_three(self):
        units = [train(i, f"TREN-0{i}") for i in (1, 2, 3, 4)]
        found = towards_east(units, 6)
        self.assertEqual([a.unit_id for a in found], ["TREN-04", "TREN-03", "TREN-02"])

    def test_a_unit_that_passed_only_returns_after_turning_around(self):
        found = towards_east([train(10)], 5)
        self.assertEqual(found, [])
        westbound = train(2, direction=1)
        self.assertTrue(towards_east([westbound], 5)[0].turns_around)

    def test_unit_at_the_stop(self):
        self.assertEqual(towards_east([train(4, speed=0)], 4)[0].seconds, 0)

    def test_terminal_offers_a_single_direction(self):
        result = arrivals(LINE, EASTBOUND.stops[0].id, [])
        self.assertEqual([d.headsign for d in result], [EASTBOUND.headsign])


if __name__ == "__main__":
    unittest.main()
