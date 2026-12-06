"""Dedicated Gemini service for safe, multilingual patient-friendly prescription explanations."""

import re

from google import genai
from google.genai import types
from pydantic import ValidationError

from app.core.config import settings
from app.core.languages import (
    DEFAULT_LANGUAGE,
    PRESCRIPTION_SAFETY_NOTICE,
    normalize_supported_language,
)
from app.models.document import Document
from app.models.patient import Patient
from app.schemas.prescription_explanation import (
    GeminiPrescriptionExplanationOutput,
    MedicationExplanationItem,
    PrescriptionExplanationResponse,
    PrescriptionExplanationSections,
)

_PAGE_MARKER_RE = re.compile(r"\[PAGE\s+\d+\]", re.IGNORECASE)
_UNCLEAR_MARKER_RE = re.compile(r"\[UNCLEAR\]", re.IGNORECASE)
_MIN_READABLE_CHARS = 15


def assess_ocr_text(extracted_text: str) -> tuple[bool, bool, str | None]:
    """
    Evaluate extracted prescription text quality.

    Returns:
        (is_usable, has_unclear_markers, ocr_quality_note)
    """
    without_pages = _PAGE_MARKER_RE.sub("", extracted_text).strip()
    has_unclear = bool(_UNCLEAR_MARKER_RE.search(without_pages))
    readable_only = _UNCLEAR_MARKER_RE.sub("", without_pages)
    alnum_chars = re.sub(r"[^A-Za-z0-9\u0900-\u0D7F]", "", readable_only)

    if len(alnum_chars) < _MIN_READABLE_CHARS:
        return (
            False,
            True,
            (
                "The extracted prescription text is too short, incomplete, or "
                "unreadable to explain safely. Hospital staff review is required."
            ),
        )

    if has_unclear:
        return (
            True,
            True,
            (
                "Some parts of the prescription could not be read clearly during "
                "text extraction ([UNCLEAR]). Unclear details have been flagged "
                "for confirmation with your doctor or hospital staff."
            ),
        )

    return True, False, None


def build_prescription_explanation_prompt(
    extracted_text: str,
    target_language: str,
) -> str:
    """Build a medical-safety-constrained prompt for explaining a prescription."""
    return f"""
You are a patient-education medical communication assistant.

Your task is to explain the supplied medical prescription text in {target_language}
using simple, clear, everyday language that a non-medical person can easily understand.

TARGET LANGUAGE: {target_language}
Write all patient-facing text (summary, purpose, dosage/frequency/duration/instructions
explanations, general_instructions, unclear_items, and ocr_quality_note) in {target_language}.
Keep exact medicine brand/generic names and numerical values/units (e.g., 500 mg, 10 ml,
5 days, 1-0-1) accurate and clearly recognizable.

MANDATORY MEDICAL SAFETY RULES:
1. Explain the prescription simply rather than merely doing a literal word-for-word translation.
2. Only use information explicitly present in the supplied prescription text.
3. NEVER invent missing medicine names, strengths, dosages, frequencies, durations, or instructions.
4. NEVER guess unclear handwriting, abbreviations you are unsure of, or [UNCLEAR] tokens.
5. Preserve medicine names and numerical dosage information accurately.
6. Only include what a medicine is prescribed for ("purpose") when it is supported by the
   prescription text itself (for example, an explicit indication, symptom, or diagnosis written
   in the prescription). If not supported by the source text, set "purpose" to null.
7. NEVER generate a diagnosis that is not explicitly supported by the prescription.
8. NEVER recommend alternative medicines.
9. NEVER suggest changing a dosage, skipping doses, or stopping medication.
10. If a medicine name, dosage, frequency, duration, or instruction is unclear, incomplete,
    or marked [UNCLEAR], set "is_unclear": true on that medicine, describe what is unclear in
    "unclear_details", add a note to "unclear_items", and set "requires_review": true.
11. If the OCR text appears incomplete, garbled, or unreliable, explain that limitation in
    "ocr_quality_note" and set "requires_review": true.
12. For fields not mentioned for a medicine (such as duration or administration_instructions),
    return null instead of guessing.

PRESCRIPTION TEXT:
{extracted_text}
""".strip()


def _format_plain_explanation(
    sections: PrescriptionExplanationSections,
    ocr_quality_note: str | None,
) -> str:
    """Build a readable plain-text explanation from structured sections."""
    blocks: list[str] = []

    if sections.summary.strip():
        blocks.append(sections.summary.strip())

    if sections.medicines:
        med_lines: list[str] = ["Medicines:"]
        for med in sections.medicines:
            details: list[str] = []
            if med.purpose:
                details.append(f"Purpose: {med.purpose}")
            if med.dosage:
                details.append(f"Dosage: {med.dosage}")
            if med.frequency:
                details.append(f"Frequency: {med.frequency}")
            if med.duration:
                details.append(f"Duration: {med.duration}")
            if med.administration_instructions:
                details.append(f"Instructions: {med.administration_instructions}")
            if med.is_unclear:
                unclear_note = med.unclear_details or "Unclear details require review"
                details.append(f"Unclear: {unclear_note}")

            detail_str = " | ".join(details) if details else "No additional details available"
            med_lines.append(f"- {med.name}: {detail_str}")
        blocks.append("\n".join(med_lines))

    if sections.general_instructions:
        inst_lines = ["Instructions:"] + [
            f"- {item}" for item in sections.general_instructions if item.strip()
        ]
        if len(inst_lines) > 1:
            blocks.append("\n".join(inst_lines))

    if sections.unclear_items:
        unclear_lines = ["Unclear Information Requiring Review:"] + [
            f"- {item}" for item in sections.unclear_items if item.strip()
        ]
        if len(unclear_lines) > 1:
            blocks.append("\n".join(unclear_lines))

    if ocr_quality_note:
        blocks.append(f"OCR Notice: {ocr_quality_note}")

    return "\n\n".join(blocks).strip()


