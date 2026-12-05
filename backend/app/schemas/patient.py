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


# Used when creating a patient
class PatientCreate(BaseModel):

    display_name: str = Field(
        min_length=2,
        max_length=200
    )

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Patient name cannot be empty")

        return value


# Used when updating a patient
class PatientUpdate(BaseModel):

    display_name: str = Field(
        min_length=2,
        max_length=200
    )

    @field_validator("display_name")
    @classmethod
    def validate_display_name(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("Patient name cannot be empty")

        return value


# Used when returning patient information
class PatientResponse(BaseModel):

    id: int
    patient_reference: str
    display_name: str

    model_config = ConfigDict(from_attributes=True)
