# from sqlalchemy.orm import Session
# from sentence_transformers import SentenceTransformer, util

# from app.models.patient import Patient
# from app.models.clinical_fact import ClinicalFact

# from app.schemas.cross_document import (
#     ComparedFact,
#     CrossDocumentMatch,
#     CrossDocumentReviewResponse
# )


# MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
# SIMILARITY_THRESHOLD = 0.78

# _model = None


# def get_embedding_model():
#     global _model

#     if _model is None:
#         _model = SentenceTransformer(MODEL_NAME)

#     return _model


# def convert_fact(fact: ClinicalFact) -> ComparedFact:
#     return ComparedFact(
#         fact_id=fact.id,
#         document_id=fact.document_id,
#         fact_type=fact.fact_type,
#         name=fact.name,
#         value=fact.value,
#         event_date=fact.event_date,
#         source_page=fact.source_page,
#         evidence=fact.evidence,
#         verification_status=fact.verification_status
#     )


# def classify_difference(first, second):

#     if (
#         first.event_date is not None
#         and second.event_date is not None
#         and first.event_date == second.event_date
#     ):
#         return (
#             "possible_inconsistency",
#             "Semantically similar facts have different values "
#             "on the same date. Check the original documents."
#         )

#     if (
#         first.event_date is not None
#         and second.event_date is not None
#     ):
#         return (
#             "change_over_time",
#             "Semantically similar facts have different values "
#             "on different dates. This may represent a change "
#             "over time and needs contextual review."
#         )

#     return (
#         "needs_review",
#         "Semantically similar facts have different values, "
#         "but their dates are incomplete or unavailable."
#     )


# def get_cross_document_review(
#     db: Session,
#     patient_id: int
# ) -> CrossDocumentReviewResponse:

#     patient = db.query(Patient).filter(
#         Patient.id == patient_id
#     ).first()

#     if not patient:
#         raise ValueError("Patient not found")

#     facts = db.query(ClinicalFact).filter(
#         ClinicalFact.patient_id == patient_id
#     ).order_by(
#         ClinicalFact.event_date.asc().nullslast(),
#         ClinicalFact.id.asc()
#     ).all()

#     facts = [
#         fact for fact in facts
#         if fact.name and fact.name.strip()
#     ]

#     matches = []

#     if len(facts) < 2:
#         return CrossDocumentReviewResponse(
#             patient_id=patient_id,
#             total_matches=0,
#             matches=[]
#         )

#     model = get_embedding_model()

#     names = [fact.name for fact in facts]

#     embeddings = model.encode(
#         names,
#         convert_to_tensor=True,
#         normalize_embeddings=True
#     )

#     for i in range(len(facts)):

#         first = facts[i]

#         for j in range(i + 1, len(facts)):

#             second = facts[j]

#             if first.document_id == second.document_id:
#                 continue

#             if first.fact_type != second.fact_type:
#                 continue

#             if first.value is None or second.value is None:
#                 continue

#             if (
#                 first.value.strip().casefold()
#                 == second.value.strip().casefold()
#             ):
#                 continue

#             similarity = util.cos_sim(
#                 embeddings[i],
#                 embeddings[j]
#             ).item()

#             if similarity < SIMILARITY_THRESHOLD:
#                 continue

#             match_type, explanation = classify_difference(
#                 first,
#                 second
#             )

#             matches.append(
#                 CrossDocumentMatch(
#                     match_type=match_type,
#                     similarity_score=round(similarity, 4),
#                     explanation=explanation,
#                     first_fact=convert_fact(first),
#                     second_fact=convert_fact(second)
#                 )
#             )

#     return CrossDocumentReviewResponse(
#         patient_id=patient_id,
#         total_matches=len(matches),
#         matches=matches
#     )


from sqlalchemy.orm import Session
from sentence_transformers import SentenceTransformer, util

from app.models.patient import Patient
from app.models.document import Document
from app.models.clinical_fact import ClinicalFact

from app.schemas.cross_document import (
    ComparedFact,
    CrossDocumentMatch,
    CrossDocumentReviewResponse
)


MODEL_NAME = "sentence-transformers/all-MiniLM-L6-v2"
SIMILARITY_THRESHOLD = 0.78

_model = None


def get_embedding_model():
    global _model

    if _model is None:
        _model = SentenceTransformer(MODEL_NAME)

    return _model


def convert_fact(fact: ClinicalFact) -> ComparedFact:
    return ComparedFact(
        fact_id=fact.id,
        document_id=fact.document_id,
        fact_type=fact.fact_type,
        name=fact.name,
        value=fact.value,
        event_date=fact.event_date,
        source_page=fact.source_page,
        evidence=fact.evidence,
        verification_status=fact.verification_status
    )


def classify_difference(first, second):

    if (
        first.event_date is not None
        and second.event_date is not None
        and first.event_date == second.event_date
    ):
        return (
            "possible_inconsistency",
            "Semantically similar facts have different values "
            "on the same date. Check the original documents."
        )

    if (
        first.event_date is not None
        and second.event_date is not None
    ):
        return (
            "change_over_time",
            "Semantically similar facts have different values "
            "on different dates. This may represent a change "
            "over time and needs contextual review."
        )

    return (
        "needs_review",
        "Semantically similar facts have different values, "
        "but their dates are incomplete or unavailable."
    )


def get_cross_document_review(
    db: Session,
    patient_id: int,
    hospital_id: int
) -> CrossDocumentReviewResponse:

    patient = db.query(Patient).filter(
        Patient.id == patient_id
    ).first()

    if not patient:
        raise ValueError("Patient not found")

    # Retrieve facts only from documents belonging
    # to the requesting hospital
    facts = (
        db.query(ClinicalFact)
        .join(
            Document,
            ClinicalFact.document_id == Document.id
        )
        .filter(
            ClinicalFact.patient_id == patient_id,
            Document.hospital_id == hospital_id
        )
        .order_by(
            ClinicalFact.event_date.asc().nullslast(),
            ClinicalFact.id.asc()
        )
        .all()
    )

    facts = [
        fact for fact in facts
        if fact.name and fact.name.strip()
    ]

    matches = []

    if len(facts) < 2:
        return CrossDocumentReviewResponse(
            patient_id=patient_id,
            total_matches=0,
            matches=[]
        )

    model = get_embedding_model()

    names = [fact.name for fact in facts]

    embeddings = model.encode(
        names,
        convert_to_tensor=True,
        normalize_embeddings=True
    )

    for i in range(len(facts)):

        first = facts[i]

        for j in range(i + 1, len(facts)):

            second = facts[j]

            if first.document_id == second.document_id:
                continue

            if first.fact_type != second.fact_type:
                continue

            if first.value is None or second.value is None:
                continue

            if (
                first.value.strip().casefold()
                == second.value.strip().casefold()
            ):
                continue

            similarity = util.cos_sim(
                embeddings[i],
                embeddings[j]
            ).item()

            if similarity < SIMILARITY_THRESHOLD:
                continue

            match_type, explanation = classify_difference(
                first,
                second
            )

            matches.append(
                CrossDocumentMatch(
                    match_type=match_type,
                    similarity_score=round(similarity, 4),
                    explanation=explanation,
                    first_fact=convert_fact(first),
                    second_fact=convert_fact(second)
                )
            )

    return CrossDocumentReviewResponse(
        patient_id=patient_id,
        total_matches=len(matches),
        matches=matches
    )
