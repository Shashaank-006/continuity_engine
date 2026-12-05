
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.patient import Patient
from app.models.clinical_fact import ClinicalFact


def get_patient_timeline(
    db: Session,
    patient_id: int,
    include_unverified: bool = False
):
    # Check whether the patient exists
    patient = db.get(Patient, patient_id)

    if patient is None:
        raise ValueError("Patient not found")

    # Start building the query
    statement = (
        select(ClinicalFact)
        .where(ClinicalFact.patient_id == patient_id)
    )

    # By default, show only verified facts
    if not include_unverified:
        statement = statement.where(
            ClinicalFact.verification_status == "verified"
        )

    # Arrange facts chronologically
    statement = statement.order_by(
        ClinicalFact.event_date.asc().nullslast(),
        ClinicalFact.id.asc()
    )

    timeline = db.scalars(statement).all()

    return timeline
