# from datetime import datetime, timezone

# from sqlalchemy import (
#     DateTime,
#     ForeignKey,
#     Integer,
#     String,
#     Text
# )

# from sqlalchemy.orm import Mapped, mapped_column

# from app.db.base import Base


# class Document(Base):

#     __tablename__ = "documents"

#     id: Mapped[int] = mapped_column(
#         primary_key=True,
#         index=True
#     )

#     patient_id: Mapped[int] = mapped_column(
#         ForeignKey("patients.id"),
#         index=True
#     )

#     filename: Mapped[str] = mapped_column(
#         String(255)
#     )

#     storage_path: Mapped[str] = mapped_column(
#         String(500),
#         unique=True
#     )

#     content_type: Mapped[str] = mapped_column(
#         String(100)
#     )

#     file_size: Mapped[int] = mapped_column(
#         Integer
#     )

#     status: Mapped[str] = mapped_column(
#         String(50),
#         default="uploaded"
#     )

#     # Extracted document information

#     extracted_text: Mapped[str | None] = mapped_column(
#         Text,
#         nullable=True
#     )

#     page_count: Mapped[int | None] = mapped_column(
#         Integer,
#         nullable=True
#     )

#     extraction_method: Mapped[str | None] = mapped_column(
#         String(50),
#         nullable=True
#     )

#     processing_error: Mapped[str | None] = mapped_column(
#         Text,
#         nullable=True
#     )

#     processed_at: Mapped[datetime | None] = mapped_column(
#         DateTime(timezone=True),
#         nullable=True
#     )

#     created_at: Mapped[datetime] = mapped_column(
#         DateTime(timezone=True),
#         default=lambda: datetime.now(timezone.utc)
#     )


from datetime import datetime, timezone

from sqlalchemy import (
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class Document(Base):
    __tablename__ = "documents"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True,
    )

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        index=True,
        nullable=False,
    )

    hospital_id: Mapped[int] = mapped_column(
        ForeignKey("hospitals.id"),
        index=True,
        nullable=False,
    )

    filename: Mapped[str] = mapped_column(
        String(255),
        nullable=False,
    )

    storage_path: Mapped[str] = mapped_column(
        String(500),
        unique=True,
        nullable=False,
    )

    content_type: Mapped[str] = mapped_column(
        String(100),
        nullable=False,
    )

    file_size: Mapped[int] = mapped_column(
        Integer,
        nullable=False,
    )

    status: Mapped[str] = mapped_column(
        String(50),
        default="uploaded",
        nullable=False,
    )

    extracted_text: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    page_count: Mapped[int | None] = mapped_column(
        Integer,
        nullable=True,
    )

    extraction_method: Mapped[str | None] = mapped_column(
        String(50),
        nullable=True,
    )

    processing_error: Mapped[str | None] = mapped_column(
        Text,
        nullable=True,
    )

    processed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False,
    )
