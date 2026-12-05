# from fastapi import APIRouter, Depends, HTTPException, status
# from sqlalchemy.orm import Session

# from app.api.deps import get_db
# from app.models.patient import Patient
# from app.models.document import Document

# from app.schemas.patient import (
#     PatientCreate,
#     PatientUpdate,
#     PatientResponse
# )


# router = APIRouter(
#     prefix="/api/patients",
#     tags=["Patients"]
# )


# # 1. CREATE PATIENT
# @router.post(
#     "/",
#     response_model=PatientResponse,
#     status_code=status.HTTP_201_CREATED
# )
# def create_patient(
#     patient_data: PatientCreate,
#     db: Session = Depends(get_db)
# ):

#     existing_patient = db.query(Patient).filter(
#         Patient.patient_reference == patient_data.patient_reference
#     ).first()

#     if existing_patient:
#         raise HTTPException(
#             status_code=409,
#             detail="Patient reference already exists"
#         )

#     new_patient = Patient(
#         patient_reference=patient_data.patient_reference,
#         display_name=patient_data.display_name
#     )

#     db.add(new_patient)
#     db.commit()
#     db.refresh(new_patient)

#     return new_patient


# # 2. GET ALL PATIENTS
# @router.get(
#     "/",
#     response_model=list[PatientResponse]
# )
# def get_patients(
#     db: Session = Depends(get_db)
# ):

#     patients = db.query(Patient).all()

#     return patients


# # 3. GET ONE PATIENT
# @router.get(
#     "/{patient_id}",
#     response_model=PatientResponse
# )
# def get_patient(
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

#     return patient


# # 4. UPDATE PATIENT
# @router.put(
#     "/{patient_id}",
#     response_model=PatientResponse
# )
# def update_patient(
#     patient_id: int,
#     patient_data: PatientUpdate,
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

#     patient.display_name = patient_data.display_name

#     db.commit()
#     db.refresh(patient)

#     return patient


# # 5. DELETE PATIENT
# @router.delete(
#     "/{patient_id}",
#     status_code=status.HTTP_200_OK
# )
# def delete_patient(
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

#     # Prevent deletion if documents are associated
#     associated_document = db.query(Document).filter(
#         Document.patient_id == patient_id
#     ).first()

#     if associated_document:
#         raise HTTPException(
#             status_code=409,
#             detail="Cannot delete patient while documents are associated"
#         )

#     db.delete(patient)
#     db.commit()

#     return {
#         "message": "Patient deleted successfully"
#     }


from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

import secrets

from app.api.deps import (
    get_db,
    get_current_user,
    require_hospital_admin,
)
from app.models.patient import Patient
from app.models.document import Document
from app.models.hospitals import Hospital
from app.models.user import User

from app.schemas.patient import (
    PatientCreate,
    PatientUpdate,
    PatientResponse,
)


router = APIRouter(
    prefix="/api/patients",
    tags=["Patients"],
)


# -----------------------------------------
# HELPER: GET PATIENT WITH HOSPITAL ACCESS
# -----------------------------------------

def get_hospital_patient(
    patient_id: int,
    hospital_id: int,
    db: Session,
) -> Patient:

    patient = (
        db.query(Patient)
        .join(Patient.hospitals)
        .filter(
            Patient.id == patient_id,
            Hospital.id == hospital_id,
        )
        .first()
    )

    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found in your hospital",
        )

    return patient


# -----------------------------------------
# 1. CREATE PATIENT
# -----------------------------------------


@router.post(
    "/",
    response_model=PatientResponse,
    status_code=status.HTTP_201_CREATED
)
def create_patient(
    patient_data: PatientCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin)
):
    # 1. Find the admin's hospital
    hospital = db.query(Hospital).filter(
        Hospital.id == current_user.hospital_id,
        Hospital.is_active.is_(True)
    ).first()

    if not hospital:
        raise HTTPException(
            status_code=403,
            detail="Your hospital is inactive or unavailable"
        )

    # 2. Generate a unique Patient Reference ID
    while True:
        patient_reference = f"CE-{secrets.token_hex(6).upper()}"

        existing_patient = db.query(Patient).filter(
            Patient.patient_reference == patient_reference
        ).first()

        if not existing_patient:
            break

    # 3. Create the patient
    new_patient = Patient(
        patient_reference=patient_reference,
        display_name=patient_data.display_name
    )

    # 4. Associate the patient with this hospital
    new_patient.hospitals.append(hospital)

    # 5. Save everything to the database
    try:
        db.add(new_patient)
        db.commit()
        db.refresh(new_patient)

    except Exception:
        db.rollback()
        raise

    return new_patient



# -----------------------------------------
# 2. GET PATIENTS
# -----------------------------------------

@router.get(
    "/",
    response_model=list[PatientResponse],
)
def get_patients(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "hospital_admin":
        patients = (
            db.query(Patient)
            .join(Patient.hospitals)
            .filter(Hospital.id == current_user.hospital_id)
            .all()
        )

        return patients

    if current_user.role == "patient":
        patient = db.query(Patient).filter(
            Patient.id == current_user.patient_id
        ).first()

        return [patient] if patient else []

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access denied",
    )


# -----------------------------------------
# 3. GET ONE PATIENT
# -----------------------------------------

@router.get(
    "/{patient_id}",
    response_model=PatientResponse,
)
def get_patient(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role == "hospital_admin":
        return get_hospital_patient(
            patient_id,
            current_user.hospital_id,
            db,
        )

    if current_user.role == "patient":
        if current_user.patient_id != patient_id:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found",
            )

        patient = db.query(Patient).filter(
            Patient.id == patient_id
        ).first()

        if not patient:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Patient not found",
            )

        return patient

    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Access denied",
    )


# -----------------------------------------
# 4. UPDATE PATIENT
# -----------------------------------------

@router.put(
    "/{patient_id}",
    response_model=PatientResponse,
)
def update_patient(
    patient_id: int,
    patient_data: PatientUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):
    patient = get_hospital_patient(
        patient_id,
        current_user.hospital_id,
        db,
    )

    patient.display_name = patient_data.display_name

    db.commit()
    db.refresh(patient)

    return patient


# -----------------------------------------
# 5. REMOVE PATIENT FROM THIS HOSPITAL
# -----------------------------------------

@router.delete(
    "/{patient_id}",
    status_code=status.HTTP_200_OK,
)
def remove_patient_from_hospital(
    patient_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hospital_admin),
):
    patient = get_hospital_patient(
        patient_id,
        current_user.hospital_id,
        db,
    )

    # Do not remove the hospital association while it still
    # owns documents belonging to this patient.
    associated_document = db.query(Document).filter(
        Document.patient_id == patient_id,
        Document.hospital_id == current_user.hospital_id,
    ).first()

    if associated_document:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                "This hospital still has documents for the patient. "
                "Preserve or archive those records before removing the association."
            ),
        )

    hospital = db.query(Hospital).filter(
        Hospital.id == current_user.hospital_id
    ).first()

    try:
        patient.hospitals.remove(hospital)
        db.commit()

    except Exception:
        db.rollback()
        raise

    return {
        "message": "Patient association removed from this hospital. "
                   "The patient's unified identity has been preserved."
    }
