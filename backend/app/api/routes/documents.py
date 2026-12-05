# from pathlib import Path

# from fastapi import (
#     APIRouter,
#     Depends,
#     HTTPException,
#     UploadFile,
#     File,
#     status
# )

# from app.models.clinical_fact import ClinicalFact
# import logging

# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.models.patient import Patient
# from app.models.document import Document
# from app.schemas.document import DocumentResponse
# from app.services.storage_service import save_file, delete_file


# router = APIRouter(tags=["Documents"])
# logger = logging.getLogger(__name__)


# # Allowed file types
# ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}

# MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# # 1. UPLOAD DOCUMENT
# @router.post(
#     "/api/patients/{patient_id}/documents/",
#     response_model=DocumentResponse,
#     status_code=status.HTTP_201_CREATED
# )
# def upload_document(
#     patient_id: int,
#     file: UploadFile = File(...),
#     db: Session = Depends(get_db)
# ):

#     # Check whether patient exists
#     patient = db.query(Patient).filter(
#         Patient.id == patient_id
#     ).first()

#     if not patient:
#         raise HTTPException(
#             status_code=404,
#             detail="Patient not found"
#         )

#     # Validate file extension
#     extension = Path(file.filename or "").suffix.lower()

#     if extension not in ALLOWED_EXTENSIONS:
#         raise HTTPException(
#             status_code=400,
#             detail="Only PDF, JPG, JPEG and PNG files are allowed"
#         )

#     # Read file
#     file_content = file.file.read()

#     # Validate file size
#     if not file_content:
#         raise HTTPException(
#             status_code=400,
#             detail="Uploaded file is empty"
#         )

#     if len(file_content) > MAX_FILE_SIZE:
#         raise HTTPException(
#             status_code=400,
#             detail="File size cannot exceed 10 MB"
#         )

#     # Validate actual file content, not just extension
#     signatures = {
#         ".pdf": file_content.startswith(b"%PDF-"),
#         ".jpg": file_content.startswith(b"\xff\xd8\xff"),
#         ".jpeg": file_content.startswith(b"\xff\xd8\xff"),
#         ".png": file_content.startswith(b"\x89PNG\r\n\x1a\n"),
#     }

#     if not signatures[extension]:
#         raise HTTPException(
#             status_code=400,
#             detail="File content does not match its extension"
#         )

#     # Save actual file
#     storage_path = save_file(
#         file_content,
#         patient_id,
#         file.filename
#     )

#     # Create database record
#     document = Document(
#         patient_id=patient_id,
#         filename=file.filename,
#         storage_path=storage_path,
#         content_type=file.content_type or "application/octet-stream",
#         file_size=len(file_content),
#         status="uploaded"
#     )

#     try:
#         db.add(document)
#         db.commit()
#         db.refresh(document)

#     except Exception:
#         db.rollback()
#         delete_file(storage_path)
#         raise

#     return document


# # 2. GET ALL DOCUMENTS FOR A PATIENT
# @router.get(
#     "/api/patients/{patient_id}/documents/",
#     response_model=list[DocumentResponse]
# )
# def get_patient_documents(
#     patient_id: int,
#     db: Session = Depends(get_db)
# ):

#     patient = db.query(Patient).filter(
#         Patient.id == patient_id
#     ).first()

#     if not patient:
#         raise HTTPException(
#             status_code=404,
#             detail="Patient not found"
#         )

#     documents = db.query(Document).filter(
#         Document.patient_id == patient_id
#     ).all()

#     return documents


# # 3. GET ONE DOCUMENT
# @router.get(
#     "/api/documents/{document_id}",
#     response_model=DocumentResponse
# )
# def get_document(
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

#     return document


# # 4. DELETE DOCUMENT
# @router.delete(
#     "/api/documents/{document_id}"
# )
# def delete_document(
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

#     storage_path = document.storage_path

#     try:
#         # Delete all clinical facts associated with this document
#         db.query(ClinicalFact).filter(
#             ClinicalFact.document_id == document_id
#         ).delete(synchronize_session=False)

#         # Delete the document database record
#         db.delete(document)

#         # Commit both deletions together
#         db.commit()

#     except Exception:
#         db.rollback()
#         raise

#     # Delete the actual physical file after database commit
#     try:
#         delete_file(storage_path)

#     except OSError:
#         # Database deletion succeeded, but physical cleanup failed
#         logger.exception(
#             "Document %s deleted from database, but file cleanup failed",
#             document_id
#         )

#     return {
#         "message": "Document and associated clinical facts deleted successfully"
#     }


from pathlib import Path
import logging

from fastapi import (
    APIRouter,
    Depends,
    HTTPException,
    UploadFile,
    File,
    status,
)
from sqlalchemy.orm import Session

