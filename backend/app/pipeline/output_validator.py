
import re

from app.schemas.clinical_fact import (
    ClinicalFactCreate,
    ClinicalExtractionResponse
)


def normalize_text(text: str) -> str:
    """
    Normalize whitespace and capitalization
    for evidence comparison.

    Does not remove punctuation or alter words.
    """

    text = text.casefold()

    text = re.sub(
        r"\s+",
        " ",
        text
    )

    return text.strip()


def split_document_pages(document_text: str) -> dict[int, str]:
    """
    Split extracted document text into individual pages.

    Expected format:

    [PAGE 1]
    Page content

    [PAGE 2]
    Page content
    """

    page_pattern = r"\[PAGE\s+(\d+)\]\s*"

    matches = list(
        re.finditer(
            page_pattern,
            document_text,
            flags=re.IGNORECASE
        )
    )

    pages = {}

    if not matches:
        # If no page markers exist, treat the text as page 1.
        return {
            1: document_text.strip()
        }

    for index, match in enumerate(matches):

        page_number = int(match.group(1))

        start = match.end()

        if index + 1 < len(matches):
            end = matches[index + 1].start()
        else:
            end = len(document_text)

        pages[page_number] = document_text[start:end].strip()

    return pages


def validate_clinical_facts(
    extraction: ClinicalExtractionResponse,
    document_text: str
) -> tuple[ClinicalExtractionResponse, list[str]]:
    """
    Validate extracted facts against their original
    document pages.

    Returns:
        Validated facts
        Rejection messages
    """

    if not document_text or not document_text.strip():
        raise ValueError(
            "Original document text cannot be empty"
        )

    # 1. Separate the document into pages.
    pages = split_document_pages(
        document_text
    )

    accepted_facts = []
    rejected_facts = []

    # 2. Validate every extracted fact.
    for index, fact in enumerate(extraction.facts):

        fact_label = (
            f"Fact {index + 1} "
            f"({fact.name})"
        )

        # Check whether the referenced page exists.
        if fact.source_page not in pages:

            rejected_facts.append(
                f"{fact_label}: "
                f"Source page {fact.source_page} does not exist."
            )

            continue

        # Get the original text from that page.
        original_page_text = pages[
            fact.source_page
        ]

        # Normalize both texts for comparison.
        original_text = normalize_text(
            original_page_text
        )

        evidence_text = normalize_text(
            fact.evidence
        )

        # 3. Check whether evidence exists in the page.
        if evidence_text not in original_text:

            rejected_facts.append(
                f"{fact_label}: "
                "Supporting evidence was not found "
                "on the specified source page."
            )

            continue

        # 4. Evidence is present; accept the fact.
        accepted_facts.append(fact)

    # 5. Return accepted facts and rejection messages.
    validated_response = ClinicalExtractionResponse(
        facts=accepted_facts
    )

    return validated_response, rejected_facts
