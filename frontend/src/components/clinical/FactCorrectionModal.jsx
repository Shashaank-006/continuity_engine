import { useEffect, useState } from "react";
import Modal from "../common/Modal";
import Button from "../common/Button";

export default function FactCorrectionModal({
  isOpen,
  onClose,
  fact,
  onSubmit,
  isSubmitting = false,
}) {
  const [name, setName] = useState("");
  const [value, setValue] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [correctionNote, setCorrectionNote] = useState("");
  const [validationError, setValidationError] = useState("");
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isOpen && fact) {
      setName(fact.name || "");
      setValue(fact.value ?? "");
      setEventDate(fact.event_date || "");
      setCorrectionNote(fact.correction_note || "");
      setValidationError("");
      setServerError("");
    }
  }, [isOpen, fact]);

  if (!fact) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setValidationError("");
    setServerError("");

    const trimmedName = name.trim();
    if (!trimmedName) {
      setValidationError("Clinical fact name cannot be empty.");
      return;
    }

    const payload = {};
    if (trimmedName !== (fact.name || "")) {
      payload.name = trimmedName;
    }
    const normalizedValue = value.trim() === "" ? null : value.trim();
    if (normalizedValue !== (fact.value ?? null)) {
      payload.value = normalizedValue;
    }
    const normalizedDate = eventDate.trim() === "" ? null : eventDate.trim();
    if (normalizedDate !== (fact.event_date ?? null)) {
      payload.event_date = normalizedDate;
    }

    if (Object.keys(payload).length === 0) {
      setValidationError(
        "Modify at least one field (name, value, or event date) before saving a correction."
      );
      return;
    }

    if (correctionNote.trim()) {
      payload.correction_note = correctionNote.trim();
    }

    try {
      await onSubmit(fact.id, payload);
    } catch (err) {
      setServerError(err.friendlyMessage || "Failed to save correction.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={`Correct Pending Fact #${fact.id}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="fact-correction-form"
            variant="primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Saving..." : "Save Correction"}
          </Button>
        </>
      }
    >
      <form
        id="fact-correction-form"
        onSubmit={handleSubmit}
        className="page-stack"
      >
        {validationError && (
          <div className="alert alert-warning" role="alert">
            <div className="alert-content">{validationError}</div>
          </div>
        )}

        {serverError && (
          <div className="alert alert-error" role="alert">
            <div className="alert-content">{serverError}</div>
          </div>
        )}

        <div className="fact-evidence-box">
          <div className="fact-evidence-label">Original Source Evidence</div>
          <div>“{fact.evidence}”</div>
        </div>

        <div className="form-group">
          <label htmlFor="correct-name-input" className="form-label">
            Clinical Name
          </label>
          <input
            id="correct-name-input"
            type="text"
            className="form-input"
            maxLength={255}
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={isSubmitting}
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="correct-value-input" className="form-label">
            Extracted Value / Dosage / Finding
          </label>
          <input
            id="correct-value-input"
            type="text"
            className="form-input"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder="Leave blank if no value applies"
            disabled={isSubmitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="correct-date-input" className="form-label">
            Event Date
          </label>
          <input
            id="correct-date-input"
            type="date"
            className="form-input"
            value={eventDate}
            onChange={(e) => setEventDate(e.target.value)}
            disabled={isSubmitting}
          />
        </div>

        <div className="form-group">
          <label htmlFor="correct-note-input" className="form-label">
            Correction Note (optional)
          </label>
          <textarea
            id="correct-note-input"
            className="form-textarea"
            rows={2}
            maxLength={1000}
            value={correctionNote}
            onChange={(e) => setCorrectionNote(e.target.value)}
            placeholder="Explain why the AI extraction was adjusted..."
            disabled={isSubmitting}
          />
          <span className="form-hint">
            Original AI-extracted values are preserved automatically for audit
            visibility.
          </span>
        </div>
      </form>
    </Modal>
  );
}
