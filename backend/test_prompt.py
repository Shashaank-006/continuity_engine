from app.pipeline.prompt_templates import (
    build_clinical_fact_prompt
)


def main():

    sample_text = """
    [PAGE 1]

    12/10/22

    Tab. Augmentin 625mg
    1 - 0 - 1 x 5 days
    """

    prompt = build_clinical_fact_prompt(
        sample_text
    )

    print("\nPROMPT BUILT SUCCESSFULLY")
    print("=" * 60)

    print(prompt)


if __name__ == "__main__":
    main()