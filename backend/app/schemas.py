from typing import Literal

from pydantic import BaseModel


class Stop(BaseModel):
    id: str
    name: str
    lat: float
    lon: float
    offset_m: int  # distance from the first stop, following the route


class Direction(BaseModel):
    id: int
    headsign: str
    length_m: int
    path: list[tuple[float, float]]
    stops: list[Stop]


class Line(BaseModel):
    id: str
    name: str
    type: Literal["METRO", "SURFACE"]
    color: str
    directions: list[Direction]


class Network(BaseModel):
    attribution: str
    lines: list[Line]
