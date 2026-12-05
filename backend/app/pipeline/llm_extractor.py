
from google import genai
from google.genai import types

from app.core.config import settings

from app.pipeline.prompt_templates import (
    build_clinical_fact_prompt
)

from app.schemas.clinical_fact import (
    ClinicalExtractionResponse
)


def extract_clinical_facts(
    document_text: str
) -> ClinicalExtractionResponse:
    """
    Extract structured clinical facts from document text
    using Gemini and validate the response with Pydantic.
    """

    # 1. Validate input
    if not document_text or not document_text.strip():
        raise ValueError(
            "Document text cannot be empty"
        )

    # 2. Validate API configuration
    if not settings.gemini_api_key:
        raise ValueError(
            "Gemini API key is not configured"
        )

    if not settings.gemini_model:
        raise ValueError(
            "Gemini model is not configured"
        )

    # 3. Build extraction prompt
    prompt = build_clinical_fact_prompt(
        document_text
    )

    # 4. Initialize Gemini client
    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=60000
        )
    )

    # 5. Request structured JSON output
    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0,
            response_mime_type="application/json",
            response_schema=ClinicalExtractionResponse
        )
    )

    # 6. Check Gemini response
    if not response.text:
        raise ValueError(
            "Gemini returned an empty response"
        )

    # 7. Validate JSON using Pydantic
    validated_response = (
        ClinicalExtractionResponse.model_validate_json(
            response.text
        )
    )

    return validated_response
