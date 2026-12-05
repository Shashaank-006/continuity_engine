# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db

# from app.schemas.patient_briefing import (
#     PatientBriefingResponse
# )

# from app.services.patient_briefing_service import (
#     generate_patient_briefing
# )


# router = APIRouter(
#     tags=["AI Patient Briefing"]
# )


# @router.get(
#     "/api/patients/{patient_id}/briefing",
#     response_model=PatientBriefingResponse
# )
# def get_patient_briefing(
#     patient_id: int,
#     db: Session = Depends(get_db)
# ):

#     try:
#         return generate_patient_briefing(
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
    get_current_user,
    verify_patient_hospital_access
)

from app.models.user import User

from app.schemas.patient_briefing import (
    PatientBriefingResponse
)

from app.services.patient_briefing_service import (
    generate_patient_briefing
)


router = APIRouter(
    tags=["AI Patient Briefing"]
)


@router.get(
    "/api/patients/{patient_id}/briefing",
    response_model=PatientBriefingResponse
)
def get_patient_briefing(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    # Hospital Admin: only their hospital's records
    if current_user.role == "hospital_admin":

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

        hospital_id = current_user.hospital_id

    # Patient: only their own unified medical history
    elif current_user.role == "patient":

        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=404,
                detail="Patient not found"
            )

        hospital_id = None

    else:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    try:
        return generate_patient_briefing(
            db=db,
            patient_id=patient_id,
            hospital_id=hospital_id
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
