import os

# Shared secret between the GPS units (here, the simulator) and the backend.
TELEMETRY_KEY = os.getenv("TELEMETRY_KEY", "telemetry-demo-key")
# A unit that stops reporting disappears after this long.
STALE_AFTER_SECONDS = int(os.getenv("STALE_AFTER_SECONDS", "30"))
# Live updates over WebSocket.
PUSH_INTERVAL_SECONDS = float(os.getenv("PUSH_INTERVAL_SECONDS", "2"))
WS_MAX_PER_IP = int(os.getenv("WS_MAX_PER_IP", "100"))
# Abuse protection, per client IP.
RATE_LIMIT_PER_MINUTE = int(os.getenv("RATE_LIMIT_PER_MINUTE", "300"))
MAX_FAILED_KEYS = int(os.getenv("MAX_FAILED_KEYS", "10"))
KEY_LOCKOUT_MINUTES = int(os.getenv("KEY_LOCKOUT_MINUTES", "15"))
