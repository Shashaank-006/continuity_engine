
import secrets

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.api.deps import get_db
from app.core.languages import DEFAULT_LANGUAGE
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
)
from app.models.hospitals import Hospital
from app.models.patient import Patient
from app.models.user import User
from app.models.email_otp import EmailOTP

from app.schemas.user import (
    HospitalRegistrationRequest,
    PatientRegistrationRequest,
    LoginRequest,
    TokenResponse,
    VerifyEmailRequest,
    RegistrationPendingResponse,
)

from app.services.otp_service import create_otp, verify_otp
from app.services.email_service import send_otp_email


router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"],
)


# --------------------------------------------------
# HOSPITAL REGISTRATION
# --------------------------------------------------

@router.post(
    "/register/hospital",
    response_model=RegistrationPendingResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_hospital(
    payload: HospitalRegistrationRequest,
    db: Session = Depends(get_db),
):
    existing_hospital = db.query(Hospital).filter(
        Hospital.email == payload.hospital_email
    ).first()

    existing_user = db.query(User).filter(
        User.email == payload.admin_email
    ).first()

    if existing_hospital or existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Hospital or admin email is already registered",
        )

    try:
        hospital = Hospital(
            name=payload.hospital_name,
            email=payload.hospital_email,
            address=payload.address,
            phone=payload.phone,
            verification_status="pending_verification",
        )

        db.add(hospital)
        db.flush()

        admin = User(
            full_name=payload.admin_full_name,
            email=payload.admin_email,
            password_hash=hash_password(payload.password),
            role="hospital_admin",
            hospital_id=hospital.id,
            patient_id=None,
            is_active=True,
            is_email_verified=False,
        )

        db.add(admin)
        db.flush()

        otp = create_otp(db, admin.id)

        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Hospital or admin email is already registered",
        )

    except Exception:
        db.rollback()
        raise

    try:
        send_otp_email(admin.email, otp)
    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration saved, but verification email could not be sent. Please request another OTP.",
        )

    return RegistrationPendingResponse(
        message="Hospital registered. Please verify your email to continue.",
        email=admin.email,
    )


# --------------------------------------------------
# PATIENT REGISTRATION
# --------------------------------------------------

@router.post(
    "/register/patient",
    response_model=RegistrationPendingResponse,
    status_code=status.HTTP_201_CREATED,
)
def register_patient(
    payload: PatientRegistrationRequest,
    db: Session = Depends(get_db),
):
    existing_user = db.query(User).filter(
        User.email == payload.email
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Email is already registered",
        )

    # A patient reference alone is not sufficient proof
    # that someone owns an existing patient record.
    if payload.patient_reference:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Linking an existing patient record requires a verified invitation. Please register without a patient reference.",
        )

    try:
        patient_reference = (
            "CE-" + secrets.token_hex(6).upper()
        )

        patient = Patient(
            patient_reference=patient_reference,
            display_name=payload.full_name,
            preferred_language=DEFAULT_LANGUAGE,
        )

        db.add(patient)
        db.flush()

        patient_user = User(
            full_name=payload.full_name,
            email=payload.email,
            password_hash=hash_password(payload.password),
            role="patient",
            hospital_id=None,
            patient_id=patient.id,
            is_active=True,
            is_email_verified=False,
        )

        db.add(patient_user)
        db.flush()

        otp = create_otp(db, patient_user.id)

        db.commit()

    except IntegrityError:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Registration conflict. Please try again.",
        )

    except Exception:
        db.rollback()
        raise

    try:
        send_otp_email(patient_user.email, otp)
    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Registration saved, but verification email could not be sent. Please request another OTP.",
        )

    return RegistrationPendingResponse(
        message="Registration successful. Please verify your email.",
        email=patient_user.email,
    )


# --------------------------------------------------
# EMAIL VERIFICATION
# --------------------------------------------------

@router.post("/verify-email")
def verify_email(
    payload: VerifyEmailRequest,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.email == payload.email
    ).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Account not found",
        )

    if user.is_email_verified:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email is already verified",
        )

    try:
        result = verify_otp(
            db=db,
            user_id=user.id,
            submitted_otp=payload.otp,
        )

        # Commit even for invalid/expired attempts so that
        # attempt counters and OTP invalidation are preserved.
        db.commit()

    except Exception:
        db.rollback()
        raise

    if result == "invalid":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Incorrect OTP",
        )

    if result == "expired":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OTP has expired. Please request another OTP.",
        )

    if result == "locked":
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Maximum OTP attempts exceeded. Please request another OTP.",
        )

    if result == "missing":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active OTP found. Please request another OTP.",
        )

    user.is_email_verified = True

    if user.role == "hospital_admin":
        hospital = db.query(Hospital).filter(
            Hospital.id == user.hospital_id
        ).first()

        if not hospital:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Associated hospital not found",
            )

        hospital.verification_status = "pending_approval"

    db.commit()

    return {
        "message": "Email verified successfully",
        "next_step": (
            "Your hospital registration is awaiting institutional approval."
            if user.role == "hospital_admin"
            else "You can now log in."
        ),
    }


# --------------------------------------------------
# RESEND OTP
# --------------------------------------------------

@router.post("/resend-otp")
def resend_otp(
    email: str,
    db: Session = Depends(get_db),
):
    email = email.strip().lower()

    user = db.query(User).filter(
        User.email == email
    ).first()

    # Generic response prevents revealing whether an email
    # belongs to a registered account.
    generic_response = {
        "message": "If the account requires verification, an OTP will be sent."
    }

    if not user or user.is_email_verified:
        return generic_response

    latest_otp = db.query(EmailOTP).filter(
        EmailOTP.user_id == user.id
    ).order_by(
        EmailOTP.id.desc()
    ).first()

    if latest_otp:
        from datetime import datetime, timedelta, timezone

        cooldown = timedelta(seconds=60)
        now = datetime.now(timezone.utc)

        if now - latest_otp.created_at < cooldown:
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Please wait before requesting another OTP.",
            )

    try:
        otp = create_otp(db, user.id)
        db.commit()

    except Exception:
        db.rollback()
        raise

    try:
        send_otp_email(user.email, otp)
    except RuntimeError:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Unable to send verification email. Please try again later.",
        )

    return generic_response


# --------------------------------------------------
# LOGIN
# --------------------------------------------------

@router.post("/login", response_model=TokenResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
):
    user = db.query(User).filter(
        User.email == payload.email
    ).first()

    if not user or not verify_password(
        payload.password,
        user.password_hash,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is inactive",
        )

    if not user.is_email_verified:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please verify your email before logging in",
        )

    if user.role == "hospital_admin":
        hospital = db.query(Hospital).filter(
            Hospital.id == user.hospital_id
        ).first()

        if not hospital or not hospital.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Hospital account is inactive",
            )

        if hospital.verification_status != "approved":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Hospital registration is awaiting institutional approval",
            )

    elif user.role == "patient":
        if not user.patient_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Patient account is not linked correctly",
            )

    else:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Invalid account role",
        )

    access_token = create_access_token(
        user_id=user.id,
        role=user.role,
    )

    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=user,
    )
