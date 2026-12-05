from pathlib import Path

from app.core.config import settings

from app.pipeline.pdf_extractor import extract_pdf_text
from app.pipeline.image_ocr import (
    extract_image_text,
    extract_pdf_ocr
)
from app.pipeline.text_cleaner import clean_text


UPLOAD_DIR = Path(settings.upload_dir).resolve()


def get_safe_file_path(storage_path: str) -> Path:
    """
    Resolve a stored document path safely.
    Prevent paths from escaping the upload directory.
    """

    file_path = (UPLOAD_DIR / storage_path).resolve()

    if not file_path.is_relative_to(UPLOAD_DIR):
        raise ValueError("Invalid document storage path")

    if not file_path.exists() or not file_path.is_file():
        raise FileNotFoundError("Stored document file not found")

    return file_path


def extract_document_text(storage_path: str) -> dict:
    """
    Extract text from a stored PDF or image.
    Uses OCR when a PDF has little or no selectable text.
    """

    file_path = get_safe_file_path(storage_path)

    extension = file_path.suffix.lower()

    if extension == ".pdf":

        result = extract_pdf_text(str(file_path))

        # If the PDF contains little selectable text,
        # try OCR on its pages.
        if len(result["full_text"].strip()) < 50:
            result = extract_pdf_ocr(str(file_path))
            extraction_method = "ocr"
        else:
            extraction_method = "pdf_text"

    elif extension in {".jpg", ".jpeg", ".png"}:

        text = extract_image_text(str(file_path))

        result = {
            "total_pages": 1,
            "pages": [
                {
                    "page": 1,
                    "text": text
                }
            ],
            "full_text": text
        }

        extraction_method = "ocr"

    else:
        raise ValueError("Unsupported document format")

    # Clean individual pages
    for page in result["pages"]:
        page["text"] = clean_text(page["text"])

    # Rebuild cleaned full text
    result["full_text"] = "\n\n".join(
        page["text"] for page in result["pages"]
    )

    result["extraction_method"] = extraction_method

    return result