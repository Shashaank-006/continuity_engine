"""Schemas for multilingual AI prescription explanations."""

from pydantic import BaseModel, Field, field_validator

from app.core.languages import normalize_supported_language


class PrescriptionExplanationRequest(BaseModel):
    language: str | None = Field(
        default=None,
        max_length=50,
        description="Target language for explanation. Defaults to patient's preferred language.",
    )

    @field_validator("language")
    @classmethod
    def validate_language(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_supported_language(value)


class MedicationExplanationItem(BaseModel):
    name: str
    purpose: str | None = None
    dosage: str | None = None
    frequency: str | None = None
    duration: str | None = None
    administration_instructions: str | None = None
    is_unclear: bool = False
    unclear_details: str | None = None


class PrescriptionExplanationSections(BaseModel):
    summary: str = ""
    medicines: list[MedicationExplanationItem] = Field(default_factory=list)
    general_instructions: list[str] = Field(default_factory=list)
    unclear_items: list[str] = Field(default_factory=list)


class GeminiPrescriptionExplanationOutput(BaseModel):
    summary: str
    medicines: list[MedicationExplanationItem] = Field(default_factory=list)
    general_instructions: list[str] = Field(default_factory=list)
    unclear_items: list[str] = Field(default_factory=list)
    ocr_quality_note: str | None = None
    requires_review: bool = False


class PrescriptionExplanationResponse(BaseModel):
    document_id: int
    patient_id: int
    language: str
    status: str
    explanation: str
    sections: PrescriptionExplanationSections
    ocr_quality_note: str | None = None
    safety_notice: str
    requires_review: bool
