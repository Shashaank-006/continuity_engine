
from google import genai
from google.genai import types

from app.core.config import settings


def main():

    print("Testing Gemini text generation...")

    client = genai.Client(
        api_key=settings.gemini_api_key,
        http_options=types.HttpOptions(
            timeout=60000
        )
    )

    response = client.models.generate_content(
        model=settings.gemini_model,
        contents="Reply with exactly: Gemini is working."
    )

    print("\nResponse:")
    print(response.text)


if __name__ == "__main__":
    main()
