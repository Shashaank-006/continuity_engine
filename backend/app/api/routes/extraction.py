
# from datetime import datetime, timezone

# from fastapi import APIRouter, Depends, HTTPException
# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.models.document import Document
# from app.services.extraction_service import extract_document_text


# router = APIRouter(
#     prefix="/api/documents",
#     tags=["Extraction"]
# )


# # ==========================================
# # 1. EXTRACT TEXT AND SAVE IT IN DATABASE
# # ==========================================

# @router.post("/{document_id}/extract")
# def extract_document(
#     document_id: int,
#     db: Session = Depends(get_db)
# ):

#     document = db.query(Document).filter(
#         Document.id == document_id
#     ).first()

#     if not document:
#         raise HTTPException(
#             status_code=404,
#             detail="Document not found"
#         )

#     try:

#         # Update processing status
#         document.status = "processing"
#         document.processing_error = None
#         db.commit()

#         # Extract PDF text or perform OCR
#         result = extract_document_text(
#             document.storage_path
#         )

#         # Save extraction results
#         document.extracted_text = result["full_text"]
#         document.page_count = result["total_pages"]

#         document.extraction_method = (
#             result["extraction_method"]
#         )

#         document.processed_at = datetime.now(
#             timezone.utc
#         )

#         document.status = "extracted"

#         db.commit()
#         db.refresh(document)

#         return {
#             "document_id": document.id,
#             "filename": document.filename,
#             "status": document.status,
#             "total_pages": document.page_count,
#             "extraction_method": document.extraction_method,
#             "processed_at": document.processed_at,
#             "pages": result["pages"],
#             "full_text": document.extracted_text
#         }

#     except Exception as exc:

#         db.rollback()

#         # Retrieve document again after rollback
#         document = db.query(Document).filter(
#             Document.id == document_id
#         ).first()

#         if document:

#             document.status = "failed"
#             document.processing_error = str(exc)
#             db.commit()

#         if isinstance(exc, FileNotFoundError):
#             raise HTTPException(
#                 status_code=404,
#                 detail=str(exc)
#             )

#         if isinstance(exc, ValueError):
#             raise HTTPException(
#                 status_code=400,
#                 detail=str(exc)
#             )

#         raise HTTPException(
#             status_code=500,
#             detail="Document extraction failed"
#         )


# # ==========================================
# # 2. RETRIEVE PREVIOUSLY EXTRACTED TEXT
# # ==========================================

# @router.get("/{document_id}/extracted-text")
# def get_extracted_text(
#     document_id: int,
#     db: Session = Depends(get_db)
# ):

#     document = db.query(Document).filter(
#         Document.id == document_id
#     ).first()

#     if not document:
#         raise HTTPException(
#             status_code=404,
#             detail="Document not found"
#         )

#     if document.status != "extracted":
#         raise HTTPException(
#             status_code=409,
#             detail="Document has not been successfully extracted"
#         )

#     return {
#         "document_id": document.id,
#         "filename": document.filename,
#         "page_count": document.page_count,
#         "extraction_method": document.extraction_method,
#         "processed_at": document.processed_at,
#         "extracted_text": document.extracted_text
#     }


from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.api.deps import get_db, get_current_user, require_hospital_admin
from app.models.document import Document
from app.models.user import User
from app.services.extraction_service import extract_document_text


router = APIRouter(
    prefix="/api/documents",
    tags=["Extraction"]
)


# ==========================================
# 1. EXTRACT TEXT AND SAVE IT IN DATABASE
# ==========================================

@router.post("/{document_id}/extract")
def extract_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin)
):

    # Find document belonging to the admin's hospital
    document = db.query(Document).filter(
        Document.id == document_id,
        Document.hospital_id == current_user.hospital_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    try:

        # Update processing status
        document.status = "processing"
        document.processing_error = None
        db.commit()

        # Extract PDF text or perform OCR
        result = extract_document_text(
            document.storage_path
        )

        # Save extraction results
        document.extracted_text = result["full_text"]
        document.page_count = result["total_pages"]
        document.extraction_method = result["extraction_method"]

        document.processed_at = datetime.now(
            timezone.utc
        )

        document.status = "extracted"

        db.commit()
        db.refresh(document)

        return {
            "document_id": document.id,
            "filename": document.filename,
            "status": document.status,
            "total_pages": document.page_count,
            "extraction_method": document.extraction_method,
            "processed_at": document.processed_at,
            "pages": result["pages"],
            "full_text": document.extracted_text
        }

    except Exception as exc:

        db.rollback()

        # Retrieve document again after rollback,
        # while maintaining hospital ownership restriction
        document = db.query(Document).filter(
            Document.id == document_id,
            Document.hospital_id == current_user.hospital_id
        ).first()

        if document:
            document.status = "failed"
            document.processing_error = str(exc)
            db.commit()

        if isinstance(exc, FileNotFoundError):
            raise HTTPException(
                status_code=404,
                detail="Document file not found"
            )

        if isinstance(exc, ValueError):
            raise HTTPException(
                status_code=400,
                detail=str(exc)
            )

        raise HTTPException(
            status_code=500,
            detail="Document extraction failed"
        )


# ==========================================
# 2. RETRIEVE PREVIOUSLY EXTRACTED TEXT
# ==========================================

@router.get("/{document_id}/extracted-text")
def get_extracted_text(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    document = db.query(Document).filter(
        Document.id == document_id
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found"
        )

    if current_user.role == "hospital_admin":
        if document.hospital_id != current_user.hospital_id:
            raise HTTPException(
                status_code=404,
                detail="Document not found"
            )
    elif current_user.role == "patient":
        if document.patient_id != current_user.patient_id:
            raise HTTPException(
                status_code=404,
                detail="Document not found"
            )
    else:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    if document.status != "extracted":
        raise HTTPException(
            status_code=409,
            detail="Document has not been successfully extracted"
        )

    return {
        "document_id": document.id,
        "filename": document.filename,
        "page_count": document.page_count,
        "extraction_method": document.extraction_method,
        "processed_at": document.processed_at,
        "extracted_text": document.extracted_text
    }
