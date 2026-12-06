
from app.services.email_service import send_otp_email

try:
    send_otp_email(
        recipient_email="shascandy05@gmail.com",
        otp="123456",
    )

    print("Email sent successfully!")

except Exception as e:
    print("Email sending failed:", e)
