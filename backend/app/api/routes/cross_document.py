# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db

# from app.schemas.cross_document import (
#     CrossDocumentReviewResponse
# )

# from app.services.cross_document_service import (
#     get_cross_document_review
# )


# router = APIRouter(
#     tags=["Cross-Document Intelligence"]
# )


# @router.get(
#     "/api/patients/{patient_id}/cross-document-review",
#     response_model=CrossDocumentReviewResponse
# )
# def cross_document_review(
#     patient_id: int,
#     db: Session = Depends(get_db)
# ):

#     try:
#         return get_cross_document_review(
#             db=db,
#             patient_id=patient_id
#         )

#     except ValueError as e:
#         raise HTTPException(
#             status_code=404,
#             detail=str(e)
#         )


from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import (
    get_db,
    require_hospital_admin,
    verify_patient_hospital_access
)

from app.models.user import User

from app.schemas.cross_document import (
    CrossDocumentReviewResponse
)

from app.services.cross_document_service import (
    get_cross_document_review
)


router = APIRouter(
    tags=["Cross-Document Intelligence"]
)


@router.get(
    "/api/patients/{patient_id}/cross-document-review",
    response_model=CrossDocumentReviewResponse
)
def cross_document_review(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin)
):

    # Verify that the patient belongs to this hospital
    patient = verify_patient_hospital_access(
        db,
        patient_id,
        current_user.hospital_id
    )

    if not patient:
        raise HTTPException(
            status_code=404,
            detail="Patient not found in your hospital"
        )

    try:
        return get_cross_document_review(
            db=db,
            patient_id=patient_id,
            hospital_id=current_user.hospital_id
        )

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )
