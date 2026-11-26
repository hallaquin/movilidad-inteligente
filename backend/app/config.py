import os

# Shared secret between the GPS units (here, the simulator) and the backend.
TELEMETRY_KEY = os.getenv("TELEMETRY_KEY", "telemetry-demo-key")
# A unit that stops reporting disappears after this long.
STALE_AFTER_SECONDS = int(os.getenv("STALE_AFTER_SECONDS", "30"))
