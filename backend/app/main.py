import secrets

from fastapi import Depends, FastAPI, Header, HTTPException, Query

from . import eta, fleet, live
from .config import TELEMETRY_KEY
from .nearest import nearest_stops
from .network import NETWORK
from .schemas import DirectionArrivals, NearbyStop, Network, Telemetry, Unit

app = FastAPI(title="Movilidad Inteligente")
app.include_router(live.router)


def require_telemetry_key(x_api_key: str = Header(default="")):
    # compare_digest takes the same time whether the key is almost right or not.
    if not secrets.compare_digest(x_api_key.encode(), TELEMETRY_KEY.encode()):
        raise HTTPException(401, "Clave de telemetría inválida")


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/network", response_model=Network)
def network():
    """Lines, both directions of each, their paths and stops."""
    return NETWORK


@app.get("/api/stops/nearest", response_model=list[NearbyStop])
def nearest(lat: float = Query(ge=-90, le=90), lon: float = Query(ge=-180, le=180)):
    """Closest stop of each line to a point, nearest first (Haversine)."""
    return nearest_stops(lat, lon)


@app.get("/api/stops/{line_id}/{stop_id}/arrivals", response_model=list[DirectionArrivals])
async def stop_arrivals(line_id: str, stop_id: str):
    """Next 3 units towards each end of the line, with their estimated time of arrival."""
    line = next((l for l in NETWORK.lines if l.id == line_id), None)
    if line is None or not any(s.id == stop_id for d in line.directions for s in d.stops):
        raise HTTPException(404, "Parada no encontrada")
    return eta.arrivals(line, stop_id, fleet.active_units())


@app.post("/api/telemetry", status_code=204, dependencies=[Depends(require_telemetry_key)])
async def receive_telemetry(telemetry: Telemetry):
    if (telemetry.line_id, telemetry.direction) not in fleet.ROUTES:
        raise HTTPException(422, "Línea o sentido desconocido")
    fleet.report(telemetry)


@app.get("/api/units", response_model=list[Unit])
async def units():
    return fleet.active_units()
