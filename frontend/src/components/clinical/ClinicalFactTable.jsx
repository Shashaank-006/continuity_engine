import { CheckCircle2, XCircle, Edit3 } from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import {
  FACT_TYPE_META,
  formatDate,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

export default function ClinicalFactTable({
  facts,
  documentMap,
  onReview,
  onCorrect,
  readOnly = false,
}) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Clinical Name & Value</th>
              <th>Event Date</th>
              <th>Source</th>
              <th>Supporting Evidence</th>
              <th>Status</th>
              {!readOnly && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {facts.map((fact) => {
              const isPending = fact.verification_status === "pending";
              const typeTone =
                FACT_TYPE_META[fact.fact_type]?.tone || "neutral";
              const hasCorrection =
                fact.original_name !== null ||
                fact.original_value !== null ||
                fact.original_event_date !== null;

              return (
                <tr key={fact.id}>
                  <td>
                    <div className="fact-badges-row">
                      <span className="mono text-muted">F{fact.id}</span>
                      <StatusBadge
                        label={getFactTypeLabel(fact.fact_type)}
                        tone={typeTone}
                      />
                    </div>
                  </td>
                  <td>
                    <div>
                      <strong>{fact.name}</strong>
                    </div>
                    {fact.value && (
                      <div className="text-secondary">{fact.value}</div>
                    )}
                    {hasCorrection && (
                      <div className="form-hint">
                        Original: {fact.original_name || "—"} (
                        {fact.original_value ?? "—"})
                      </div>
                    )}
                  </td>
                  <td>{formatDate(fact.event_date)}</td>
                  <td>
                    <div>
                      {documentMap[fact.document_id]?.filename ||
                        `Doc #${fact.document_id}`}
                    </div>
                    <div className="doc-meta-line">Page {fact.source_page}</div>
                  </td>
                  <td style={{ maxWidth: 280 }}>
                    <span className="text-secondary">“{fact.evidence}”</span>
                  </td>
                  <td>
                    <StatusBadge
                      label={fact.verification_status}
                      tone={getVerificationTone(fact.verification_status)}
                    />
                  </td>
                  {!readOnly && (
                    <td>
                      {isPending ? (
                        <div className="toolbar-group">
                          <Button
                            variant="success"
                            size="sm"
                            onClick={() => onReview(fact, "verified")}
                          >
                            <CheckCircle2 size={13} />
                            Verify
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
                            variant="secondary"
                            size="sm"
                            onClick={() => onCorrect(fact)}
                          >
                            <Edit3 size={13} />
                            Correct
                          </Button>
                        </div>
                      ) : (
                        <span className="text-muted">Reviewed</span>
                      )}
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
