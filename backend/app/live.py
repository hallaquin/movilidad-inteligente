"""WebSocket that pushes the position of every unit at a fixed pace."""
import asyncio
from collections import Counter

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from . import fleet
from .config import PUSH_INTERVAL_SECONDS, WS_MAX_PER_IP

router = APIRouter()
connections: Counter[str] = Counter()  # open sockets per client IP


@router.websocket("/ws/units")
async def units_stream(ws: WebSocket):
    ip = ws.client.host if ws.client else "unknown"
    if connections[ip] >= WS_MAX_PER_IP:
        await ws.close(code=1013)  # try again later
        return
    connections[ip] += 1
    try:
        await ws.accept()
        while True:
            await ws.send_json([unit.model_dump() for unit in fleet.active_units()])
            await asyncio.sleep(PUSH_INTERVAL_SECONDS)
    except (WebSocketDisconnect, OSError, RuntimeError):
        pass  # the client went away
    finally:
        connections[ip] -= 1
