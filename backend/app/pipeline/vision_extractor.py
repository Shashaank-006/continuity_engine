
from pathlib import Path
import mimetypes
import time

from google import genai
from google.genai import types

from app.core.config import settings


def extract_handwritten_text(image_path: str) -> str:
    """
    Extract handwritten and printed text from an image
    using Gemini Vision.
    """

    # 1. Validate image path
    file_path = Path(image_path)

    if not file_path.exists() or not file_path.is_file():
        raise FileNotFoundError(
            f"Image not found: {image_path}"
        )

    # 2. Identify image MIME type
    mime_type, _ = mimetypes.guess_type(str(file_path))

    if mime_type not in {
        "image/jpeg",
        "image/png",
        "image/webp"
    }:
        raise ValueError("Unsupported image format")

    # 3. Read original image bytes
    image_bytes = file_path.read_bytes()

    # 4. Validate API key
    if not settings.gemini_api_key:
        raise ValueError(
            "Gemini API key is not configured"
        )

    # 5. Initialize Gemini client
    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=60000
        )
    )

    # 6. Define transcription instructions
    prompt = """
    You are a medical document transcription assistant.

    Carefully examine the supplied medical document.

    Extract all visible printed and handwritten text.

    IMPORTANT INSTRUCTIONS:

    1. Preserve the original wording wherever possible.
    2. Do not invent missing words or characters.
    3. Do not guess unclear medication names.
    4. Preserve medication strengths and dosages exactly.
    5. Preserve dates, numbers and units.
    6. Preserve the original document's reading order.
    7. Separate printed text from handwritten text
       wherever possible.
    8. If a word cannot be read confidently,
       mark it as [UNCLEAR].
    9. Do not convert uncertain text into a confident
       transcription.
    10. Do not provide medical advice or recommendations.

    Return a readable transcription of the document.
    """

    # 7. Prepare image for Gemini
    image_part = types.Part.from_bytes(
        data=image_bytes,
        mime_type=mime_type
    )

    # 8. Send request with controlled retries
    response = None

    for attempt in range(3):
        try:
            print(
                f"Gemini request attempt {attempt + 1}/3..."
            )

            response = client.models.generate_content(
                model=settings.gemini_model,
                contents=[
                    prompt,
                    image_part
                ],
                config=types.GenerateContentConfig(
                    temperature=0
                )
            )

            break

        except Exception as error:
            print(
                f"Gemini request failed: {error}"
            )

            if attempt == 2:
                raise

            wait_time = 5 * (attempt + 1)

            print(
                f"Retrying in {wait_time} seconds..."
            )

            time.sleep(wait_time)

    # 9. Validate response
    if response is None or not response.text:
        raise ValueError(
            "Gemini returned an empty response"
        )

    return response.text.strip()
