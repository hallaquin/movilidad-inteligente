import unittest

from app.geo import haversine, offsets, project
from app.nearest import nearest_stops
from app.network import NETWORK


class GeoTest(unittest.TestCase):
    def test_haversine_one_degree_of_latitude(self):
        self.assertAlmostEqual(haversine((10, -66), (11, -66)), 111_195, delta=10)

    def test_project_halfway_along_a_segment(self):
        path = [(10.0, -66.0), (10.0, -65.99)]
        travelled = offsets(path)
        # A point slightly off the route is projected onto it.
        self.assertAlmostEqual(project(path, travelled, (10.0005, -65.995)), travelled[-1] / 2, delta=1)


class NearestTest(unittest.TestCase):
    def test_point_on_a_station(self):
        first = nearest_stops(10.4961, -66.8815)[0]  # a few meters from Plaza Venezuela
        self.assertEqual((first.line_id, first.stop_id), ("metro-l1", "plaza-venezuela"))
        self.assertLess(first.distance_m, 60)

    def test_one_result_per_line_of_the_area_sorted_by_distance(self):
        results = nearest_stops(10.48, -66.9)
        caracas = {line.id for line in NETWORK.lines if line.area == "Caracas"}
        self.assertEqual({s.line_id for s in results}, caracas)
        self.assertEqual(results, sorted(results, key=lambda s: s.distance_m))

    def test_another_city_only_offers_its_own_lines(self):
        results = nearest_stops(10.62, -71.65)  # Maracaibo
        self.assertEqual([s.line_id for s in results], ["maracaibo-l1"])


if __name__ == "__main__":
    unittest.main()
