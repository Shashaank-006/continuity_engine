import re


def clean_text(text: str) -> str:
    """
    Clean extracted document text while preserving line structure.
    """

    # Normalize line endings
    text = text.replace("\r\n", "\n")
    text = text.replace("\r", "\n")

    # Remove excessive spaces and tabs
    text = re.sub(r"[ \t]+", " ", text)

    # Remove spaces around line breaks
    text = re.sub(r" *\n *", "\n", text)

    # Replace three or more consecutive newlines
    # with two newlines
    text = re.sub(r"\n{3,}", "\n\n", text)

    return text.strip()