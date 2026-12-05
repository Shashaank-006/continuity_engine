from datetime import datetime

from pydantic import BaseModel, ConfigDict


class DocumentResponse(BaseModel):

    id: int
    patient_id: int
    filename: str
    content_type: str
    file_size: int
    status: str

    page_count: int | None = None
    extraction_method: str | None = None
    processed_at: datetime | None = None

    created_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )