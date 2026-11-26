import unittest

from fastapi.testclient import TestClient

from app import fleet
from app.config import TELEMETRY_KEY
from app.main import app


def report(unit_id, line_id="metro-l1"):
    return {"unit_id": unit_id, "line_id": line_id, "direction": 0,
            "lat": 10.5, "lon": -66.9, "speed_kmh": 30}


class TelemetryTest(unittest.TestCase):
    def setUp(self):
        self.client = TestClient(app)

    def post(self, body):
        return self.client.post("/api/telemetry", json=body, headers={"X-API-Key": TELEMETRY_KEY})

    def ids(self):
        return {unit.unit_id for unit in fleet.active_units()}

    def test_accepts_one_report_or_a_batch(self):
        self.assertEqual(self.post(report("TEST-01")).status_code, 204)
        self.assertEqual(self.post([report("TEST-02"), report("TEST-03")]).status_code, 204)
        self.assertTrue({"TEST-01", "TEST-02", "TEST-03"} <= self.ids())

    def test_rejects_a_whole_batch_with_an_unknown_line(self):
        response = self.post([report("TEST-04"), report("TEST-05", "no-existe")])
        self.assertEqual(response.status_code, 422)
        self.assertNotIn("TEST-04", self.ids())

    def test_limits_the_batch_size(self):
        self.assertEqual(self.post([report("TEST-06")] * 101).status_code, 422)
        self.assertEqual(self.post([]).status_code, 422)
