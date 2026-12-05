
# from fastapi import APIRouter, Depends, HTTPException, Query
# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.schemas.clinical_fact import ClinicalFactResponse
# from app.services.timeline_service import get_patient_timeline


# router = APIRouter(tags=["Patient Timeline"])


# @router.get(
#     "/api/patients/{patient_id}/timeline",
#     response_model=list[ClinicalFactResponse]
# )
# def get_timeline(
#     patient_id: int,
#     include_unverified: bool = Query(default=False),
#     db: Session = Depends(get_db)
# ):
#     try:
#         timeline = get_patient_timeline(
#             db=db,
#             patient_id=patient_id,
#             include_unverified=include_unverified
#         )

#         return timeline

#     except ValueError as error:
#         raise HTTPException(
#             status_code=404,
#             detail=str(error)
#         )



from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.api.deps import (
    get_db,
    get_current_user,
    verify_patient_hospital_access,
)

from app.models.user import User
from app.models.clinical_fact import ClinicalFact
from app.models.document import Document

from app.schemas.clinical_fact import ClinicalFactResponse


router = APIRouter(tags=["Patient Timeline"])


@router.get(
    "/api/patients/{patient_id}/timeline",
    response_model=list[ClinicalFactResponse]
)
def get_timeline(
    patient_id: int,
    include_unverified: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    # ==========================================
    # HOSPITAL ADMIN ACCESS
    # ==========================================

    if current_user.role == "hospital_admin":

        patient = verify_patient_hospital_access(
            db,
            patient_id,
            current_user.hospital_id,
        )

        if not patient:
            raise HTTPException(
                status_code=404,
                detail="Patient not found in your hospital"
            )

        # Retrieve facts from this hospital's documents only
        query = (
            db.query(ClinicalFact)
            .join(
                Document,
                ClinicalFact.document_id == Document.id
            )
            .filter(
                ClinicalFact.patient_id == patient_id,
                Document.hospital_id == current_user.hospital_id
            )
        )

        # By default, admins see verified facts.
        # They can request all review statuses when needed.
        if not include_unverified:
            query = query.filter(
                ClinicalFact.verification_status == "verified"
            )

        return query.order_by(
            ClinicalFact.event_date.asc().nullslast(),
            ClinicalFact.id.asc()
        ).all()

    # ==========================================
    # PATIENT ACCESS
    # ==========================================

    if current_user.role == "patient":

        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=404,
                detail="Patient not found"
            )

        # Patients ALWAYS receive verified facts only.
        # include_unverified cannot override this restriction.
        return db.query(ClinicalFact).filter(
            ClinicalFact.patient_id == current_user.patient_id,
            ClinicalFact.verification_status == "verified"
        ).order_by(
            ClinicalFact.event_date.asc().nullslast(),
            ClinicalFact.id.asc()
        ).all()

    raise HTTPException(
        status_code=403,
        detail="Access denied"
    )

