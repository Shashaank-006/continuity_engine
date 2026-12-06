# from sqlalchemy import String
# from sqlalchemy.orm import Mapped, mapped_column

# from app.db.base import Base


# class Patient(Base):
#     __tablename__ = "patients"

#     id: Mapped[int] = mapped_column(
#         primary_key=True,
#         index=True,
#     )

#     patient_reference: Mapped[str] = mapped_column(
#         String(100),
#         unique=True,
#         index=True,
#     )

#     display_name: Mapped[str] = mapped_column(
#         String(200),
#     )



from sqlalchemy import String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.languages import DEFAULT_LANGUAGE
from app.db.base import Base
import secrets


class Patient(Base):
    __tablename__ = "patients"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    patient_reference: Mapped[str] = mapped_column(
        String(100),
        unique=True,
        index=True,
        nullable=False,
    )

    display_name: Mapped[str] = mapped_column(
        String(200),
        nullable=False,
    )

    preferred_language: Mapped[str] = mapped_column(
        String(50),
        default=DEFAULT_LANGUAGE,
        server_default=DEFAULT_LANGUAGE,
        nullable=False,
    )

    hospitals = relationship(
        "Hospital",
        secondary="hospital_patients",
        back_populates="patients",
    )

    