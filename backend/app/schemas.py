from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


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
    area: str  # city or metropolitan area
    type: Literal["METRO", "SURFACE"]
    color: str
    directions: list[Direction]


class Network(BaseModel):
    attribution: str
    lines: list[Line]


class Telemetry(BaseModel):
    """One GPS report sent by a unit."""

    model_config = ConfigDict(extra="forbid")

    unit_id: str = Field(pattern=r"^[A-Z0-9-]{2,16}$")
    line_id: str
    direction: int
    lat: float = Field(ge=-90, le=90)
    lon: float = Field(ge=-180, le=180)
    speed_kmh: float = Field(ge=0, le=120)


class Unit(Telemetry):
    seconds_ago: int


class NearbyStop(BaseModel):
    line_id: str
    stop_id: str
    name: str
    lat: float
    lon: float
    distance_m: int  # straight line from the requested point


class Arrival(BaseModel):
    unit_id: str
    seconds: int
    distance_m: int  # following the route
    turns_around: bool  # still heading the other way


class DirectionArrivals(BaseModel):
    direction: int
    headsign: str
    arrivals: list[Arrival]
