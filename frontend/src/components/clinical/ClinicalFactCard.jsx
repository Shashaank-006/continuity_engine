import {
  CheckCircle2,
  XCircle,
  Edit3,
  FileText,
  Calendar,
} from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import {
  FACT_TYPE_META,
  formatDate,
  formatDateTime,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

export default function ClinicalFactCard({
  fact,
  documentName,
  onReview,
  onCorrect,
  readOnly = false,
}) {
  const isPending = fact.verification_status === "pending";
  const hasCorrection =
    fact.original_name !== null ||
    fact.original_value !== null ||
    fact.original_event_date !== null;
  const typeTone = FACT_TYPE_META[fact.fact_type]?.tone || "neutral";

  return (
    <article
      className={`fact-card status-${fact.verification_status}`.trim()}
    >
      <div className="fact-card-header">
        <div className="fact-card-title-group">
          <div className="fact-badges-row">
            <span className="badge badge-neutral mono">F{fact.id}</span>
            <StatusBadge
              label={getFactTypeLabel(fact.fact_type)}
              tone={typeTone}
            />
            {hasCorrection && (
              <StatusBadge label="Human Corrected" tone="info" />
            )}
          </div>
          <div className="fact-name">{fact.name}</div>
        </div>

        <StatusBadge
          label={fact.verification_status}
          tone={getVerificationTone(fact.verification_status)}
        />
      </div>

      {fact.value && (
        <div>
          <span className="fact-value-highlight">{fact.value}</span>
        </div>
      )}

      {hasCorrection && (
        <div className="fact-diff-box">
          <strong>Original AI Extraction (Before Correction):</strong>
          <div>
            Name: {fact.original_name || "—"} | Value:{" "}
            {fact.original_value ?? "—"} | Date:{" "}
            {fact.original_event_date
              ? formatDate(fact.original_event_date)
              : "—"}
          </div>
          {fact.correction_note && (
            <div>Correction note: {fact.correction_note}</div>
          )}
        </div>
      )}

      <div className="fact-evidence-box">
        <div className="fact-evidence-label">Source Supporting Evidence</div>
        <div>“{fact.evidence}”</div>
      </div>

      {fact.review_note && (
        <div className="text-secondary">
          <strong>Review note:</strong> {fact.review_note}
        </div>
      )}

      <div className="fact-meta-footer">
        <div className="fact-source-refs">
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Calendar size={13} />
            {formatDate(fact.event_date)}
          </span>
          <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
            <FileText size={13} />
            {documentName || `Document #${fact.document_id}`} · Page{" "}
            {fact.source_page}
          </span>
          {fact.reviewed_at && (
            <span>Reviewed {formatDateTime(fact.reviewed_at)}</span>
          )}
        </div>

        {!readOnly && isPending ? (
          <div className="fact-actions">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => onCorrect(fact)}
            >
              <Edit3 size={13} />
              Correct
            </Button>
            <Button
              variant="danger-outline"
              size="sm"
              onClick={() => onReview(fact, "rejected")}
            >
              <XCircle size={13} />
              Reject
            </Button>
            <Button
              variant="success"
              size="sm"
              onClick={() => onReview(fact, "verified")}
            >
              <CheckCircle2 size={13} />
              Verify
            </Button>
          </div>
        ) : !readOnly ? (
          <span className="text-muted">
            Review finalized ({fact.verification_status})
          </span>
        ) : null}
      </div>
    </article>
  );
}
