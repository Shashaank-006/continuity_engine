import { useCallback, useEffect, useMemo, useState } from "react";
import { GitCompare, RefreshCw, AlertTriangle } from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import { getCrossDocumentReview } from "../../api/intelligenceApi";
import { getPatientDocuments } from "../../api/documentApi";
import {
  formatDate,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

const MATCH_TYPE_META = {
  possible_inconsistency: {
    label: "Potential inconsistency",
    tone: "danger",
  },
  change_over_time: {
    label: "Possible change over time",
    tone: "info",
  },
  needs_review: {
    label: "Requires review",
    tone: "warning",
  },
};

function ComparedFactBox({ title, fact, documentName }) {
  return (
    <div className="compared-fact-box">
      <div className="compared-fact-label">
        <span>
          {title} · {documentName || `Doc #${fact.document_id}`} (Page{" "}
          {fact.source_page})
        </span>
        <StatusBadge
          label={fact.verification_status}
          tone={getVerificationTone(fact.verification_status)}
        />
      </div>
      <div className="fact-badges-row">
        <span className="badge badge-neutral mono">F{fact.fact_id}</span>
        <StatusBadge label={getFactTypeLabel(fact.fact_type)} tone="teal" />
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

export default function CrossDocumentView({ patientId }) {
  const [data, setData] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReview = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const [reviewRes, docList] = await Promise.all([
        getCrossDocumentReview(patientId),
        getPatientDocuments(patientId),
      ]);
      setData(reviewRes);
      setDocuments(docList);
    } catch (err) {
      setError(
        err.friendlyMessage || "Failed to run cross-document semantic review."
      );
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadReview();
  }, [loadReview]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const d of documents) map[d.id] = d;
    return map;
  }, [documents]);

  return (
    <div className="page-stack">
      <div className="alert alert-warning">
        <AlertTriangle size={18} className="alert-icon" />
        <div className="alert-content">
          <strong>Candidate Findings Only:</strong> Semantic similarity matches
          are AI-generated candidates across separate documents — not confirmed
          medical contradictions. Always inspect the underlying source pages and
          verify facts with human review.
        </div>
      </div>

      <div className="page-toolbar">
        <div>
          <h3 className="card-title">
            Cross-Document Candidate Matches
            {data ? ` (${data.total_matches})` : ""}
          </h3>
          <p className="card-subtitle">
            Uses Sentence Transformers embeddings to compare facts of the same
            category across different patient documents.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadReview}
          disabled={loading}
        >
          <RefreshCw size={14} />
          Re-run Matching
        </Button>
      </div>

      {loading && (
        <LoadingSpinner label="Computing semantic similarity across documents..." />
      )}

      {!loading && error && (
        <ErrorMessage
          title="Cross-document review failed"
          message={error}
          onRetry={loadReview}
        />
      )}

      {!loading && !error && data && data.matches.length === 0 && (
        <div className="card">
          <EmptyState
            icon={GitCompare}
            title="No cross-document candidate matches found"
            description="More extracted clinical facts across at least two separate documents with differing recorded values may be needed before semantic cross-document comparisons appear."
          />
        </div>
      )}

      {!loading && !error && data && data.matches.length > 0 && (
        <div className="intelligence-grid">
          {data.matches.map((match, idx) => {
            const typeMeta = MATCH_TYPE_META[match.match_type] || {
              label: match.match_type,
              tone: "warning",
            };

            return (
              <article
                key={`${match.first_fact.fact_id}-${match.second_fact.fact_id}-${idx}`}
                className="match-card"
              >
                <div className="match-card-header">
                  <div className="fact-badges-row">
                    <StatusBadge
                      label={typeMeta.label}
                      tone={typeMeta.tone}
                    />
                    <StatusBadge label="Requires Human Review" tone="neutral" />
                  </div>
                  <span className="similarity-pill">
                    Similarity {(match.similarity_score * 100).toFixed(1)}%
                  </span>
                </div>

                <div className="match-explanation">{match.explanation}</div>

                <div className="compared-facts-pair">
                  <ComparedFactBox
                    title="First Fact"
                    fact={match.first_fact}
                    documentName={
                      documentMap[match.first_fact.document_id]?.filename
                    }
                  />
                  <ComparedFactBox
                    title="Second Fact"
                    fact={match.second_fact}
                    documentName={
                      documentMap[match.second_fact.document_id]?.filename
                    }
                  />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
