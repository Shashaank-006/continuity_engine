
from pydantic import BaseModel, ConfigDict, Field, field_validator


# -------------------------------
# Hospital + Admin Registration
# -------------------------------

class HospitalRegistrationRequest(BaseModel):
    hospital_name: str = Field(min_length=2, max_length=255)
    hospital_email: str = Field(max_length=255)
    hospital_address: str | None = Field(default=None, max_length=500)
    hospital_phone: str | None = Field(default=None, max_length=20)

    admin_full_name: str = Field(min_length=2, max_length=255)
    admin_email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)

    @field_validator(
        "hospital_name",
        "hospital_email",
        "admin_full_name",
        "admin_email",
    )
    @classmethod
    def strip_required_strings(cls, value: str) -> str:
        value = value.strip()

        if not value:
            raise ValueError("This field cannot be empty")

        return value

    @field_validator("hospital_email", "admin_email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()


# -------------------------------
# Patient Registration
# -------------------------------

class PatientRegistrationRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=255)
    email: str = Field(max_length=255)
    password: str = Field(min_length=8, max_length=128)
    patient_reference: str | None = Field(default=None, max_length=100)

    @field_validator("full_name", "email")
    @classmethod
    def strip_required_strings(cls, value: str) -> str:
        value = value.strip()
        if not value:
            raise ValueError("This field cannot be empty")
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        return value.strip().lower()

    @field_validator("patient_reference")
    @classmethod
    def normalize_reference(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None


# -------------------------------
# Login
# -------------------------------

class LoginRequest(BaseModel):
    email: str = Field(max_length=255)
    password: str = Field(min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()

        if not value:
            raise ValueError("Email cannot be empty")

        return value


# -------------------------------
# User information
# -------------------------------

class UserResponse(BaseModel):
    id: int
    full_name: str
    email: str
    role: str
    hospital_id: int | None
    patient_id: int | None
    is_active: bool

    model_config = ConfigDict(from_attributes=True)


# -------------------------------
# Authentication response
# -------------------------------

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

class VerifyEmailRequest(BaseModel):
    email: str = Field(max_length=255)
    otp: str = Field(pattern=r"^\d{6}$")

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value: str) -> str:
        value = value.strip().lower()

        if not value:
            raise ValueError("Email cannot be empty")

        return value


class RegistrationPendingResponse(BaseModel):
    message: str
    email: str
