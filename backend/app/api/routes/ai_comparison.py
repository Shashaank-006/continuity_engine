# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db

# from app.schemas.ai_comparison import AIComparisonResponse

# from app.services.ai_comparison_service import (
#     get_ai_comparison
# )


# router = APIRouter(
#     tags=["AI Contextual Comparison"]
# )


# @router.get(
#     "/api/patients/{patient_id}/ai-comparison",
#     response_model=AIComparisonResponse
# )
# def ai_comparison(
#     patient_id: int,
#     db: Session = Depends(get_db)
# ):

#     try:
#         return get_ai_comparison(
#             db=db,
#             patient_id=patient_id
#         )

#     except ValueError as e:
#         raise HTTPException(
#             status_code=404,
#             detail=str(e)
#         )

#     except RuntimeError as e:
#         raise HTTPException(
#             status_code=502,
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

from app.schemas.ai_comparison import AIComparisonResponse

from app.services.ai_comparison_service import (
    get_ai_comparison
)


router = APIRouter(
    tags=["AI Contextual Comparison"]
)


@router.get(
    "/api/patients/{patient_id}/ai-comparison",
    response_model=AIComparisonResponse
)
def ai_comparison(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin)
):

    # Verify patient belongs to the admin's hospital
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
        return get_ai_comparison(
            db=db,
            patient_id=patient_id,
            hospital_id=current_user.hospital_id
        )

    except ValueError as error:
        raise HTTPException(
            status_code=404,
            detail=str(error)
        )

    except RuntimeError as error:
        raise HTTPException(
            status_code=502,
            detail=str(error)
        )
