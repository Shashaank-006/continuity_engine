from datetime import date
from pydantic import BaseModel


class BriefingSource(BaseModel):
    fact_id: int
    document_id: int
    source_page: int
    fact_type: str
    name: str
    value: str | None
    event_date: date | None
    evidence: str


class PatientBriefingResponse(BaseModel):
    patient_id: int
    total_facts_used: int
    summary: str
    sources: list[BriefingSource]