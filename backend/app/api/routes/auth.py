
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.api.deps import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.models.hospitals import Hospital
from app.models.user import User
from app.schemas.user import (
    HospitalRegistrationRequest,
    LoginRequest,
    TokenResponse,
)


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


# -----------------------------------------
# 1. HOSPITAL REGISTRATION
# -----------------------------------------

@router.post(
    "/register-hospital",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_hospital(
    data: HospitalRegistrationRequest,
    db: Session = Depends(get_db),
):
    # Check whether hospital email already exists
    existing_hospital = db.query(Hospital).filter(
        Hospital.email == data.hospital_email
    ).first()

    if existing_hospital:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="A hospital with this email already exists",
        )

    # Check whether admin email already exists
    existing_user = db.query(User).filter(
        User.email == data.admin_email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this admin email already exists",
        )

    try:
        # Create hospital
        hospital = Hospital(
            name=data.hospital_name,
            email=data.hospital_email,
            address=data.hospital_address,
            phone=data.hospital_phone,
        )

        db.add(hospital)

        # Flush sends the INSERT and obtains the hospital ID.
        # It does not commit the transaction.
        db.flush()

        # Create the hospital's first administrator
        admin = User(
            full_name=data.admin_full_name,
            email=data.admin_email,
            password_hash=hash_password(data.password),
            role="hospital_admin",
            hospital_id=hospital.id,
            patient_id=None,
            is_active=True,
        )

        db.add(admin)

        # Commit both records together
        db.commit()

        db.refresh(admin)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Hospital or admin email is already registered",
        )

    except Exception:
        db.rollback()
        raise

    # Generate access token after successful registration
    access_token = create_access_token(
        user_id=admin.id,
        role=admin.role,
    )

    return TokenResponse(
        access_token=access_token,
        user=admin,
    )


# -----------------------------------------
# 2. USER LOGIN
# -----------------------------------------

@router.post(
    "/login",
    response_model=TokenResponse,
)
def login(
    data: LoginRequest,
    db: Session = Depends(get_db),
):
    # Find user by email
    user = db.query(User).filter(
        User.email == data.email
    ).first()

    # Use the same error for unknown email and wrong password
    if not user or not verify_password(
        data.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Reject disabled accounts
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated",
        )

    # Generate JWT
    access_token = create_access_token(
        user_id=user.id,
        role=user.role,
    )

    return TokenResponse(
        access_token=access_token,
        user=user,
    )
