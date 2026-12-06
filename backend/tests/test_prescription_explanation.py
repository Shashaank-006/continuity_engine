"""Automated tests for Multilingual AI Prescription Explanation and Patient Language Preference."""

import json
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

from app.api.deps import get_db
from app.core.security import create_access_token, hash_password
from app.db.base import Base
from app.main import app
from app.models.clinical_fact import ClinicalFact
from app.models.document import Document
from app.models.hospitals import Hospital
from app.models.patient import Patient
from app.models.user import User


SAMPLE_PRESCRIPTION_TEXT = (
    "[PAGE 1]\n"
    "Rx\n"
    "Diagnosis: Acute bronchitis\n"
    "1. Tab Amoxicillin 500 mg - 1-0-1 after food for 5 days\n"
    "2. Tab Paracetamol 650 mg - SOS for fever\n"
    "Drink plenty of warm fluids. Follow up after 5 days."
)


@pytest.fixture()
def test_env():
    """Create an isolated in-memory SQLite DB and FastAPI TestClient."""
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    TestingSessionLocal = sessionmaker(
        bind=engine,
        autoflush=False,
        autocommit=False,
    )
    Base.metadata.create_all(bind=engine)

    db = TestingSessionLocal()
    try:
        hospital_a = Hospital(
            name="City General Hospital",
            email="city@hospital.test",
            is_active=True,
        )
        hospital_b = Hospital(
            name="Metro Care Hospital",
            email="metro@hospital.test",
            is_active=True,
        )
        db.add_all([hospital_a, hospital_b])
        db.flush()

        patient_1 = Patient(
            patient_reference="CE-TEST0001",
            display_name="Aarav Kumar",
            preferred_language="English",
        )
        patient_2 = Patient(
            patient_reference="CE-TEST0002",
            display_name="Meera Nair",
            preferred_language="English",
        )
        patient_1.hospitals.append(hospital_a)
        patient_2.hospitals.append(hospital_b)
        db.add_all([patient_1, patient_2])
        db.flush()

        admin_a = User(
            full_name="Admin A",
            email="admin_a@hospital.test",
            password_hash=hash_password("StrongPassword123!"),
            role="hospital_admin",
            hospital_id=hospital_a.id,
            patient_id=None,
            is_active=True,
        )
        admin_b = User(
            full_name="Admin B",
            email="admin_b@hospital.test",
            password_hash=hash_password("StrongPassword123!"),
            role="hospital_admin",
            hospital_id=hospital_b.id,
            patient_id=None,
            is_active=True,
        )
        patient_user_1 = User(
            full_name="Aarav Kumar",
            email="aarav@patient.test",
            password_hash=hash_password("StrongPassword123!"),
            role="patient",
            hospital_id=None,
            patient_id=patient_1.id,
            is_active=True,
        )
        patient_user_2 = User(
            full_name="Meera Nair",
            email="meera@patient.test",
            password_hash=hash_password("StrongPassword123!"),
            role="patient",
            hospital_id=None,
            patient_id=patient_2.id,
            is_active=True,
        )
        db.add_all([admin_a, admin_b, patient_user_1, patient_user_2])
        db.flush()

        doc_extracted = Document(
            patient_id=patient_1.id,
            hospital_id=hospital_a.id,
            filename="prescription_day1.pdf",
            storage_path="1/prescription_day1.pdf",
            content_type="application/pdf",
            file_size=2048,
            status="extracted",
            extracted_text=SAMPLE_PRESCRIPTION_TEXT,
            page_count=1,
            extraction_method="pymupdf",
        )
        doc_uploaded = Document(
            patient_id=patient_1.id,
            hospital_id=hospital_a.id,
            filename="unprocessed_rx.jpg",
            storage_path="1/unprocessed_rx.jpg",
            content_type="image/jpeg",
            file_size=1024,
            status="uploaded",
            extracted_text=None,
        )
        doc_incomplete = Document(
            patient_id=patient_1.id,
            hospital_id=hospital_a.id,
            filename="blurry_rx.jpg",
            storage_path="1/blurry_rx.jpg",
            content_type="image/jpeg",
            file_size=1024,
            status="extracted",
            extracted_text="[PAGE 1]\n[UNCLEAR] mg",
            page_count=1,
            extraction_method="ocr_fallback",
        )
        doc_partial_unclear = Document(
            patient_id=patient_1.id,
            hospital_id=hospital_a.id,
            filename="handwritten_rx.jpg",
            storage_path="1/handwritten_rx.jpg",
            content_type="image/jpeg",
            file_size=1024,
            status="extracted",
            extracted_text=(
                "[PAGE 1]\n"
                "Tab Metformin 500 mg - 1-0-1 after meals\n"
                "Tab [UNCLEAR] 20 mg - once daily"
            ),
            page_count=1,
            extraction_method="gemini_vision",
        )
        db.add_all([doc_extracted, doc_uploaded, doc_incomplete, doc_partial_unclear])
        db.flush()

        verified_fact = ClinicalFact(
            patient_id=patient_1.id,
            document_id=doc_extracted.id,
            fact_type="medication",
            name="Amoxicillin",
            value="500 mg 1-0-1 for 5 days",
            source_page=1,
            evidence="Tab Amoxicillin 500 mg - 1-0-1 after food for 5 days",
            verification_status="verified",
        )
        db.add(verified_fact)
        db.commit()

        def override_get_db():
            session = TestingSessionLocal()
            try:
                yield session
            finally:
                session.close()

        app.dependency_overrides[get_db] = override_get_db

        yield {
            "client": TestClient(app),
            "db_factory": TestingSessionLocal,
            "hospital_a": hospital_a,
            "hospital_b": hospital_b,
            "patient_1": patient_1,
            "patient_2": patient_2,
            "admin_a_token": create_access_token(admin_a.id, admin_a.role),
            "admin_b_token": create_access_token(admin_b.id, admin_b.role),
            "patient_1_token": create_access_token(
                patient_user_1.id, patient_user_1.role
            ),
            "patient_2_token": create_access_token(
                patient_user_2.id, patient_user_2.role
            ),
            "doc_extracted": doc_extracted,
            "doc_uploaded": doc_uploaded,
            "doc_incomplete": doc_incomplete,
            "doc_partial_unclear": doc_partial_unclear,
            "verified_fact": verified_fact,
        }
    finally:
        app.dependency_overrides.clear()
        db.close()
        Base.metadata.drop_all(bind=engine)


