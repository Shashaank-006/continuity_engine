"""API route for multilingual AI prescription explanations."""

import logging

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.api.deps import (
    get_current_user,
    get_db,
    verify_patient_hospital_access,
)
from app.models.document import Document
from app.models.patient import Patient
from app.models.user import User
from app.schemas.prescription_explanation import (
    PrescriptionExplanationRequest,
    PrescriptionExplanationResponse,
)
from app.services.prescription_explanation_service import (
    generate_prescription_explanation,
)

router = APIRouter(tags=["Prescription Explanation"])
logger = logging.getLogger(__name__)


@router.post(
    "/api/patients/{patient_id}/documents/{document_id}/explanation",
    response_model=PrescriptionExplanationResponse,
)
def explain_patient_prescription(
    patient_id: int,
    document_id: int,
    request: PrescriptionExplanationRequest | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # 1. Verify patient & document access using existing role/hospital rules
    if current_user.role == "hospital_admin":
        patient = verify_patient_hospital_access(
            db,
            patient_id,
            current_user.hospital_id,
        )
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found in your hospital",
            )

        document = (
            db.query(Document)
            .filter(
                Document.id == document_id,
                Document.patient_id == patient_id,
                Document.hospital_id == current_user.hospital_id,
            )
            .first()
        )
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found",
            )

    elif current_user.role == "patient":
        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found",
            )

        patient = (
            db.query(Patient)
            .filter(Patient.id == current_user.patient_id)
            .first()
        )
        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found",
            )

        document = (
            db.query(Document)
            .filter(
                Document.id == document_id,
                Document.patient_id == current_user.patient_id,
            )
            .first()
        )
        if not document:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Document not found",
            )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    # 2. Ensure document text extraction has succeeded
    if (
        document.status != "extracted"
        or not document.extracted_text
        or not document.extracted_text.strip()
    ):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Document has not been successfully extracted",
        )

    # 3. Generate explanation in requested or saved preferred language
    requested_language = request.language if request is not None else None

    try:
        return generate_prescription_explanation(
            document=document,
            patient=patient,
            requested_language=requested_language,
        )
    except ValueError as error:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(error),
        )
    except Exception:
        logger.exception(
            "Prescription explanation failed for patient %s document %s",
            patient_id,
            document_id,
        )
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Failed to generate prescription explanation. Please try again later.",
        )
