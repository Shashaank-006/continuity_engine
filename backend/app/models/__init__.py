
from app.models.patient import Patient
from app.models.document import Document
from app.models.clinical_fact import ClinicalFact
from app.models.hospitals import Hospital
from app.models.user import User
from app.models.hospital_patient import hospital_patients
from app.models.email_otp import EmailOTP

__all__ = [
    "Patient",
    "Document",
    "ClinicalFact",
    "Hospital",
    "User",
    "hospital_patients",
    "EmailOTP",
]
