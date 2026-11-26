import os

# Shared secret between the GPS units (here, the simulator) and the backend.
TELEMETRY_KEY = os.getenv("TELEMETRY_KEY", "telemetry-demo-key")
# A unit that stops reporting disappears after this long.
STALE_AFTER_SECONDS = int(os.getenv("STALE_AFTER_SECONDS", "30"))
# Live updates over WebSocket.
PUSH_INTERVAL_SECONDS = float(os.getenv("PUSH_INTERVAL_SECONDS", "2"))
WS_MAX_PER_IP = int(os.getenv("WS_MAX_PER_IP", "100"))
