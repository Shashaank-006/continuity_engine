# import json

# from google import genai
# from sqlalchemy.orm import Session

# from app.core.config import settings

# from app.schemas.ai_comparison import (
#     AIComparisonResult,
#     AIComparisonResponse
# )

# from app.services.cross_document_service import (
#     get_cross_document_review
# )


# def compare_candidate_with_ai(first, second, client):

#     prompt = f"""
# You are comparing two extracted facts from medical documents.

# Your task is limited to determining whether the two records
# appear to describe the same kind of observation.

# Do not diagnose, recommend treatment, or determine medical
# significance.

# FIRST RECORD:

# Category: {first.fact_type}
# Name: {first.name}
# Value: {first.value}
# Date: {first.event_date}
# Evidence: {first.evidence}

# SECOND RECORD:

# Category: {second.fact_type}
# Name: {second.name}
# Value: {second.value}
# Date: {second.event_date}
# Evidence: {second.evidence}

# Return JSON only, using this structure:

# {{
#   "relationship": "same_observation",
#   "explanation": "Brief explanation based only on the records",
#   "requires_human_review": true
# }}

# Allowed relationship values:
# - same_observation
# - possibly_related
# - not_related

# Rules:
# 1. Compare the category, name, units, values and evidence.
# 2. Do not assume two different values are errors.
# 3. Different dates may represent changes over time.
# 4. If units or context are unclear, use possibly_related.
# 5. If the records clearly describe different observations,
#    use not_related.
# 6. Do not invent missing information.
# 7. Set requires_human_review to true for every result.
# """

#     response = client.models.generate_content(
#         model=settings.gemini_model,
#         contents=prompt
#     )

#     if not response.text:
#         raise ValueError("Gemini returned an empty response")

#     raw_result = json.loads(response.text)

#     return AIComparisonResult.model_validate(raw_result)


# def get_ai_comparison(
#     db: Session,
#     patient_id: int
# ) -> AIComparisonResponse:

#     if not settings.gemini_api_key:
#         raise RuntimeError("Gemini API key is not configured")

#     candidates = get_cross_document_review(
#         db=db,
#         patient_id=patient_id
#     )

#     client = genai.Client(
#         api_key=settings.gemini_api_key
#     )

#     results = []

#     for candidate in candidates.matches:

#         try:
#             ai_result = compare_candidate_with_ai(
#                 candidate.first_fact,
#                 candidate.second_fact,
#                 client
#             )

#             if ai_result.relationship == "not_related":
#                 continue

#             results.append({
#                 "first_fact": candidate.first_fact.model_dump(mode="json"),
#                 "second_fact": candidate.second_fact.model_dump(mode="json"),
#                 "similarity_score": candidate.similarity_score,
#                 "relationship": ai_result.relationship,
#                 "explanation": ai_result.explanation,
#                 "requires_human_review": True
#             })

#         except Exception as e:
#             results.append({
#                 "first_fact": candidate.first_fact.model_dump(mode="json"),
#                 "second_fact": candidate.second_fact.model_dump(mode="json"),
#                 "similarity_score": candidate.similarity_score,
#                 "relationship": "possibly_related",
#                 "explanation": (
#                     "AI comparison could not be completed. "
#                     "Manual review is required."
#                 ),
#                 "requires_human_review": True
#             })

#     return AIComparisonResponse(
#         patient_id=patient_id,
#         total_candidates=candidates.total_matches,
#         results=results
#     )


import json

from google import genai
from sqlalchemy.orm import Session

from app.core.config import settings

from app.schemas.ai_comparison import (
    AIComparisonResult,
    AIComparisonResponse
)

from app.services.cross_document_service import (
    get_cross_document_review
)


def compare_candidate_with_ai(first, second, client):

    prompt = f"""
You are comparing two extracted facts from medical documents.

Your task is limited to determining whether the two records
appear to describe the same kind of observation.

Do not diagnose, recommend treatment, or determine medical
significance.

FIRST RECORD:

Category: {first.fact_type}
Name: {first.name}
Value: {first.value}
Date: {first.event_date}
Evidence: {first.evidence}

SECOND RECORD:

Category: {second.fact_type}
Name: {second.name}
Value: {second.value}
Date: {second.event_date}
Evidence: {second.evidence}

Return JSON only, using this structure:

{{
  "relationship": "same_observation",
  "explanation": "Brief explanation based only on the records",
  "requires_human_review": true
}}

Allowed relationship values:
- same_observation
- possibly_related
- not_related

Rules:
1. Compare the category, name, units, values and evidence.
2. Do not assume two different values are errors.
3. Different dates may represent changes over time.
4. If units or context are unclear, use possibly_related.
5. If the records clearly describe different observations,
   use not_related.
6. Do not invent missing information.
7. Set requires_human_review to true for every result.
"""

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt
    )

    if not response.text:
        raise ValueError("Gemini returned an empty response")

    raw_result = json.loads(response.text)

    return AIComparisonResult.model_validate(raw_result)


def get_ai_comparison(
    db: Session,
    patient_id: int,
    hospital_id: int
) -> AIComparisonResponse:

    if not settings.gemini_api_key:
        raise RuntimeError("Gemini API key is not configured")

    # Retrieve candidate comparisons from this hospital only
    candidates = get_cross_document_review(
        db=db,
        patient_id=patient_id,
        hospital_id=hospital_id
    )

    client = genai.Client(
        api_key=settings.gemini_api_key
    )

    results = []

    for candidate in candidates.matches:

        try:
            ai_result = compare_candidate_with_ai(
                candidate.first_fact,
                candidate.second_fact,
                client
            )

            if ai_result.relationship == "not_related":
                continue

            results.append({
                "first_fact": candidate.first_fact.model_dump(mode="json"),
                "second_fact": candidate.second_fact.model_dump(mode="json"),
                "similarity_score": candidate.similarity_score,
                "relationship": ai_result.relationship,
                "explanation": ai_result.explanation,
                "requires_human_review": True
            })

        except Exception:
            results.append({
                "first_fact": candidate.first_fact.model_dump(mode="json"),
                "second_fact": candidate.second_fact.model_dump(mode="json"),
                "similarity_score": candidate.similarity_score,
                "relationship": "possibly_related",
                "explanation": (
                    "AI comparison could not be completed. "
                    "Manual review is required."
                ),
                "requires_human_review": True
            })

    return AIComparisonResponse(
        patient_id=patient_id,
        total_candidates=candidates.total_matches,
        results=results
    )
