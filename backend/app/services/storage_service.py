import uuid
from pathlib import Path

from app.core.config import settings


UPLOAD_DIR = Path(settings.upload_dir).resolve()


def save_file(file_content: bytes, patient_id: int, original_filename: str):

    patient_folder = UPLOAD_DIR / f"patient_{patient_id}"

    patient_folder.mkdir(parents=True, exist_ok=True)

    extension = Path(original_filename).suffix.lower()

    unique_filename = f"{uuid.uuid4().hex}{extension}"

    file_path = patient_folder / unique_filename

    file_path.write_bytes(file_content)

    return str(file_path.relative_to(UPLOAD_DIR))


def delete_file(storage_path: str):
    file_path = (UPLOAD_DIR / storage_path).resolve()

    if not file_path.is_relative_to(UPLOAD_DIR):
        raise ValueError("Invalid document storage path")

    if file_path.exists() and file_path.is_file():
        file_path.unlink()