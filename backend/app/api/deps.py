
from collections.abc import Generator

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session

from app.db.session import SessionLocal
from app.core.security import decode_access_token
from app.models.user import User
from app.models.patient import Patient
from app.models.hospital_patient import hospital_patients


# -----------------------------------------
# DATABASE SESSION
# -----------------------------------------

def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()

    try:
        yield db
    finally:
        db.close()


# -----------------------------------------
# JWT AUTHENTICATION
# -----------------------------------------

bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:

    # Check whether Authorization header exists
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Extract token
    token = credentials.credentials

    # Validate JWT
    payload = decode_access_token(token)

    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Extract user ID from token
    user_id = payload.get("sub")

    try:
        user_id = int(user_id)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token payload",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Find user in database
    user = db.query(User).filter(
        User.id == user_id
    ).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Reject disabled accounts
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    # Ensure token role still matches the database role
    if payload.get("role") != user.role:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token role is no longer valid",
            headers={"WWW-Authenticate": "Bearer"},
        )

    return user


# -----------------------------------------
# ROLE-BASED AUTHORIZATION
# -----------------------------------------

def require_hospital_admin(
    current_user: User = Depends(get_current_user),
) -> User:

    if current_user.role != "hospital_admin":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Hospital Admin access required",
        )

    if current_user.hospital_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Admin account has no hospital association",
        )

    return current_user


def require_patient(
    current_user: User = Depends(get_current_user),
) -> User:

    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient access required",
        )

    if current_user.patient_id is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Patient account has no patient association",
        )

    return current_user


# -----------------------------------------
# HOSPITAL-PATIENT ACCESS CHECK
# -----------------------------------------

def verify_patient_hospital_access(
    db: Session,
    patient_id: int,
    hospital_id: int,
) -> Patient | None:

    patient = (
        db.query(Patient)
        .join(
            hospital_patients,
            Patient.id == hospital_patients.c.patient_id,
        )
        .filter(
            Patient.id == patient_id,
            hospital_patients.c.hospital_id == hospital_id,
        )
        .first()
    )

    return patient
