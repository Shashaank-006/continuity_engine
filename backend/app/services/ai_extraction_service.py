
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.document import Document
from app.models.clinical_fact import ClinicalFact

from app.pipeline.llm_extractor import (
    extract_clinical_facts
)

from app.pipeline.output_validator import (
    validate_clinical_facts
)


def extract_and_save_clinical_facts(
    db: Session,
    document_id: int
) -> dict:
    """
    Extract clinical facts from an existing document,
    validate their supporting evidence, and save them
    to PostgreSQL.
    """

    # 1. Retrieve document
    document = db.get(
        Document,
        document_id
    )

    if document is None:
        raise ValueError(
            f"Document {document_id} not found"
        )

    # 2. Ensure document has already been processed
    if document.status != "extracted":
        raise ValueError(
            "Document must complete text extraction first"
        )

    if not document.extracted_text:
        raise ValueError(
            "Document does not contain extracted text"
        )

    # 3. Prevent accidental duplicate extraction
    existing_facts = db.scalars(
        select(ClinicalFact).where(
            ClinicalFact.document_id == document_id
        )
    ).all()

    if existing_facts:
        raise ValueError(
            "Clinical facts already exist for this document. "
            "Existing facts have not been modified."
        )

    # 4. Ask Gemini to extract structured facts
    extraction = extract_clinical_facts(
        document.extracted_text
    )

    # 5. Validate facts against original transcription
    validated, rejected = validate_clinical_facts(
        extraction,
        document.extracted_text
    )

    # 6. Convert accepted facts into database records
    database_facts = []

    for fact in validated.facts:

        database_fact = ClinicalFact(
            patient_id=document.patient_id,
            document_id=document.id,
            fact_type=fact.fact_type,
            name=fact.name,
            value=fact.value,
            event_date=fact.event_date,
            source_page=fact.source_page,
            evidence=fact.evidence,
            verification_status="pending"
        )

        database_facts.append(
            database_fact
        )

    # 7. Save accepted facts
    try:

        db.add_all(database_facts)

        db.commit()

        for fact in database_facts:
            db.refresh(fact)

    except Exception:
        db.rollback()
        raise

    # 8. Return extraction summary
    return {
        "document_id": document.id,
        "patient_id": document.patient_id,
        "total_generated": len(extraction.facts),
        "total_accepted": len(validated.facts),
        "total_rejected": len(rejected),
        "facts": [
            {
                "id": fact.id,
                "fact_type": fact.fact_type,
                "name": fact.name,
                "value": fact.value,
                "event_date": (
                    fact.event_date.isoformat()
                    if fact.event_date
                    else None
                ),
                "source_page": fact.source_page,
                "evidence": fact.evidence,
                "verification_status": fact.verification_status
            }
            for fact in database_facts
        ],
        "rejected_facts": rejected
    }
