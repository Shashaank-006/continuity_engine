
from datetime import date, datetime, timezone

from sqlalchemy import (
    Date,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text
)

from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base


class ClinicalFact(Base):

    __tablename__ = "clinical_facts"

    id: Mapped[int] = mapped_column(
        primary_key=True,
        index=True
    )

    patient_id: Mapped[int] = mapped_column(
        ForeignKey("patients.id"),
        index=True
    )

    document_id: Mapped[int] = mapped_column(
        ForeignKey("documents.id"),
        index=True
    )

    # Classification of the extracted information
    fact_type: Mapped[str] = mapped_column(
        String(50),
        index=True
    )

    # Name of the clinical entity
    name: Mapped[str] = mapped_column(
        String(255)
    )

    # Extracted value, strength, dosage, observation, etc.
    value: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    # Date associated with the clinical fact
    event_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    # Original document page
    source_page: Mapped[int] = mapped_column(
        Integer
    )

    # Exact text supporting this fact
    evidence: Mapped[str] = mapped_column(
        Text
    )

    # Human verification status
    verification_status: Mapped[str] = mapped_column(
        String(30),
        default="pending",
        index=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc)
    )
    
    # Original values extracted by the AI
    original_name: Mapped[str | None] = mapped_column(
        String(255),
        nullable=True
    )

    original_value: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    original_event_date: Mapped[date | None] = mapped_column(
        Date,
        nullable=True
    )

    # Explanation for the correction
    correction_note: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    # Human review metadata
    reviewed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True),
        nullable=True
    )

    review_note: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    # Normalized clinical terminology
    # normalized_name: Mapped[str | None] = mapped_column(
    #     String(255),
    #     nullable=True,
    #     index=True
    # )

    # normalization_status: Mapped[str] = mapped_column(
    #     String(30),
    #     default="not_processed"
    # )