from app.api.deps import (
    get_db,
    get_current_user,
    require_hospital_admin,
    verify_patient_hospital_access,
)
from app.models.patient import Patient
from app.models.document import Document
from app.models.clinical_fact import ClinicalFact
from app.models.user import User
from app.schemas.document import DocumentResponse
from app.services.storage_service import save_file, delete_file


router = APIRouter(tags=["Documents"])
logger = logging.getLogger(__name__)


# Allowed file types
ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}

MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB


# --------------------------------------------------
# 1. UPLOAD DOCUMENT - HOSPITAL ADMIN ONLY
# --------------------------------------------------

@router.post(
    "/api/patients/{patient_id}/documents/",
    response_model=DocumentResponse,
    status_code=status.HTTP_201_CREATED,
)
def upload_document(
    patient_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):

    # Check whether this patient belongs to the admin's hospital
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

    # Validate file extension
    filename = file.filename or ""
    extension = Path(filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Only PDF, JPG, JPEG and PNG files are allowed",
        )

    # Read file
    file_content = file.file.read()

    # Validate file size
    if not file_content:
        raise HTTPException(
            status_code=400,
            detail="Uploaded file is empty",
        )

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=400,
            detail="File size cannot exceed 10 MB",
        )

    # Validate actual file content, not just extension
    signatures = {
        ".pdf": file_content.startswith(b"%PDF-"),
        ".jpg": file_content.startswith(b"\xff\xd8\xff"),
        ".jpeg": file_content.startswith(b"\xff\xd8\xff"),
        ".png": file_content.startswith(b"\x89PNG\r\n\x1a\n"),
    }

    if not signatures[extension]:
        raise HTTPException(
            status_code=400,
            detail="File content does not match its extension",
        )

    # Save the physical file
    storage_path = save_file(
        file_content,
        patient_id,
        filename,
    )

    # Create document database record
    document = Document(
        patient_id=patient_id,
        hospital_id=current_user.hospital_id,
        filename=filename,
        storage_path=storage_path,
        content_type=file.content_type or "application/octet-stream",
        file_size=len(file_content),
        status="uploaded",
    )

    try:
        db.add(document)
        db.commit()
        db.refresh(document)

    except Exception:
        db.rollback()

        try:
            delete_file(storage_path)
        except OSError:
            logger.exception(
                "Could not clean up uploaded file after database failure"
            )

        raise

    return document


# --------------------------------------------------
# 2. GET ALL DOCUMENTS FOR A PATIENT
# --------------------------------------------------

@router.get(
    "/api/patients/{patient_id}/documents/",
    response_model=list[DocumentResponse],
)
def get_patient_documents(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    # Hospital Admin: only documents from their own hospital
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

        documents = db.query(Document).filter(
            Document.patient_id == patient_id,
            Document.hospital_id == current_user.hospital_id,
        ).all()

        return documents

    # Patient: only their own documents
    if current_user.role == "patient":

        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=404,
                detail="Patient not found",
            )

        documents = db.query(Document).filter(
            Document.patient_id == current_user.patient_id,
        ).all()

        return documents

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


# --------------------------------------------------
# 3. GET ONE DOCUMENT
# --------------------------------------------------

@router.get(
    "/api/documents/{document_id}",
    response_model=DocumentResponse,
)
def get_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    document = db.query(Document).filter(
        Document.id == document_id,
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found",
        )

    # Hospital Admin: verify hospital ownership
    if current_user.role == "hospital_admin":

        if document.hospital_id != current_user.hospital_id:
            raise HTTPException(
                status_code=404,
                detail="Document not found",
            )

        return document

    # Patient: verify patient ownership
    if current_user.role == "patient":

        if document.patient_id != current_user.patient_id:
            raise HTTPException(
                status_code=404,
                detail="Document not found",
            )

        return document

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


# --------------------------------------------------
# 4. DELETE DOCUMENT - HOSPITAL ADMIN ONLY
# --------------------------------------------------

@router.delete(
    "/api/documents/{document_id}",
)
def delete_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):

    document = db.query(Document).filter(
        Document.id == document_id,
        Document.hospital_id == current_user.hospital_id,
    ).first()

    if not document:
        raise HTTPException(
            status_code=404,
            detail="Document not found in your hospital",
        )

    storage_path = document.storage_path

    try:
        # Delete clinical facts associated with this document
        db.query(ClinicalFact).filter(
            ClinicalFact.document_id == document_id,
        ).delete(synchronize_session=False)

        # Delete the document database record
        db.delete(document)

        # Commit both deletions together
        db.commit()

    except Exception:
        db.rollback()
        raise

    # Delete the physical file after database commit
    try:
        delete_file(storage_path)

    except OSError:
        logger.exception(
            "Document %s deleted from database, but physical file cleanup failed",
            document_id,
        )

    return {
        "message": "Document and associated clinical facts deleted successfully"
    }
