# from sqlalchemy.orm import Session
# from google import genai

# from app.core.config import settings
# from app.models.patient import Patient
# from app.models.clinical_fact import ClinicalFact

# from app.schemas.patient_briefing import (
#     BriefingSource,
#     PatientBriefingResponse
# )


# def generate_patient_briefing(
#     db: Session,
#     patient_id: int
# ) -> PatientBriefingResponse:

#     patient = db.query(Patient).filter(
#         Patient.id == patient_id
#     ).first()

#     if not patient:
#         raise ValueError("Patient not found")

#     facts = db.query(ClinicalFact).filter(
#         ClinicalFact.patient_id == patient_id,
#         ClinicalFact.verification_status == "verified"
#     ).order_by(
#         ClinicalFact.event_date.asc().nullslast(),
#         ClinicalFact.id.asc()
#     ).all()

#     if not facts:
#         raise ValueError(
#             "No verified clinical facts available for this patient"
#         )

#     if not settings.gemini_api_key:
#         raise RuntimeError("Gemini API key is not configured")

#     sources = [
#         BriefingSource(
#             fact_id=fact.id,
#             document_id=fact.document_id,
#             source_page=fact.source_page,
#             fact_type=fact.fact_type,
#             name=fact.name,
#             value=fact.value,
#             event_date=fact.event_date,
#             evidence=fact.evidence
#         )
#         for fact in facts
#     ]

#     facts_text = ""

#     for fact in facts:
#         facts_text += f"""
# Fact ID: F{fact.id}
# Category: {fact.fact_type}
# Name: {fact.name}
# Value: {fact.value}
# Event Date: {fact.event_date}
# Document ID: {fact.document_id}
# Page: {fact.source_page}
# Original Evidence: {fact.evidence}

# """

#     prompt = f"""
# You are generating a patient-history briefing from verified
# clinical records.

# Patient reference: {patient.patient_reference}

# The following information consists only of facts that have
# already been verified by a human reviewer.

# VERIFIED FACTS:

# {facts_text}

# YOUR TASK:

# Generate a clear, concise patient-history briefing.

# Rules:

# 1. Use only the information supplied above.
# 2. Do not invent diagnoses, medications, dates or observations.
# 3. Do not make medical recommendations or treatment decisions.
# 4. Do not infer that a prescribed medication was actually taken.
# 5. If information is missing, explicitly say it is not available.
# 6. Organize the summary chronologically where dates are available.
# 7. Mention important observations without exaggerating their meaning.
# 8. Cite the supporting fact IDs in this exact format: [F1], [F2].
# 9. Every factual statement must have at least one supporting citation.
# 10. Do not include the patient's name or reference in the summary.

# Return only the patient-history briefing.
# """

#     client = genai.Client(
#         api_key=settings.gemini_api_key
#     )

#     response = client.models.generate_content(
#         model=settings.gemini_model,
#         contents=prompt
#     )

#     summary = response.text

#     if not summary:
#         raise RuntimeError(
#             "Gemini returned an empty patient briefing"
#         )

#     return PatientBriefingResponse(
#         patient_id=patient_id,
#         total_facts_used=len(facts),
#         summary=summary,
#         sources=sources
#     )


from sqlalchemy.orm import Session
from google import genai

from app.core.config import settings
from app.models.patient import Patient
from app.models.clinical_fact import ClinicalFact
from app.models.document import Document

from app.schemas.patient_briefing import (
    BriefingSource,
    PatientBriefingResponse
)


def generate_patient_briefing(
    db: Session,
    patient_id: int,
    hospital_id: int | None = None
) -> PatientBriefingResponse:

    patient = db.query(Patient).filter(
        Patient.id == patient_id
    ).first()

    if not patient:
        raise ValueError("Patient not found")

    # Start with verified facts belonging to this patient
    query = db.query(ClinicalFact).filter(
        ClinicalFact.patient_id == patient_id,
        ClinicalFact.verification_status == "verified"
    )

    # If hospital_id is supplied, restrict facts to that hospital
    if hospital_id is not None:
        query = query.join(
            Document,
            ClinicalFact.document_id == Document.id
        ).filter(
            Document.hospital_id == hospital_id
        )

    facts = query.order_by(
        ClinicalFact.event_date.asc().nullslast(),
        ClinicalFact.id.asc()
    ).all()

    if not facts:
        raise ValueError(
            "No verified clinical facts available for this patient"
        )

    if not settings.gemini_api_key:
        raise RuntimeError("Gemini API key is not configured")

    sources = [
        BriefingSource(
            fact_id=fact.id,
            document_id=fact.document_id,
            source_page=fact.source_page,
            fact_type=fact.fact_type,
            name=fact.name,
            value=fact.value,
            event_date=fact.event_date,
            evidence=fact.evidence
        )
        for fact in facts
    ]

    facts_text = ""

    for fact in facts:
        facts_text += f"""
Fact ID: F{fact.id}
Category: {fact.fact_type}
Name: {fact.name}
Value: {fact.value}
Event Date: {fact.event_date}
Document ID: {fact.document_id}
Page: {fact.source_page}
Original Evidence: {fact.evidence}

"""

    prompt = f"""
You are generating a patient-history briefing from verified
clinical records.

Patient reference: {patient.patient_reference}

The following information consists only of facts that have
already been verified by a human reviewer.

VERIFIED FACTS:

{facts_text}

YOUR TASK:

Generate a clear, concise patient-history briefing.

Rules:

1. Use only the information supplied above.
2. Do not invent diagnoses, medications, dates or observations.
3. Do not make medical recommendations or treatment decisions.
4. Do not infer that a prescribed medication was actually taken.
5. If information is missing, explicitly say it is not available.
6. Organize the summary chronologically where dates are available.
7. Mention important observations without exaggerating their meaning.
8. Cite the supporting fact IDs in this exact format: [F1], [F2].
9. Every factual statement must have at least one supporting citation.
10. Do not include the patient's name or reference in the summary.

Return only the patient-history briefing.
"""

    client = genai.Client(
        api_key=settings.gemini_api_key
    )

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt
    )

    summary = response.text

    if not summary:
        raise RuntimeError(
            "Gemini returned an empty patient briefing"
        )

    return PatientBriefingResponse(
        patient_id=patient_id,
        total_facts_used=len(facts),
        summary=summary,
        sources=sources
    )
