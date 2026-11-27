from pathlib import Path

from .schemas import Network

DATA_FILE = Path(__file__).parent / "data" / "network.json"

# Validated once at startup: a malformed file stops the server instead of failing later.
NETWORK = Network.model_validate_json(DATA_FILE.read_text(encoding="utf-8"))
