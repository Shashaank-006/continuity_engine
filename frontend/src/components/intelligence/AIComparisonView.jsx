import { useCallback, useEffect, useMemo, useState } from "react";
import { Sparkles, RefreshCw, AlertTriangle } from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import { getAIComparison } from "../../api/intelligenceApi";
import { getPatientDocuments } from "../../api/documentApi";
import {
  formatDate,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

const RELATIONSHIP_META = {
  same_observation: { label: "Same Observation", tone: "teal" },
  possibly_related: { label: "Possibly Related", tone: "warning" },
  not_related: { label: "Not Related", tone: "neutral" },
};

function ComparisonFactPane({ label, fact, documentName }) {
  return (
    <div className="compared-fact-box">
      <div className="compared-fact-label">
        <span>
          {label} · {documentName || `Doc #${fact.document_id}`} (Page{" "}
          {fact.source_page})
        </span>
        <StatusBadge
          label={fact.verification_status}
          tone={getVerificationTone(fact.verification_status)}
        />
      </div>
      <div className="fact-badges-row">
        <span className="badge badge-neutral mono">F{fact.fact_id}</span>
        <StatusBadge label={getFactTypeLabel(fact.fact_type)} tone="indigo" />
      </div>
      <div className="compared-fact-name">{fact.name}</div>
      <div className="compared-fact-value">
        Value: {fact.value ?? "Not specified"}
      </div>
      <div className="doc-meta-line">
        Event Date: {formatDate(fact.event_date)}
      </div>
      <div className="compared-fact-evidence">“{fact.evidence}”</div>
    </div>
  );
}

export default function AIComparisonView({ patientId }) {
  const [data, setData] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runComparison = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const [compRes, docList] = await Promise.all([
        getAIComparison(patientId),
        getPatientDocuments(patientId),
      ]);
      setData(compRes);
      setDocuments(docList);
    } catch (err) {
      setError(
        err.friendlyMessage || "Unable to complete AI contextual comparison."
      );
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    setData(null);
    setError("");
  }, [patientId]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const d of documents) map[d.id] = d;
    return map;
  }, [documents]);

  return (
    <div className="page-stack">
      <div className="alert alert-info">
        <AlertTriangle size={18} className="alert-icon" />
        <div className="alert-content">
          <strong>AI Contextual Suggestions:</strong> Gemini evaluates
          semantic candidate pairs to suggest whether two records refer to the
          same observation or are possibly related. All outputs are flagged as{" "}
          <strong>Requires Human Review</strong> and do not constitute
          clinical diagnosis.
        </div>
      </div>

      <div className="page-toolbar">
        <div>
          <h3 className="card-title">
            AI Contextual Comparison
            {data ? ` (${data.results.length} of ${data.total_candidates} candidates)` : ""}
          </h3>
          <p className="card-subtitle">
            Runs Gemini contextual comparison across candidate cross-document
            matches.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          onClick={runComparison}
          disabled={loading}
        >
          {data ? <RefreshCw size={14} /> : <Sparkles size={14} />}
          {loading
            ? "Comparing with AI..."
            : data
            ? "Re-run AI Comparison"
            : "Run AI Comparison"}
        </Button>
      </div>

      {!loading && !error && !data && (
        <div className="card">
          <EmptyState
            icon={Sparkles}
            title="AI Contextual Comparison Ready"
            description="Click 'Run AI Comparison' to analyze cross-document candidate pairs with Gemini and review suggested observation relationships."
            action={
              <Button variant="primary" onClick={runComparison}>
                <Sparkles size={15} />
                Run AI Comparison
              </Button>
            }
          />
        </div>
      )}

      {loading && (
        <LoadingSpinner label="Analyzing cross-document candidates with Gemini..." />
      )}

      {!loading && error && (
        <ErrorMessage
          title="AI comparison failed"
          message={error}
          onRetry={runComparison}
        />
      )}

      {!loading && !error && data && data.results.length === 0 && (
        <div className="card">
          <EmptyState
            icon={Sparkles}
            title="No related AI comparison results"
            description={
              data.total_candidates === 0
                ? "No cross-document candidate pairs were found for this patient yet."
                : "Candidate pairs were evaluated as unrelated or did not require contextual comparison."
            }
          />
        </div>
      )}

      {!loading && !error && data && data.results.length > 0 && (
        <div className="intelligence-grid">
          {data.results.map((item, idx) => {
            const relMeta = RELATIONSHIP_META[item.relationship] || {
              label: item.relationship,
              tone: "neutral",
            };

            return (
              <article
                key={`${item.first_fact?.fact_id}-${item.second_fact?.fact_id}-${idx}`}
                className="match-card"
              >
                <div className="match-card-header">
                  <div className="fact-badges-row">
                    <StatusBadge label={relMeta.label} tone={relMeta.tone} />
                    {item.requires_human_review !== false && (
                      <StatusBadge
                        label="Suggestion · Requires Human Review"
                        tone="warning"
                      />
                    )}
                  </div>
                  {typeof item.similarity_score === "number" && (
                    <span className="similarity-pill">
                      Similarity {(item.similarity_score * 100).toFixed(1)}%
                    </span>
                  )}
                </div>

                <div className="match-explanation">
                  <strong>AI Explanation:</strong> {item.explanation}
                </div>

                <div className="compared-facts-pair">
                  {item.first_fact && (
                    <ComparisonFactPane
                      label="First Fact"
                      fact={item.first_fact}
                      documentName={
                        documentMap[item.first_fact.document_id]?.filename
                      }
                    />
                  )}
                  {item.second_fact && (
                    <ComparisonFactPane
                      label="Second Fact"
                      fact={item.second_fact}
                      documentName={
                        documentMap[item.second_fact.document_id]?.filename
                      }
                    />
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
