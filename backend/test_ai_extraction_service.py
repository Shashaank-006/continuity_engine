
from app.db.session import SessionLocal

from app.services.ai_extraction_service import (
    extract_and_save_clinical_facts
)


DOCUMENT_ID = 2


def main():

    db = SessionLocal()

    try:

        print("\nStarting AI clinical extraction...\n")

        result = extract_and_save_clinical_facts(
            db,
            DOCUMENT_ID
        )

        print("=" * 60)
        print("CLINICAL EXTRACTION RESULTS")
        print("=" * 60)

        for key, value in result.items():
            print(f"\n{key}: {value}")

    except Exception as error:

        print("\nEXTRACTION FAILED:")
        print(error)

    finally:
        db.close()


if __name__ == "__main__":
    main()
