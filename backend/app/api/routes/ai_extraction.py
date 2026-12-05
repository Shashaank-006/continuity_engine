# import logging

# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.services.ai_extraction_service import extract_and_save_clinical_facts

# router = APIRouter(tags=["AI Clinical Extraction"])

# logger = logging.getLogger(__name__)


# @router.post("/api/documents/{document_id}/extract-facts")
# def extract_facts(
#     document_id: int,
#     db: Session = Depends(get_db)
# ):
#     try:
#         result = extract_and_save_clinical_facts(
#             db,
#             document_id
#         )

#         return result

#     except ValueError as error:
#         message = str(error)

#         if "not found" in message.lower():
#             raise HTTPException(
#                 status_code=404,
#                 detail=message
#             )

#         if "already exist" in message.lower():
#             raise HTTPException(
#                 status_code=409,
#                 detail=message
#             )

#         raise HTTPException(
#             status_code=400,
#             detail=message
#         )

#     except Exception:
#         logger.exception(
#             "AI clinical extraction failed for document %s",
#             document_id
#         )

#         raise HTTPException(
#             status_code=500,
#             detail="Clinical extraction failed. Check server logs."
#         )


import logging

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_db, require_hospital_admin
from app.models.document import Document
from app.models.user import User
from app.services.ai_extraction_service import extract_and_save_clinical_facts


router = APIRouter(tags=["AI Clinical Extraction"])

logger = logging.getLogger(__name__)


@router.post("/api/documents/{document_id}/extract-facts")
def extract_facts(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin)
):

    # 1. Verify that the document belongs to this admin's hospital
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.hospital_id == current_user.hospital_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    # 2. Run the existing Gemini clinical fact extraction service
    try:
        result = extract_and_save_clinical_facts(
            db,
            document_id
        )

        return result

    except ValueError as error:
        message = str(error)

        if "not found" in message.lower():
            raise HTTPException(
                status_code=404,
                detail=message
            )

        if "already exist" in message.lower():
            raise HTTPException(
                status_code=409,
                detail=message
            )

        raise HTTPException(
            status_code=400,
            detail=message
        )

    except Exception:
        logger.exception(
            "AI clinical extraction failed for document %s",
            document_id
        )

        raise HTTPException(
            status_code=500,
            detail="Clinical extraction failed. Check server logs."
        )