def _sanitize_medicines(
    medicines: list[MedicationExplanationItem],
) -> list[MedicationExplanationItem]:
    sanitized: list[MedicationExplanationItem] = []
    for med in medicines:
        name = (med.name or "").strip() or "Unclear medicine name"
        sanitized.append(
            MedicationExplanationItem(
                name=name,
                purpose=med.purpose.strip() if med.purpose and med.purpose.strip() else None,
                dosage=med.dosage.strip() if med.dosage and med.dosage.strip() else None,
                frequency=med.frequency.strip() if med.frequency and med.frequency.strip() else None,
                duration=med.duration.strip() if med.duration and med.duration.strip() else None,
                administration_instructions=(
                    med.administration_instructions.strip()
                    if med.administration_instructions and med.administration_instructions.strip()
                    else None
                ),
                is_unclear=bool(med.is_unclear),
                unclear_details=(
                    med.unclear_details.strip()
                    if med.unclear_details and med.unclear_details.strip()
                    else None
                ),
            )
        )
    return sanitized


def generate_prescription_explanation(
    document: Document,
    patient: Patient,
    requested_language: str | None = None,
) -> PrescriptionExplanationResponse:
    """
    Generate a multilingual, patient-friendly explanation for an extracted prescription.

    Reuses the central Gemini client configuration without modifying stored document text
    or clinical facts.
    """
    if document.status != "extracted" or not document.extracted_text or not document.extracted_text.strip():
        raise ValueError("Document has not been successfully extracted")

    target_language = normalize_supported_language(
        requested_language or patient.preferred_language or DEFAULT_LANGUAGE
    )

    is_usable, has_unclear_markers, precheck_note = assess_ocr_text(
        document.extracted_text
    )

    if not is_usable:
        sections = PrescriptionExplanationSections(
            summary=(
                "We could not safely explain this prescription because the "
                "extracted text is incomplete or unreadable."
            ),
            medicines=[],
            general_instructions=[],
            unclear_items=[
                "The scanned prescription text is missing or unreadable. "
                "Please refer to your original prescription and ask your "
                "hospital staff or doctor to clarify it."
            ],
        )
        return PrescriptionExplanationResponse(
            document_id=document.id,
            patient_id=patient.id,
            language=target_language,
            status="needs_review",
            explanation=_format_plain_explanation(sections, precheck_note),
            sections=sections,
            ocr_quality_note=precheck_note,
            safety_notice=PRESCRIPTION_SAFETY_NOTICE,
            requires_review=True,
        )

    if not settings.gemini_api_key:
        raise RuntimeError("Gemini API key is not configured")

    if not settings.gemini_model:
        raise RuntimeError("Gemini model is not configured")

    prompt = build_prescription_explanation_prompt(
        extracted_text=document.extracted_text,
        target_language=target_language,
    )

    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(timeout=60000),
    )

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents=prompt,
        config=types.GenerateContentConfig(
            temperature=0,
            response_mime_type="application/json",
            response_schema=GeminiPrescriptionExplanationOutput,
        ),
    )

    if not response.text:
        raise RuntimeError("Gemini returned an empty prescription explanation")

    try:
        parsed = GeminiPrescriptionExplanationOutput.model_validate_json(
            response.text
        )
    except ValidationError as exc:
        raise RuntimeError(
            "Gemini returned an invalid prescription explanation response"
        ) from exc

    medicines = _sanitize_medicines(parsed.medicines)
    general_instructions = [
        item.strip() for item in parsed.general_instructions if item and item.strip()
    ]
    unclear_items = [
        item.strip() for item in parsed.unclear_items if item and item.strip()
    ]

    ocr_quality_note = (
        parsed.ocr_quality_note.strip()
        if parsed.ocr_quality_note and parsed.ocr_quality_note.strip()
        else precheck_note
    )

    requires_review = bool(
        parsed.requires_review
        or has_unclear_markers
        or any(med.is_unclear for med in medicines)
        or len(unclear_items) > 0
        or ocr_quality_note is not None
    )

    sections = PrescriptionExplanationSections(
        summary=(parsed.summary or "").strip(),
        medicines=medicines,
        general_instructions=general_instructions,
        unclear_items=unclear_items,
    )

    explanation_text = _format_plain_explanation(sections, ocr_quality_note)
    if not explanation_text:
        raise RuntimeError("Gemini returned an empty prescription explanation")

    return PrescriptionExplanationResponse(
        document_id=document.id,
        patient_id=patient.id,
        language=target_language,
        status="needs_review" if requires_review else "generated",
        explanation=explanation_text,
        sections=sections,
        ocr_quality_note=ocr_quality_note,
        safety_notice=PRESCRIPTION_SAFETY_NOTICE,
        requires_review=requires_review,
    )
