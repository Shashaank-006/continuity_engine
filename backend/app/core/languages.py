"""Supported languages and validation helpers for multilingual patient support."""

DEFAULT_LANGUAGE = "English"

# Ordered list of supported languages.
# Add new languages here to extend validation and prompt generation uniformly.
SUPPORTED_LANGUAGES: tuple[str, ...] = (
    "English",
    "Tamil",
    "Hindi",
    "Telugu",
    "Malayalam",
    "Kannada",
)

_LANGUAGE_LOOKUP: dict[str, str] = {
    lang.casefold(): lang for lang in SUPPORTED_LANGUAGES
}

PRESCRIPTION_SAFETY_NOTICE = (
    "This is an AI-generated informational explanation. "
    "Refer to the original prescription and consult your doctor or hospital "
    "staff if anything is unclear."
)


def normalize_supported_language(value: str) -> str:
    """Validate and normalize a language name against SUPPORTED_LANGUAGES."""
    if not isinstance(value, str):
        raise ValueError("Language must be a string")

    cleaned = value.strip()
    if not cleaned:
        raise ValueError(
            "Language cannot be empty. Supported languages: "
            + ", ".join(SUPPORTED_LANGUAGES)
        )

    canonical = _LANGUAGE_LOOKUP.get(cleaned.casefold())
    if canonical is None:
        raise ValueError(
            f"Unsupported language '{cleaned}'. Supported languages: "
            + ", ".join(SUPPORTED_LANGUAGES)
        )

    return canonical
