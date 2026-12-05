# from datetime import date
# from typing import Literal

# from pydantic import BaseModel, Field, ConfigDict


# FactType = Literal[
#     "diagnosis",
#     "medication",
#     "lab_result",
#     "procedure",
#     "allergy",
#     "vital_sign",
#     "observation",
#     "other",
# ]


# class ClinicalFact(BaseModel):

#     fact_type: FactType = Field(
#         description="Category of the extracted medical fact"
#     )

#     name: str = Field(
#         description="Name of the diagnosis, medication, test or observation"
#     )

#     value: str | None = Field(
#         default=None,
#         description="Recorded value, if available"
#     )

#     event_date: date | None = Field(
#         default=None,
#         description="Date associated with this fact, if explicitly available"
#     )

#     source_page: int = Field(
#         ge=1,
#         description="Page number where the fact was found"
#     )

#     evidence: str = Field(
#         description="Short exact quotation from the source supporting this fact"
#     )


# class ClinicalExtractionResponse(BaseModel):

#     facts: list[ClinicalFact] = Field(
#         default_factory=list
#     )

#     model_config = ConfigDict(
#         extra="forbid"
#     )

# from datetime import date
# from typing import Literal

# from pydantic import BaseModel, ConfigDict, Field
# from pydantic import model_validator


# # Allowed clinical fact categories
# FactType = Literal[
#     "diagnosis",
#     "medication",
#     "lab_result",
#     "procedure",
#     "allergy",
#     "vital_sign",
#     "observation",
#     "other"
# ]


# # Schema for one extracted clinical fact
# class ClinicalFactCreate(BaseModel):

#     fact_type: FactType

#     name: str = Field(
#         min_length=1,
#         max_length=255
#     )

#     value: str | None = None

#     event_date: date | None = None

#     source_page: int = Field(
#         ge=1
#     )

#     evidence: str = Field(
#         min_length=1
#     )


# # Schema for a collection of extracted facts
# class ClinicalExtractionResponse(BaseModel):

#     facts: list[ClinicalFactCreate] = Field(
#         default_factory=list
#     )


# # Schema for returning a saved fact from the database
# class ClinicalFactResponse(BaseModel):

#     id: int
#     patient_id: int
#     document_id: int

#     fact_type: FactType
#     name: str
#     value: str | None = None
#     event_date: date | None = None

#     source_page: int
#     evidence: str

#     verification_status: str

#     model_config = ConfigDict(
#         from_attributes=True
#     )


# class ClinicalFactCorrection(BaseModel):
#     name: str | None = Field(
#         default=None,
#         min_length=1,
#         max_length=255
#     )

#     value: str | None = None

#     event_date: date | None = None

#     correction_note: str | None = Field(
#         default=None,
#         max_length=1000
#     )

#     @model_validator(mode="after")
#     def check_correction_fields(self):
#         editable_fields = {"name", "value", "event_date"}

#         if not editable_fields.intersection(self.model_fields_set):
#             raise ValueError(
#                 "At least one clinical fact field must be corrected"
#             )

#         if self.name is not None and not self.name.strip():
#             raise ValueError("Fact name cannot be empty")

#         return self

#     original_name: str | None = None
#     original_value: str | None = None
#     original_event_date: date | None = None
#     correction_note: str | None = None


from datetime import date, datetime
from typing import Literal

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    model_validator
)


FactType = Literal[
    "diagnosis",
    "medication",
    "lab_result",
    "procedure",
    "allergy",
    "vital_sign",
    "observation",
    "other"
]


class ClinicalFactCreate(BaseModel):
    fact_type: FactType
    name: str = Field(min_length=1, max_length=255)
    value: str | None = None
    event_date: date | None = None
    source_page: int = Field(ge=1)
    evidence: str = Field(min_length=1)


class ClinicalExtractionResponse(BaseModel):
    facts: list[ClinicalFactCreate] = Field(default_factory=list)


class ClinicalFactResponse(BaseModel):
    id: int
    patient_id: int
    document_id: int
    fact_type: FactType
    name: str
    value: str | None = None
    event_date: date | None = None
    source_page: int
    evidence: str
    verification_status: str

    reviewed_at: datetime | None = None
    review_note: str | None = None

    original_name: str | None = None
    original_value: str | None = None
    original_event_date: date | None = None
    correction_note: str | None = None

    model_config = ConfigDict(from_attributes=True)

    # normalized_name: str | None = None
    # normalization_status: str = "not_processed"


class ClinicalFactReview(BaseModel):
    verification_status: Literal["verified", "rejected"]

    review_note: str | None = Field(
        default=None,
        max_length=1000
    )


class ClinicalFactCorrection(BaseModel):
    name: str | None = Field(
        default=None,
        min_length=1,
        max_length=255
    )

    value: str | None = None
    event_date: date | None = None

    correction_note: str | None = Field(
        default=None,
        max_length=1000
    )

    @model_validator(mode="after")
    def check_correction_fields(self):
        editable_fields = {"name", "value", "event_date"}

        if not editable_fields.intersection(self.model_fields_set):
            raise ValueError(
                "At least one clinical fact field must be corrected"
            )

        if self.name is not None and not self.name.strip():
            raise ValueError("Fact name cannot be empty")

        return self
