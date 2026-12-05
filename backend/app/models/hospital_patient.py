
from sqlalchemy import Table, Column, Integer, ForeignKey

from app.db.base import Base


hospital_patients = Table(
    "hospital_patients",
    Base.metadata,

    Column(
        "hospital_id",
        Integer,
        ForeignKey("hospitals.id", ondelete="CASCADE"),
        primary_key=True,
    ),

    Column(
        "patient_id",
        Integer,
        ForeignKey("patients.id", ondelete="CASCADE"),
        primary_key=True,
    ),
)
