
from PIL import Image, ImageOps, ImageEnhance
import pytesseract

from pathlib import Path


# -----------------------------------------
# TESSERACT CONFIGURATION
# -----------------------------------------

TESSERACT_PATH = r"C:\Program Files\Tesseract-OCR\tesseract.exe"

if Path(TESSERACT_PATH).exists():
    pytesseract.pytesseract.tesseract_cmd = TESSERACT_PATH


IMAGE_PATH = r"C:\Users\shasc\Downloads\pres1.jpg"


# -----------------------------------------
# LOAD IMAGE
# -----------------------------------------

original = Image.open(IMAGE_PATH).convert("RGB")


# -----------------------------------------
# IMAGE VARIATIONS
# -----------------------------------------

# Version 1: Original
version_1 = original.copy()


# Version 2: Grayscale
version_2 = ImageOps.grayscale(original)


# Version 3: Grayscale + Upscaling
version_3 = ImageOps.grayscale(original)
version_3 = version_3.resize(
    (version_3.width * 2, version_3.height * 2),
    Image.Resampling.LANCZOS
)


# Version 4: Grayscale + Mild contrast + Upscaling
version_4 = ImageOps.grayscale(original)
version_4 = ImageOps.autocontrast(version_4, cutoff=1)
version_4 = ImageEnhance.Contrast(version_4).enhance(1.1)

version_4 = version_4.resize(
    (version_4.width * 2, version_4.height * 2),
    Image.Resampling.LANCZOS
)


versions = {
    "Original": version_1,
    "Grayscale": version_2,
    "Grayscale + Upscaling": version_3,
    "Mild Contrast + Upscaling": version_4
}


# -----------------------------------------
# TEST DIFFERENT PAGE SEGMENTATION MODES
# -----------------------------------------

for version_name, image in versions.items():

    print("\n" + "=" * 60)
    print(f"IMAGE VERSION: {version_name}")
    print("=" * 60)

    for psm in [3, 6, 11]:

        config = f"--oem 3 --psm {psm}"

        text = pytesseract.image_to_string(
            image,
            lang="eng",
            config=config
        )

        print(f"\n--- PSM {psm} ---\n")
        print(text)
