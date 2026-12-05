import pymupdf as fitz


def extract_pdf_text(file_path: str) -> dict:
    """
    Extract selectable text from a PDF.
    """

    extracted_pages = []

    with fitz.open(file_path) as pdf:

        for page_number, page in enumerate(pdf, start=1):

            text = page.get_text("text")

            extracted_pages.append({
                "page": page_number,
                "text": text.strip()
            })

    full_text = "\n".join(
        page["text"] for page in extracted_pages
    )

    return {
        "total_pages": len(extracted_pages),
        "pages": extracted_pages,
        "full_text": full_text
    }