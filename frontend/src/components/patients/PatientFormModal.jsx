import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  formatLanguageOption,
} from "../../utils/languages";

export default function PatientFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialPatient = null,
  isSubmitting = false,
}) {
  const isEditing = Boolean(initialPatient);
  const [displayName, setDisplayName] = useState("");
  const [preferredLanguage, setPreferredLanguage] = useState(DEFAULT_LANGUAGE);
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setDisplayName(initialPatient?.display_name || "");
      setPreferredLanguage(
        initialPatient?.preferred_language || DEFAULT_LANGUAGE
      );
      setErrors({});
      setServerError("");
    }
  }, [isOpen, initialPatient]);

  const validate = () => {
    const nextErrors = {};
    const name = displayName.trim();
    if (name.length < 2 || name.length > 200) {
      nextErrors.displayName =
        "Display name must be between 2 and 200 characters.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    try {
      await onSubmit({
        display_name: displayName.trim(),
        preferred_language: preferredLanguage,
      });
    } catch (err) {
      setServerError(err.friendlyMessage || "Unable to save patient.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={isEditing ? "Edit Patient Information" : "Register New Patient"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="patient-form"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting
              ? "Saving..."
              : isEditing
              ? "Save Changes"
              : "Register Patient"}
          </Button>
        </>
      }
    >
      <form id="patient-form" onSubmit={handleSubmit} className="page-stack">
        {serverError && (
          <div className="alert alert-error" role="alert">
            <div className="alert-content">{serverError}</div>
          </div>
        )}

        {isEditing ? (
          <div className="form-group">
            <label htmlFor="patient-ref-input" className="form-label">
              Assigned Patient Reference ID
            </label>
            <input
              id="patient-ref-input"
              type="text"
              className="form-input mono"
              value={initialPatient?.patient_reference || ""}
              disabled
            />
            <span className="form-hint">
              Auto-generated unique identifier; immutable after registration.
            </span>
          </div>
        ) : (
          <div className="alert alert-info">
            <div className="alert-content">
              A unique <strong>Patient Reference ID</strong> will be
              automatically generated when you register this patient.
            </div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="patient-name-input" className="form-label">
            Display Name
          </label>
          <input
            id="patient-name-input"
            type="text"
            className="form-input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="e.g., Eleanor Vance"
            disabled={isSubmitting}
            required
          />
          <span className="form-hint">
            Label shown in the clinical workspace (2–200 characters).
          </span>
          {errors.displayName && (
            <span className="form-error">{errors.displayName}</span>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="patient-language-select" className="form-label">
            Preferred Language
          </label>
          <select
            id="patient-language-select"
            className="form-select"
            value={preferredLanguage}
            onChange={(e) => setPreferredLanguage(e.target.value)}
            disabled={isSubmitting}
          >
            {SUPPORTED_LANGUAGES.map((lang) => (
              <option key={lang.value} value={lang.value}>
                {formatLanguageOption(lang)}
              </option>
            ))}
          </select>
          <span className="form-hint">
            Default language for patient-friendly prescription explanations.
          </span>
        </div>
      </form>
    </Modal>
  );
}
