
from google import genai

from app.core.config import settings


def test_gemini_connection():

    if not settings.gemini_api_key:
        raise ValueError(
            "Gemini API key is missing from .env"
        )

    client = genai.Client(
        api_key=settings.gemini_api_key
    )

    print("\nGemini connection initialized.")

    print("\nAvailable models:\n")

    for model in client.models.list():

        print(model.name)


if __name__ == "__main__":
    test_gemini_connection()
