
import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy.orm import Session

from app.models.email_otp import EmailOTP
from app.core.security import hash_password, verify_password


OTP_EXPIRY_MINUTES = 5
MAX_OTP_ATTEMPTS = 5


def generate_otp() -> str:
    """Generate a cryptographically secure, six-digit OTP."""
    return f"{secrets.randbelow(1_000_000):06d}"


def create_otp(db: Session, user_id: int) -> str:
    """
    Create a new OTP for a user.

    Any previously unused OTPs are invalidated.
    The caller is responsible for committing the transaction.
    """

    db.query(EmailOTP).filter(
        EmailOTP.user_id == user_id,
        EmailOTP.is_used.is_(False),
    ).update(
        {"is_used": True},
        synchronize_session=False,
    )

    otp = generate_otp()

    otp_record = EmailOTP(
        user_id=user_id,
        otp_hash=hash_password(otp),
        expires_at=datetime.now(timezone.utc)
        + timedelta(minutes=OTP_EXPIRY_MINUTES),
        attempts=0,
        is_used=False,
    )

    db.add(otp_record)
    db.flush()

    return otp


def verify_otp(
    db: Session,
    user_id: int,
    submitted_otp: str,
) -> str:
    """
    Verify the latest active OTP.

    Possible return values:
    - verified
    - invalid
    - expired
    - locked
    - missing

    The caller MUST commit the transaction even when
    the result is invalid, expired, or locked.
    """

    otp_record = (
        db.query(EmailOTP)
        .filter(
            EmailOTP.user_id == user_id,
            EmailOTP.is_used.is_(False),
        )
        .order_by(EmailOTP.id.desc())
        .with_for_update()
        .first()
    )

    if not otp_record:
        return "missing"

    if otp_record.expires_at <= datetime.now(timezone.utc):
        otp_record.is_used = True
        return "expired"

    if otp_record.attempts >= MAX_OTP_ATTEMPTS:
        otp_record.is_used = True
        return "locked"

    otp_record.attempts += 1

    if not verify_password(submitted_otp, otp_record.otp_hash):
        if otp_record.attempts >= MAX_OTP_ATTEMPTS:
            otp_record.is_used = True
            return "locked"

        return "invalid"

    otp_record.is_used = True
    return "verified"
