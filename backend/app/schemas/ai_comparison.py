from typing import Literal
from pydantic import BaseModel, Field


class AIComparisonResult(BaseModel):
    relationship: Literal[
        "same_observation",
        "possibly_related",
        "not_related"
    ]

    explanation: str

    requires_human_review: bool


class AIComparisonResponse(BaseModel):
    patient_id: int
    total_candidates: int
    results: list[dict]