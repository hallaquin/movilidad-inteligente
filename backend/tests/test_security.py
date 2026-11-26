import unittest

from fastapi.testclient import TestClient

from app.config import MAX_FAILED_KEYS, RATE_LIMIT_PER_MINUTE, TELEMETRY_KEY
from app.main import app
from app.security import api_limiter, failed_key_limiter

REPORT = {"unit_id": "TREN-99", "line_id": "metro-l1", "direction": 0,
          "lat": 10.5, "lon": -66.9, "speed_kmh": 30}


class SecurityTest(unittest.TestCase):
    def setUp(self):
        api_limiter.hits.clear()
        failed_key_limiter.hits.clear()
        self.client = TestClient(app)

    def send(self, key):
        return self.client.post("/api/telemetry", json=REPORT, headers={"X-API-Key": key})

    def test_key_is_required(self):
        self.assertEqual(self.send("wrong").status_code, 401)
        self.assertEqual(self.send(TELEMETRY_KEY).status_code, 204)

    def test_guessing_the_key_gets_locked(self):
        for _ in range(MAX_FAILED_KEYS):
            self.send("wrong")
        self.assertEqual(self.send("wrong").status_code, 429)

    def test_requests_are_limited_but_valid_telemetry_is_not(self):
        for _ in range(RATE_LIMIT_PER_MINUTE):
            self.client.get("/api/health")
        self.assertEqual(self.client.get("/api/health").status_code, 429)
        self.assertEqual(self.send(TELEMETRY_KEY).status_code, 204)


if __name__ == "__main__":
    unittest.main()
