from pydantic import BaseModel
from typing import List, Optional


class FrameMeta(BaseModel):
    camera_id: str
    timestamp: float


class Detection(BaseModel):
    label: str
    confidence: float
    bbox: List[float]


class Track(BaseModel):
    track_id: int
    bbox: List[float]
    label: str


class Event(BaseModel):
    camera_id: str
    timestamp: float
    event_type: str
    confidence: float
    track_id: Optional[int] = None
