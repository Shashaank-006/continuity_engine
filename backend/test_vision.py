
from app.pipeline.vision_extractor import (
    extract_handwritten_text
)


IMAGE_PATH = "uploads/patient_2/a6142084298c470590cfab53ed24ee03.jpg"



def main():

    print("\nStarting Gemini Vision extraction...\n")

    extracted_text = extract_handwritten_text(
        IMAGE_PATH
    )

    print("=" * 60)
    print("GEMINI VISION EXTRACTION")
    print("=" * 60)

    print(extracted_text)


if __name__ == "__main__":
    main()
