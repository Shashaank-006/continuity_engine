import { useEffect, useState } from "react";
import { CheckCircle2, XCircle } from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import { formatDate, getFactTypeLabel } from "../../utils/formatters";

export default function FactReviewModal({
  isOpen,
  onClose,
  fact,
  initialAction = "verified",
  documentName,
  onSubmit,
  isSubmitting = false,
}) {
  const [status, setStatus] = useState(initialAction);
  const [reviewNote, setReviewNote] = useState("");
  const [serverError, setServerError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setStatus(initialAction);
      setReviewNote("");
      setServerError("");
    }
  }, [isOpen, initialAction, fact]);

  if (!fact) return null;

  const isVerify = status === "verified";

  const handleSubmit = async (e) => {
    e.preventDefault();
    setServerError("");
    try {
      await onSubmit(fact.id, {
        verification_status: status,
        review_note: reviewNote.trim() || null,
      });
    } catch (err) {
      setServerError(err.friendlyMessage || "Unable to submit fact review.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        isVerify
          ? `Confirm Verification — Fact #${fact.id}`
          : `Confirm Rejection — Fact #${fact.id}`
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="fact-review-form"
            variant={isVerify ? "primary" : "danger"}
            disabled={isSubmitting}
          >
            {isVerify ? <CheckCircle2 size={15} /> : <XCircle size={15} />}
            {isSubmitting
              ? "Submitting..."
              : isVerify
              ? "Confirm Verify"
              : "Confirm Reject"}
          </Button>
        </>
      }
    >
      <form id="fact-review-form" onSubmit={handleSubmit} className="page-stack">
        {serverError && (
          <div className="alert alert-error" role="alert">
            <div className="alert-content">{serverError}</div>
          </div>
        )}

        <div className="review-target-summary">
          <div className="fact-badges-row">
            <span className="badge badge-neutral mono">Fact F{fact.id}</span>
            <StatusBadge label={getFactTypeLabel(fact.fact_type)} tone="teal" />
            <span className="text-muted">
              {documentName || `Doc #${fact.document_id}`} · Page{" "}
              {fact.source_page}
            </span>
          </div>
          <div className="fact-name">{fact.name}</div>
          {fact.value && (
            <div>
              Value: <strong>{fact.value}</strong>
            </div>
          )}
          <div className="text-secondary">
            Event Date: {formatDate(fact.event_date)}
          </div>
          <div className="fact-evidence-box">
            <div className="fact-evidence-label">Supporting Evidence</div>
            <div>“{fact.evidence}”</div>
          </div>
        </div>

        <div className="form-group">
          <label htmlFor="review-decision-select" className="form-label">
            Review Decision
          </label>
          <select
            id="review-decision-select"
            className="form-select"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            disabled={isSubmitting}
          >
            <option value="verified">Verified — accurate against source</option>
            <option value="rejected">Rejected — inaccurate or unsupported</option>
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="review-note-input" className="form-label">
            Review Note (optional)
          </label>
          <textarea
            id="review-note-input"
            className="form-textarea"
            rows={3}
            maxLength={1000}
            value={reviewNote}
            onChange={(e) => setReviewNote(e.target.value)}
            placeholder="Record reviewer rationale or source verification context..."
            disabled={isSubmitting}
          />
          <span className="form-hint">
            Once verified or rejected, this fact’s review status is finalized.
          </span>
        </div>
      </form>
    </Modal>
  );
}