def _auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def _mock_gemini_payload(language: str, requires_review: bool = False) -> str:
    payload = {
        "summary": f"Simple {language} explanation of your prescription for acute bronchitis.",
        "medicines": [
            {
                "name": "Amoxicillin 500 mg",
                "purpose": f"Prescribed for acute bronchitis ({language})",
                "dosage": "500 mg (1 tablet)",
                "frequency": "Twice daily (morning and night)",
                "duration": "5 days",
                "administration_instructions": "Take after food",
                "is_unclear": False,
                "unclear_details": None,
            },
            {
                "name": "Paracetamol 650 mg",
                "purpose": f"For fever as needed ({language})",
                "dosage": "650 mg",
                "frequency": "Only when needed (SOS)",
                "duration": None,
                "administration_instructions": None,
                "is_unclear": False,
                "unclear_details": None,
            },
        ],
        "general_instructions": [
            f"Drink plenty of warm fluids ({language}).",
            f"Follow up after 5 days ({language}).",
        ],
        "unclear_items": (
            [f"Second medicine name is marked [UNCLEAR] ({language})."]
            if requires_review
            else []
        ),
        "ocr_quality_note": None,
        "requires_review": requires_review,
    }
    return json.dumps(payload)


def test_explain_prescription_in_all_supported_languages(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    headers = _auth_header(test_env["patient_1_token"])

    for lang in ("English", "Tamil", "Hindi", "Telugu", "Malayalam", "Kannada"):
        mock_client = MagicMock()
        mock_client.models.generate_content.return_value = SimpleNamespace(
            text=_mock_gemini_payload(lang)
        )

        with (
            patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
            patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
        ):
            resp = client.post(
                f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
                json={"language": lang},
                headers=headers,
            )

        assert resp.status_code == 200
        body = resp.json()
        assert body["document_id"] == doc_id
        assert body["patient_id"] == patient_id
        assert body["language"] == lang
        assert body["status"] == "generated"
        assert body["requires_review"] is False
        assert "AI-generated" in body["safety_notice"]
        assert lang in body["explanation"]
        assert len(body["sections"]["medicines"]) == 2
        assert body["sections"]["medicines"][0]["dosage"] == "500 mg (1 tablet)"

        # Confirm prompt passed to Gemini explicitly includes target language and OCR text
        call_kwargs = mock_client.models.generate_content.call_args.kwargs
        assert f"TARGET LANGUAGE: {lang}" in call_kwargs["contents"]
        assert "Amoxicillin 500 mg" in call_kwargs["contents"]


def test_patient_updates_preferred_language_and_persists_across_refresh(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    headers = _auth_header(test_env["patient_1_token"])

    # Initially defaults to English
    get_initial = client.get(f"/api/patients/{patient_id}", headers=headers)
    assert get_initial.status_code == 200
    assert get_initial.json()["preferred_language"] == "English"

    # Patient updates preferred language (case-insensitive normalized to Tamil)
    patch_resp = client.patch(
        f"/api/patients/{patient_id}/preferred-language",
        json={"preferred_language": "tamil"},
        headers=headers,
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["preferred_language"] == "Tamil"

    # Simulate application refresh: GET patient returns saved Tamil preference
    get_after = client.get(f"/api/patients/{patient_id}", headers=headers)
    assert get_after.status_code == 200
    assert get_after.json()["preferred_language"] == "Tamil"

    # Explanation request omitting explicit language uses saved preferred_language
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text=_mock_gemini_payload("Tamil")
    )
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        explain_resp = client.post(
            f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
            json={},
            headers=headers,
        )

    assert explain_resp.status_code == 200
    assert explain_resp.json()["language"] == "Tamil"


def test_patient_cannot_access_another_patients_prescription_or_language(test_env):
    client = test_env["client"]
    patient_1_id = test_env["patient_1"].id
    doc_1_id = test_env["doc_extracted"].id
    other_patient_headers = _auth_header(test_env["patient_2_token"])

    resp_explain = client.post(
        f"/api/patients/{patient_1_id}/documents/{doc_1_id}/explanation",
        json={"language": "Hindi"},
        headers=other_patient_headers,
    )
    assert resp_explain.status_code == 404

    resp_lang = client.patch(
        f"/api/patients/{patient_1_id}/preferred-language",
        json={"preferred_language": "Hindi"},
        headers=other_patient_headers,
    )
    assert resp_lang.status_code == 404

    resp_text = client.get(
        f"/api/documents/{doc_1_id}/extracted-text",
        headers=other_patient_headers,
    )
    assert resp_text.status_code == 404


def test_unauthenticated_requests_rejected(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id

    assert client.post(
        f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
        json={"language": "Tamil"},
    ).status_code == 401
    assert client.patch(
        f"/api/patients/{patient_id}/preferred-language",
        json={"preferred_language": "Tamil"},
    ).status_code == 401


def test_admin_hospital_restrictions_enforced(test_env):
    client = test_env["client"]
    patient_1_id = test_env["patient_1"].id
    doc_1_id = test_env["doc_extracted"].id

    # Admin A (same hospital) can manage language and request explanation
    admin_a_headers = _auth_header(test_env["admin_a_token"])
    lang_resp = client.patch(
        f"/api/patients/{patient_1_id}/preferred-language",
        json={"preferred_language": "Kannada"},
        headers=admin_a_headers,
    )
    assert lang_resp.status_code == 200
    assert lang_resp.json()["preferred_language"] == "Kannada"

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text=_mock_gemini_payload("Kannada")
    )
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        explain_a = client.post(
            f"/api/patients/{patient_1_id}/documents/{doc_1_id}/explanation",
            json={"language": "Kannada"},
            headers=admin_a_headers,
        )
    assert explain_a.status_code == 200

    # Admin B (different hospital) is blocked even if patient is later linked to Hospital B
    admin_b_headers = _auth_header(test_env["admin_b_token"])
    assert client.post(
        f"/api/patients/{patient_1_id}/documents/{doc_1_id}/explanation",
        json={"language": "Tamil"},
        headers=admin_b_headers,
    ).status_code == 404

    with test_env["db_factory"]() as session:
        p1 = session.get(Patient, patient_1_id)
        hb = session.get(Hospital, test_env["hospital_b"].id)
        p1.hospitals.append(hb)
        session.commit()

    # Patient is now in Hospital B too, yet doc_1 belongs to Hospital A -> Admin B still gets 404
    assert client.post(
        f"/api/patients/{patient_1_id}/documents/{doc_1_id}/explanation",
        json={"language": "Tamil"},
        headers=admin_b_headers,
    ).status_code == 404


def test_invalid_language_rejected(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    headers = _auth_header(test_env["patient_1_token"])

    bad_pref = client.patch(
        f"/api/patients/{patient_id}/preferred-language",
        json={"preferred_language": "French"},
        headers=headers,
    )
    assert bad_pref.status_code == 422

    bad_explain = client.post(
        f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
        json={"language": "Spanish"},
        headers=headers,
    )
    assert bad_explain.status_code == 422


def test_missing_and_incomplete_ocr_handled_safely(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    headers = _auth_header(test_env["patient_1_token"])

    # Unextracted document returns 409 Conflict
    resp_unextracted = client.post(
        f"/api/patients/{patient_id}/documents/{test_env['doc_uploaded'].id}/explanation",
        json={"language": "Tamil"},
        headers=headers,
    )
    assert resp_unextracted.status_code == 409

    # Critically incomplete OCR returns safe needs_review response without calling Gemini
    with patch("app.services.prescription_explanation_service.genai.Client") as mock_genai:
        resp_incomplete = client.post(
            f"/api/patients/{patient_id}/documents/{test_env['doc_incomplete'].id}/explanation",
            json={"language": "Malayalam"},
            headers=headers,
        )
    mock_genai.assert_not_called()
    assert resp_incomplete.status_code == 200
    incomplete_body = resp_incomplete.json()
    assert incomplete_body["status"] == "needs_review"
    assert incomplete_body["requires_review"] is True
    assert incomplete_body["ocr_quality_note"] is not None

    # Partially readable text containing [UNCLEAR] forces requires_review=True
    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text=_mock_gemini_payload("Hindi", requires_review=False)
    )
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        resp_partial = client.post(
            f"/api/patients/{patient_id}/documents/{test_env['doc_partial_unclear'].id}/explanation",
            json={"language": "Hindi"},
            headers=headers,
        )
    assert resp_partial.status_code == 200
    partial_body = resp_partial.json()
    assert partial_body["status"] == "needs_review"
    assert partial_body["requires_review"] is True
    assert partial_body["ocr_quality_note"] is not None


def test_gemini_api_errors_handled_gracefully_without_leaking_secrets(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    headers = _auth_header(test_env["patient_1_token"])

    mock_client = MagicMock()
    mock_client.models.generate_content.side_effect = RuntimeError("SECRET_API_KEY_LEAK upstream error")

    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "SECRET_API_KEY_LEAK"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        resp = client.post(
            f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
            json={"language": "Tamil"},
            headers=headers,
        )

    assert resp.status_code == 502
    assert "SECRET_API_KEY_LEAK" not in resp.text
    assert "PRESCRIPTION TEXT" not in resp.text

    # Empty response from Gemini -> 502
    mock_client.models.generate_content.side_effect = None
    mock_client.models.generate_content.return_value = SimpleNamespace(text="")
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        empty_resp = client.post(
            f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
            json={"language": "Hindi"},
            headers=headers,
        )
    assert empty_resp.status_code == 502

    # Malformed JSON from Gemini -> 502
    mock_client.models.generate_content.return_value = SimpleNamespace(text="not valid json")
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        bad_json_resp = client.post(
            f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
            json={"language": "Hindi"},
            headers=headers,
        )
    assert bad_json_resp.status_code == 502


def test_admin_can_update_preferred_language_via_put_patient(test_env):
    client = test_env["client"]
    patient_1_id = test_env["patient_1"].id
    admin_a_headers = _auth_header(test_env["admin_a_token"])

    put_resp = client.put(
        f"/api/patients/{patient_1_id}",
        json={"display_name": "Aarav Kumar", "preferred_language": "Telugu"},
        headers=admin_a_headers,
    )
    assert put_resp.status_code == 200
    assert put_resp.json()["preferred_language"] == "Telugu"


def test_original_extracted_text_and_facts_remain_unchanged(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    fact_id = test_env["verified_fact"].id
    headers = _auth_header(test_env["patient_1_token"])

    mock_client = MagicMock()
    mock_client.models.generate_content.return_value = SimpleNamespace(
        text=_mock_gemini_payload("Tamil")
    )
    with (
        patch("app.services.prescription_explanation_service.settings.gemini_api_key", "test-key"),
        patch("app.services.prescription_explanation_service.genai.Client", return_value=mock_client),
    ):
        resp = client.post(
            f"/api/patients/{patient_id}/documents/{doc_id}/explanation",
            json={"language": "Tamil"},
            headers=headers,
        )
    assert resp.status_code == 200

    with test_env["db_factory"]() as session:
        doc = session.get(Document, doc_id)
        fact = session.get(ClinicalFact, fact_id)
        assert doc.extracted_text == SAMPLE_PRESCRIPTION_TEXT
        assert fact.name == "Amoxicillin"
        assert fact.value == "500 mg 1-0-1 for 5 days"
        assert fact.verification_status == "verified"


def test_existing_extracted_text_and_patient_briefing_still_work(test_env):
    client = test_env["client"]
    patient_id = test_env["patient_1"].id
    doc_id = test_env["doc_extracted"].id
    patient_headers = _auth_header(test_env["patient_1_token"])
    admin_headers = _auth_header(test_env["admin_a_token"])

    # Both patient and owning admin can read extracted text for original prescription comparison
    pt_text = client.get(
        f"/api/documents/{doc_id}/extracted-text",
        headers=patient_headers,
    )
    assert pt_text.status_code == 200
    assert pt_text.json()["extracted_text"] == SAMPLE_PRESCRIPTION_TEXT

    ad_text = client.get(
        f"/api/documents/{doc_id}/extracted-text",
        headers=admin_headers,
    )
    assert ad_text.status_code == 200

    # Existing patient briefing endpoint still functions cleanly
    mock_briefing_client = MagicMock()
    mock_briefing_client.models.generate_content.return_value = SimpleNamespace(
        text=f"Amoxicillin 500 mg was prescribed [F{test_env['verified_fact'].id}]."
    )
    with (
        patch("app.services.patient_briefing_service.settings.gemini_api_key", "test-key"),
        patch("app.services.patient_briefing_service.genai.Client", return_value=mock_briefing_client),
    ):
        briefing_resp = client.get(
            f"/api/patients/{patient_id}/briefing",
            headers=patient_headers,
        )
    assert briefing_resp.status_code == 200
    briefing_body = briefing_resp.json()
    assert briefing_body["patient_id"] == patient_id
    assert briefing_body["total_facts_used"] == 1


def test_auth_routes_and_root_endpoint_work_end_to_end(test_env):
    client = test_env["client"]

    # Root endpoint returns 200 instead of 404
    root_resp = client.get("/")
    assert root_resp.status_code == 200
    assert root_resp.json()["status"] == "ok"

    # Patient registration + login returns JWT that accesses /api/patients/
    reg_resp = client.post(
        "/api/auth/register-patient",
        json={
            "full_name": "Kavya Rao",
            "email": "kavya@patient.test",
            "password": "Password123",
        },
    )
    assert reg_resp.status_code == 201
    reg_data = reg_resp.json()
    assert reg_data["access_token"]
    assert reg_data["user"]["role"] == "patient"

    patients_resp = client.get(
        "/api/patients/",
        headers=_auth_header(reg_data["access_token"]),
    )
    assert patients_resp.status_code == 200
    assert len(patients_resp.json()) == 1
    assert patients_resp.json()[0]["display_name"] == "Kavya Rao"
