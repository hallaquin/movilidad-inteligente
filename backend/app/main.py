from typing import Annotated

from fastapi import Body, Depends, FastAPI, HTTPException, Query

from . import eta, fleet, live, logs
from .nearest import nearest_stops
from .network import NETWORK
from .schemas import DirectionArrivals, NearbyStop, Network, Telemetry, Unit
from .security import ApiRateLimitMiddleware, require_telemetry_key

# Keeps the largest list under the request size limit set in nginx.
MAX_BATCH = 100

logs.hide_accepted_telemetry()

app = FastAPI(title="Movilidad Inteligente")
app.add_middleware(ApiRateLimitMiddleware)
app.include_router(live.router)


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
async def receive_telemetry(
    telemetry: Telemetry | Annotated[list[Telemetry], Body(min_length=1, max_length=MAX_BATCH)],
):
    """The position of one unit, or a list of them from a gateway that groups a fleet."""
    reports = telemetry if isinstance(telemetry, list) else [telemetry]
    # All are checked first: a list is accepted whole or not at all.
    if any((r.line_id, r.direction) not in fleet.ROUTES for r in reports):
        raise HTTPException(422, "Línea o sentido desconocido")
    for report in reports:
        fleet.report(report)


@app.get("/api/units", response_model=list[Unit])
async def units():
    return fleet.active_units()
