
from pathlib import Path

from app.core.config import settings
from app.pipeline.image_ocr import (
    extract_image_text,
    extract_pdf_pages_with_ocr
)
from app.pipeline.vision_extractor import (
    extract_handwritten_text
)
from app.pipeline.text_cleaner import clean_text


UPLOAD_DIR = Path(settings.upload_dir).resolve()


def get_safe_file_path(storage_path: str) -> Path:
    """
    Resolve and validate the stored document path.
    Prevents access outside the upload directory.
    """

    file_path = (UPLOAD_DIR / storage_path).resolve()

    if not file_path.is_relative_to(UPLOAD_DIR):
        raise ValueError("Invalid document storage path")

    if not file_path.exists() or not file_path.is_file():
        raise FileNotFoundError(
            "Stored document file not found"
        )

    return file_path


def extract_document_text(storage_path: str) -> dict:
    """
    Extract text from uploaded medical documents.

    PDFs:
        1. PyMuPDF for digitally generated PDFs.
        2. Tesseract for scanned PDFs.

    Images:
        1. Gemini Vision for handwritten and printed text.
        2. Tesseract as fallback if Gemini fails.
    """

    file_path = get_safe_file_path(storage_path)

    extension = file_path.suffix.lower()

    vision_error = None

    # --------------------------------------------------
    # 1. PDF EXTRACTION
    # --------------------------------------------------

    if extension == ".pdf":

        print("Processing PDF document...")

        result = extract_pdf_pages_with_ocr(
            str(file_path)
        )

        extraction_method = result["extraction_method"]

        print(
            f"PDF extraction completed using: {extraction_method}"
        )

    # --------------------------------------------------
    # 2. IMAGE EXTRACTION
    # --------------------------------------------------

    elif extension in {".jpg", ".jpeg", ".png"}:

        print("Processing image document...")

        try:

            # Try Gemini Vision first.
            print("Attempting Gemini Vision extraction...")

            text = extract_handwritten_text(
                str(file_path)
            )

            extraction_method = "gemini_vision"

            print("Gemini Vision extraction successful.")

        except Exception as error:

            # Preserve the Gemini error for debugging.
            vision_error = str(error)

            print(
                f"Gemini Vision failed: {vision_error}"
            )

            print("Switching to Tesseract OCR fallback...")

            # Fallback to traditional OCR.
            text = extract_image_text(
                str(file_path)
            )

            extraction_method = "ocr_fallback"

            print("Tesseract fallback completed.")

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

    else:

        raise ValueError(
            "Unsupported document format"
        )

    # --------------------------------------------------
    # 3. TEXT CLEANING
    # --------------------------------------------------

    for page in result["pages"]:

        page["text"] = clean_text(
            page["text"]
        )

    # Add page labels to preserve document structure.
    result["full_text"] = "\n\n".join(
        f"[PAGE {page['page']}]\n{page['text']}"
        for page in result["pages"]
    )

    # --------------------------------------------------
    # 4. EXTRACTION METADATA
    # --------------------------------------------------

    result["extraction_method"] = extraction_method

    if vision_error:
        result["vision_error"] = vision_error

    return result
