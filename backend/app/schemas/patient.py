# from pydantic import BaseModel, ConfigDict, Field


# # Used when creating a patient
# class PatientCreate(BaseModel):

#     patient_reference: str = Field(
#         min_length=3,
#         max_length=100
#     )

#     display_name: str = Field(
#         min_length=2,
#         max_length=200
#     )


# # Used when updating a patient
# class PatientUpdate(BaseModel):

#     display_name: str = Field(
#         min_length=2,
#         max_length=200
#     )


# # Used when returning patient information
# class PatientResponse(BaseModel):

#     id: int
#     patient_reference: str
#     display_name: str

#     model_config = ConfigDict(from_attributes=True)


from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.core.languages import DEFAULT_LANGUAGE, normalize_supported_language


# Used when creating a patient
class PatientCreate(BaseModel):

    display_name: str = Field(
        min_length=2,
        max_length=200
    )

    preferred_language: str = Field(
        default=DEFAULT_LANGUAGE,
        max_length=50,
    )

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Patient name cannot be empty")

        return value

    @field_validator("preferred_language")
    @classmethod
    def validate_preferred_language(cls, value: str) -> str:
        return normalize_supported_language(value)


# Used when updating a patient
class PatientUpdate(BaseModel):

    display_name: str = Field(
        min_length=2,
        max_length=200
    )

    preferred_language: str | None = Field(
        default=None,
        max_length=50,
    )

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Patient name cannot be empty")

        return value

    @field_validator("preferred_language")
    @classmethod
    def validate_preferred_language(cls, value: str | None) -> str | None:
        if value is None:
            return None
        return normalize_supported_language(value)


# Used when updating only a patient's preferred language
class PatientLanguagePreferenceUpdate(BaseModel):

    preferred_language: str = Field(
        min_length=1,
        max_length=50,
    )

    @field_validator("preferred_language")
    @classmethod
    def validate_preferred_language(cls, value: str) -> str:
        return normalize_supported_language(value)


# Used when returning patient information
class PatientResponse(BaseModel):

    id: int
    patient_reference: str
    display_name: str
    preferred_language: str = DEFAULT_LANGUAGE

    model_config = ConfigDict(from_attributes=True)
