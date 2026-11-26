from fastapi import FastAPI

from .network import NETWORK
from .schemas import Network

app = FastAPI(title="Movilidad Inteligente")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/network", response_model=Network)
def network():
    """Lines, both directions of each, their paths and stops."""
    return NETWORK
