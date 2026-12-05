from datetime import date
from typing import Literal

from pydantic import BaseModel


class ComparedFact(BaseModel):
    fact_id: int
    document_id: int
    fact_type: str
    name: str
    value: str | None
    event_date: date | None
    source_page: int
    evidence: str
    verification_status: str


class CrossDocumentMatch(BaseModel):
    match_type: Literal[
        "possible_inconsistency",
        "change_over_time",
        "needs_review"
    ]

    explanation: str
    similarity_score: float

    first_fact: ComparedFact
    second_fact: ComparedFact
    


class CrossDocumentReviewResponse(BaseModel):
    patient_id: int
    total_matches: int
    matches: list[CrossDocumentMatch]