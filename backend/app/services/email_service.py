
import smtplib

from email.message import EmailMessage

from app.core.config import settings


def send_otp_email(
    recipient_email: str,
    otp: str,
) -> None:

    # Create email message
    message = EmailMessage()

    message["Subject"] = "Continuity Engine - Email Verification"
    message["From"] = settings.smtp_from_email
    message["To"] = recipient_email

    # Plain-text email
    message.set_content(
        f"""
Hello,

Thank you for registering with Continuity Engine.

Your email verification OTP is:

{otp}

This OTP is valid for 5 minutes.

Please do not share this OTP with anyone.

If you did not request this verification, you can ignore this email.

Regards,
Continuity Engine Team
"""
    )

    # HTML email
    message.add_alternative(
        f"""
        <html>
            <body>
                <h2>Continuity Engine</h2>

                <p>Hello,</p>

                <p>
                    Thank you for registering with
                    <strong>Continuity Engine</strong>.
                </p>

                <p>Your email verification OTP is:</p>

                <h1 style="letter-spacing: 6px;">
                    {otp}
                </h1>

                <p>This OTP is valid for <strong>5 minutes</strong>.</p>

                <p>Do not share this OTP with anyone.</p>

                <p>Regards,<br>Continuity Engine Team</p>
            </body>
        </html>
        """,
        subtype="html",
    )

    try:
        # Connect to SMTP server
        with smtplib.SMTP(
            settings.smtp_host,
            settings.smtp_port,
            timeout=15,
        ) as server:

            server.ehlo()

            # Establish encrypted connection
            server.starttls()

            server.ehlo()

            # Authenticate
            server.login(
                settings.smtp_username,
                settings.smtp_password,
            )

            # Send email
            server.send_message(message)

    except (smtplib.SMTPException, OSError) as exc:
        raise RuntimeError(
            "Unable to send verification email"
        ) from exc
