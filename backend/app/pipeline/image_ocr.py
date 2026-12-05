# from pathlib import Path

# import fitz
# import pytesseract

# from PIL import Image


# # If Tesseract is not added to Windows PATH,
# # configure its executable path here.
# TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

# if Path(TESSERACT_PATH).exists():
#     pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


# def extract_image_text(image_path: str) -> str:
#     """
#     Extract text from JPG or PNG images using Tesseract OCR.
#     """

#     image = Image.open(image_path)

#     text = pytesseract.image_to_string(
#         image,
#         lang="eng"
#     )

#     return text.strip()


# def extract_pdf_ocr(file_path: str) -> dict:
#     """
#     Render PDF pages as images and extract text using OCR.
#     """

#     extracted_pages = []

#     with fitz.open(file_path) as pdf:

#         for page_number, page in enumerate(pdf, start=1):

#             pix = page.get_pixmap(
#                 matrix=fitz.Matrix(2, 2),
#                 alpha=False
#             )

#             image = Image.frombytes(
#                 "RGB",
#                 [pix.width, pix.height],
#                 pix.samples
#             )

#             text = pytesseract.image_to_string(
#                 image,
#                 lang="eng"
#             )

#             extracted_pages.append({
#                 "page": page_number,
#                 "text": text.strip()
#             })

#     full_text = "\n".join(
#         page["text"] for page in extracted_pages
#     )

#     return {
#         "total_pages": len(extracted_pages),
#         "pages": extracted_pages,
#         "full_text": full_text
#     }


from pathlib import Path

import pymupdf as fitz
import pytesseract

from PIL import (
    Image,
    ImageEnhance,
    ImageFilter,
    ImageOps
)


# --------------------------------------------------
# 1. TESSERACT CONFIGURATION
# --------------------------------------------------

TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

if Path(TESSERACT_PATH).exists():
    pytesseract.pytesseract.tesseract_cmd = (
        TESSERACT_PATH
    )


OCR_CONFIG = "--oem 3 --psm 3"


# --------------------------------------------------
# 2. IMAGE PREPROCESSING
# --------------------------------------------------

def preprocess_image(image: Image.Image) -> Image.Image:

    """
    Improves image quality before OCR.

    Operations:
    1. Convert to grayscale.
    2. Improve contrast.
    3. Remove small noise.
    4. Sharpen characters.
    """

    # Convert to grayscale
    image = ImageOps.grayscale(image)

    # Improve contrast
    image = ImageOps.autocontrast(image)

    # Reduce minor image noise
    image = image.filter(
        ImageFilter.MedianFilter(size=3)
    )

    # Improve character sharpness
    image = ImageEnhance.Sharpness(image).enhance(2.0)

    # Improve contrast slightly
    image = ImageEnhance.Contrast(image).enhance(1.3)

    return image


# --------------------------------------------------
# 3. OCR FOR NORMAL IMAGES
# --------------------------------------------------

def extract_image_text(image_path: str) -> str:

    with Image.open(image_path) as image:

        text = pytesseract.image_to_string(
            image,
            lang="eng",
            config=OCR_CONFIG
        )

    return text.strip()

# --------------------------------------------------
# 4. OCR FOR SCANNED PDFS
# --------------------------------------------------

def extract_pdf_ocr(file_path: str) -> dict:

    extracted_pages = []

    with fitz.open(file_path) as pdf:

        for page_number, page in enumerate(
            pdf,
            start=1
        ):

            # Render PDF page at 300 DPI
            pix = page.get_pixmap(
                dpi=300,
                alpha=False
            )

            # Convert rendered page into PIL image
            image = Image.frombytes(
                "RGB",
                [pix.width, pix.height],
                pix.samples
            )

            # Preprocess the image
            processed_image = preprocess_image(image)

            # Extract text
            text = pytesseract.image_to_string(
                processed_image,
                lang="eng",
                config=OCR_CONFIG
            )

            extracted_pages.append({
                "page": page_number,
                "text": text.strip()
            })

    full_text = "\n".join(
        page["text"]
        for page in extracted_pages
    )

    return {
        "total_pages": len(extracted_pages),
        "pages": extracted_pages,
        "full_text": full_text
    }


def extract_pdf_pages_with_ocr(
    file_path: str,
    min_text_chars: int = 50
) -> dict:
    """
    Extract each PDF page individually.

    Pages with sufficient selectable text use PyMuPDF.
    Pages with insufficient text use Tesseract OCR.

    Original page numbers are preserved.
    """

    extracted_pages = []
    methods_used = set()

    with fitz.open(file_path) as pdf:

        for page_number, page in enumerate(pdf, start=1):

            # First attempt native PDF text extraction.
            text = page.get_text("text").strip()

            if len(text) < min_text_chars:

                # Render only this page for OCR.
                pix = page.get_pixmap(
                    dpi=300,
                    alpha=False
                )

                image = Image.frombytes(
                    "RGB",
                    [pix.width, pix.height],
                    pix.samples
                )

                processed_image = preprocess_image(image)

                text = pytesseract.image_to_string(
                    processed_image,
                    lang="eng",
                    config=OCR_CONFIG
                ).strip()

                methods_used.add("ocr")

            else:
                methods_used.add("pdf_text")

            extracted_pages.append({
                "page": page_number,
                "text": text
            })

    # Determine which extraction methods were used.
    if methods_used == {"pdf_text"}:
        extraction_method = "pdf_text"

    elif methods_used == {"ocr"}:
        extraction_method = "ocr"

    else:
        extraction_method = "mixed_pdf_text_ocr"

    return {
        "total_pages": len(extracted_pages),
        "pages": extracted_pages,
        "full_text": "\n".join(
            page["text"] for page in extracted_pages
        ),
        "extraction_method": extraction_method
    }

