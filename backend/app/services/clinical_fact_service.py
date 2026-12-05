
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.patient import Patient
from app.models.clinical_fact import ClinicalFact

from app.schemas.clinical_fact import (
    ClinicalFactReview,
    ClinicalFactCorrection
)


def get_patient_facts(
    db: Session,
    patient_id: int
):
    patient = db.get(Patient, patient_id)

    if patient is None:
        raise ValueError("Patient not found")

    statement = (
        select(ClinicalFact)
        .where(ClinicalFact.patient_id == patient_id)
        .order_by(
            ClinicalFact.event_date.asc().nullslast(),
            ClinicalFact.id.asc()
        )
    )

    return db.scalars(statement).all()


def review_clinical_fact(
    db: Session,
    fact_id: int,
    review: ClinicalFactReview
):
    fact = db.get(ClinicalFact, fact_id)

    if fact is None:
        raise ValueError("Clinical fact not found")

    if fact.verification_status != "pending":
        raise ValueError("Clinical fact has already been reviewed")

    fact.verification_status = review.verification_status
    fact.review_note = review.review_note
    fact.reviewed_at = datetime.now(timezone.utc)

    try:
        db.commit()
        db.refresh(fact)

    except Exception:
        db.rollback()
        raise

    return fact


def correct_clinical_fact(
    db: Session,
    fact_id: int,
    correction: ClinicalFactCorrection
):
    fact = db.get(ClinicalFact, fact_id)

    if fact is None:
        raise ValueError("Clinical fact not found")

    if fact.verification_status != "pending":
        raise ValueError(
            "Only pending clinical facts can be corrected"
        )

    changes = correction.model_dump(exclude_unset=True)

    # Preserve the original AI extraction on the first correction
    if fact.original_name is None:
        fact.original_name = fact.name
        fact.original_value = fact.value
        fact.original_event_date = fact.event_date

    if "name" in changes:
        if changes["name"] is None or not changes["name"].strip():
            raise ValueError("Fact name cannot be empty")

        fact.name = changes["name"].strip()

    if "value" in changes:
        fact.value = changes["value"]

    if "event_date" in changes:
        fact.event_date = changes["event_date"]

    if "correction_note" in changes:
        fact.correction_note = changes["correction_note"]

    try:
        db.commit()
        db.refresh(fact)

    except Exception:
        db.rollback()
        raise

    return fact
