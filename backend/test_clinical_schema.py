
from app.schemas.clinical_fact import (
    ClinicalFactCreate,
    ClinicalExtractionResponse
)


def main():

    sample_fact = {
        "fact_type": "medication",
        "name": "Augmentin",
        "value": "625mg; dosage 1-0-1; duration 5 days",
        "event_date": "2022-10-12",
        "source_page": 1,
        "evidence": "Tab. Augmentin 625mg"
    }

    fact = ClinicalFactCreate(**sample_fact)

    response = ClinicalExtractionResponse(
        facts=[fact]
    )

    print("\nSCHEMA VALIDATION SUCCESSFUL")
    print("=" * 50)

    print(response.model_dump_json(indent=4))


if __name__ == "__main__":
    main()
