import { useEffect, useState } from "react";
import { CheckCircle2, Globe, Loader2 } from "lucide-react";
import Button from "../common/Button";
import ErrorMessage from "../common/ErrorMessage";
import { updatePatientLanguagePreference } from "../../api/patientApi";
import { useToast } from "../../context/ToastContext";
import {
  DEFAULT_LANGUAGE,
  SUPPORTED_LANGUAGES,
  formatLanguageOption,
} from "../../utils/languages";

export default function LanguagePreferenceCard({
  patient,
  patientId,
  onLanguageUpdated,
}) {
  const notify = useToast();
  const savedLanguage = patient?.preferred_language || DEFAULT_LANGUAGE;

  const [selectedLanguage, setSelectedLanguage] = useState(savedLanguage);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  useEffect(() => {
    setSelectedLanguage(patient?.preferred_language || DEFAULT_LANGUAGE);
    setError("");
    setSuccessMessage("");
  }, [patient?.id, patient?.preferred_language]);

  const isDirty = selectedLanguage !== savedLanguage;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    setSuccessMessage("");

    try {
      const updated = await updatePatientLanguagePreference(
        patientId,
        selectedLanguage
      );
      onLanguageUpdated?.(updated);
      const msg = `Preferred language saved as ${updated.preferred_language}.`;
      setSuccessMessage(msg);
      notify.success(msg);
    } catch (err) {
      const msg =
        err.friendlyMessage || "Unable to save preferred language setting.";
      setError(msg);
      notify.error(msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="card" aria-label="Preferred language settings">
      <div className="card-header">
        <div>
          <h3 className="card-title">Preferred Language for Explanations</h3>
          <p className="card-subtitle">
            Choose the language used by default when explaining your uploaded
            prescriptions.
          </p>
        </div>
        <span className="badge badge-teal">
          <Globe size={13} />
          Saved: {savedLanguage}
        </span>
      </div>

      <form onSubmit={handleSave} className="card-body page-stack">
        {error && (
          <ErrorMessage
            title="Could not update preferred language"
            message={error}
          />
        )}

        {successMessage && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} className="alert-icon" />
            <div className="alert-content">{successMessage}</div>
          </div>
        )}

        <div className="language-pref-row">
          <div className="form-group" style={{ flex: 1, minWidth: 220 }}>
            <label htmlFor="patient-preferred-language" className="form-label">
              Preferred Language
            </label>
            <select
              id="patient-preferred-language"
              className="form-select"
              value={selectedLanguage}
              onChange={(e) => {
                setSelectedLanguage(e.target.value);
                setError("");
                setSuccessMessage("");
              }}
              disabled={saving}
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.value} value={lang.value}>
                  {formatLanguageOption(lang)}
                </option>
              ))}
            </select>
            <span className="form-hint">
              Supported languages:{" "}
              {SUPPORTED_LANGUAGES.map((l) => l.label).join(", ")}. You can
              still switch languages anytime for an individual prescription.
            </span>
          </div>

          <Button
            type="submit"
            variant="primary"
            disabled={saving || !isDirty}
          >
            {saving ? (
              <>
                <Loader2 size={14} className="spinner" />
                Saving...
              </>
            ) : (
              "Save Language"
            )}
          </Button>
        </div>
      </form>
    </section>
  );
}
