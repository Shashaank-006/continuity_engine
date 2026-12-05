
# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.schemas.clinical_fact import ClinicalFactResponse
# from app.services.clinical_fact_service import get_patient_facts

# from app.schemas.clinical_fact import (
#     ClinicalFactResponse,
#     ClinicalFactReview,
#     ClinicalFactCorrection
# )

# from app.services.clinical_fact_service import (
#     get_patient_facts,
#     review_clinical_fact,
#     correct_clinical_fact
# )


# router = APIRouter(tags=["Clinical Facts"])


# @router.get(
#     "/api/patients/{patient_id}/facts",
#     response_model=list[ClinicalFactResponse]
# )
# def get_facts(
#     patient_id: int,
#     db: Session = Depends(get_db)
# ):
#     try:
#         facts = get_patient_facts(
#             db=db,
#             patient_id=patient_id
#         )

#         return facts

#     except ValueError as error:
#         raise HTTPException(
#             status_code=404,
#             detail=str(error)
#         )


# @router.patch(
#     "/api/facts/{fact_id}/correct",
#     response_model=ClinicalFactResponse
# )


# @router.patch(
#     "/api/facts/{fact_id}/verify",
#     response_model=ClinicalFactResponse
# )
# def verify_fact(
#     fact_id: int,
#     review: ClinicalFactReview,
#     db: Session = Depends(get_db)
# ):
#     try:
#         fact = review_clinical_fact(
#             db=db,
#             fact_id=fact_id,
#             review=review
#         )

#         return fact

#     except ValueError as error:
#         message = str(error)

#         if "not found" in message.lower():
#             raise HTTPException(
#                 status_code=404,
#                 detail=message
#             )

#         raise HTTPException(
#             status_code=409,
#             detail=message
#         )

# def correct_fact(
#     fact_id: int,
#     correction: ClinicalFactCorrection,
#     db: Session = Depends(get_db)
# ):
#     try:
#         fact = correct_clinical_fact(
#             db=db,
#             fact_id=fact_id,
#             correction=correction
#         )

#         return fact

#     except ValueError as error:
#         message = str(error)

#         if "not found" in message.lower():
#             raise HTTPException(
#                 status_code=404,
#                 detail=message
#             )

#         raise HTTPException(
#             status_code=409,
#             detail=message
#         )



from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import (
    get_db,
    get_current_user,
    require_hospital_admin,
    verify_patient_hospital_access,
)

from app.models.user import User
from app.models.document import Document
from app.models.clinical_fact import ClinicalFact

from app.schemas.clinical_fact import (
    ClinicalFactResponse,
    ClinicalFactReview,
    ClinicalFactCorrection,
)

from app.services.clinical_fact_service import (
    review_clinical_fact,
    correct_clinical_fact,
)


router = APIRouter(tags=["Clinical Facts"])


# ==========================================
# 1. GET PATIENT CLINICAL FACTS
# ==========================================

@router.get(
    "/api/patients/{patient_id}/facts",
    response_model=list[ClinicalFactResponse]
)
def get_facts(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    # Hospital Admin: retrieve facts from their own hospital only
    if current_user.role == "hospital_admin":

        patient = verify_patient_hospital_access(
            db,
            patient_id,
            current_user.hospital_id,
        )

        if not patient:
            raise HTTPException(
                status_code=404,
                detail="Patient not found in your hospital",
            )

        facts = (
            db.query(ClinicalFact)
            .join(
                Document,
                ClinicalFact.document_id == Document.id,
            )
            .filter(
                ClinicalFact.patient_id == patient_id,
                Document.hospital_id == current_user.hospital_id,
            )
            .order_by(
                ClinicalFact.event_date.asc().nullslast(),
                ClinicalFact.id.asc(),
            )
            .all()
        )

        return facts

    # Patient: retrieve only their own verified facts
    if current_user.role == "patient":

        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=404,
                detail="Patient not found",
            )

        facts = db.query(ClinicalFact).filter(
            ClinicalFact.patient_id == current_user.patient_id,
            ClinicalFact.verification_status == "verified",
        ).order_by(
            ClinicalFact.event_date.asc().nullslast(),
            ClinicalFact.id.asc(),
        ).all()

        return facts

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


# ==========================================
# 2. VERIFY OR REJECT A CLINICAL FACT
# ==========================================

@router.patch(
    "/api/facts/{fact_id}/verify",
    response_model=ClinicalFactResponse
)
def verify_fact(
    fact_id: int,
    review: ClinicalFactReview,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):

    # Check that the fact belongs to this admin's hospital
    fact = (
        db.query(ClinicalFact)
        .join(
            Document,
            ClinicalFact.document_id == Document.id,
        )
        .filter(
            ClinicalFact.id == fact_id,
            Document.hospital_id == current_user.hospital_id,
        )
        .first()
    )

    if not fact:
        raise HTTPException(
            status_code=404,
            detail="Clinical fact not found",
        )

    try:
        updated_fact = review_clinical_fact(
            db=db,
            fact_id=fact_id,
            review=review,
        )

        return updated_fact

    except ValueError as error:
        message = str(error)

        if "not found" in message.lower():
            raise HTTPException(
                status_code=404,
                detail=message,
            )

        raise HTTPException(
            status_code=409,
            detail=message,
        )


# ==========================================
# 3. CORRECT A PENDING CLINICAL FACT
# ==========================================

@router.patch(
    "/api/facts/{fact_id}/correct",
    response_model=ClinicalFactResponse
)
def correct_fact(
    fact_id: int,
    correction: ClinicalFactCorrection,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):

    # Check that the fact belongs to this admin's hospital
    fact = (
        db.query(ClinicalFact)
        .join(
            Document,
            ClinicalFact.document_id == Document.id,
        )
        .filter(
            ClinicalFact.id == fact_id,
            Document.hospital_id == current_user.hospital_id,
        )
        .first()
    )

    if not fact:
        raise HTTPException(
            status_code=404,
            detail="Clinical fact not found",
        )

    try:
        updated_fact = correct_clinical_fact(
            db=db,
            fact_id=fact_id,
            correction=correction,
        )

        return updated_fact

    except ValueError as error:
        message = str(error)

        if "not found" in message.lower():
            raise HTTPException(
                status_code=404,
                detail=message,
            )

        raise HTTPException(
            status_code=409,
            detail=message,
        )

