import { useCallback, useEffect, useMemo, useState } from "react";
import { Sparkles, RefreshCw, FileCheck2, ShieldCheck } from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import { getPatientBriefing } from "../../api/intelligenceApi";
import { getPatientDocuments } from "../../api/documentApi";
import {
  FACT_TYPE_META,
  formatDate,
  getFactTypeLabel,
} from "../../utils/formatters";

function renderLineWithCitations(line, onSelectFactId) {
  const parts = line.split(/(\[F\d+\])/g);
  return parts.map((part, i) => {
    const match = part.match(/^\[F(\d+)\]$/);
    if (!match) return <span key={i}>{part}</span>;
    const factId = Number(match[1]);
    return (
      <button
        key={i}
        type="button"
        className="citation-chip"
        onClick={() => onSelectFactId(factId)}
        title={`Jump to verified source Fact F${factId}`}
      >
        {part}
      </button>
    );
  });
}

export default function PatientBriefingView({
  patientId,
  onGoToFacts,
  readOnly = false,
}) {
  const [briefing, setBriefing] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notEnoughFacts, setNotEnoughFacts] = useState(false);
  const [highlightedFactId, setHighlightedFactId] = useState(null);

  const loadBriefing = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    setNotEnoughFacts(false);
    try {
      const [briefingData, docList] = await Promise.all([
        getPatientBriefing(patientId),
        getPatientDocuments(patientId),
      ]);
      setBriefing(briefingData);
      setDocuments(docList);
    } catch (err) {
      if (err?.response?.status === 404) {
        setBriefing(null);
        setNotEnoughFacts(true);
      } else {
        setError(
          err.friendlyMessage || "Failed to generate AI patient briefing."
        );
      }
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    setHighlightedFactId(null);
    loadBriefing();
  }, [loadBriefing]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const d of documents) map[d.id] = d;
    return map;
  }, [documents]);

  const handleCitationClick = (factId) => {
    setHighlightedFactId(factId);
    const el = document.getElementById(`briefing-source-${factId}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div className="page-stack">
      <div className="alert alert-info">
        <ShieldCheck size={18} className="alert-icon" />
        <div className="alert-content">
          <strong>Verified-Evidence Briefing:</strong> This chronological
          briefing is generated strictly from{" "}
          <strong>human-verified clinical facts</strong>. It summarizes
          documented records and does not provide medical diagnoses or
          treatment recommendations.
        </div>
      </div>

      <div className="page-toolbar">
        <div>
          <h3 className="card-title">AI Chronological Patient Briefing</h3>
          <p className="card-subtitle">
            Every statement cites its supporting verified fact ID ([F#]) linked
            to the source document and page.
          </p>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={loadBriefing}
          disabled={loading}
        >
          <RefreshCw size={14} />
          {loading ? "Generating..." : "Regenerate Briefing"}
        </Button>
      </div>

      {loading && (
        <LoadingSpinner label="Generating chronological briefing from verified clinical facts..." />
      )}

      {!loading && notEnoughFacts && (
        <div className="card">
          <EmptyState
            icon={FileCheck2}
            title="No verified clinical facts available yet"
            description={
              readOnly
                ? "Your AI Patient Briefing is built strictly from human-verified clinical facts and will become available once your care team verifies records."
                : "AI Patient Briefings are built exclusively from human-verified clinical facts. Verify one or more extracted facts for this patient first."
            }
            action={
              !readOnly &&
              onGoToFacts && (
                <Button variant="primary" onClick={onGoToFacts}>
                  Review Clinical Facts
                </Button>
              )
            }
          />
        </div>
      )}

      {!loading && !notEnoughFacts && error && (
        <ErrorMessage
          title="Could not generate briefing"
          message={error}
          onRetry={loadBriefing}
        />
      )}

      {!loading && !notEnoughFacts && !error && briefing && (
        <div className="briefing-layout">
          <section className="card">
            <div className="card-header">
              <div className="toolbar-group">
                <Sparkles size={16} color="#0f766e" />
                <h3 className="card-title">Reconstructed Patient Summary</h3>
              </div>
              <span className="badge badge-success">
                {briefing.total_facts_used} Verified Fact(s) Used
              </span>
            </div>
            <div className="card-body">
              <div className="briefing-content">
                {briefing.summary.split(/\n{2,}/).map((paragraph, idx) => (
                  <p key={idx} className="briefing-paragraph">
                    {renderLineWithCitations(paragraph, handleCitationClick)}
                  </p>
                ))}
              </div>
            </div>
          </section>

          <aside className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">
                  Verified Source References ({briefing.sources.length})
                </h3>
                <p className="card-subtitle">
                  Click any citation chip (e.g. [F1]) to highlight its source.
                </p>
              </div>
            </div>
            <div className="card-body">
              <div className="briefing-sources-list">
                {briefing.sources.map((src) => {
                  const typeTone =
                    FACT_TYPE_META[src.fact_type]?.tone || "neutral";
                  const isHighlighted = highlightedFactId === src.fact_id;
                  return (
                    <div
                      key={src.fact_id}
                      id={`briefing-source-${src.fact_id}`}
                      className={`briefing-source-card ${
                        isHighlighted ? "highlighted" : ""
                      }`.trim()}
                    >
                      <div className="fact-badges-row">
                        <span className="badge badge-teal mono">
                          F{src.fact_id}
                        </span>
                        <StatusBadge
                          label={getFactTypeLabel(src.fact_type)}
                          tone={typeTone}
                        />
                        <span className="doc-meta-line">
                          {formatDate(src.event_date)}
                        </span>
                      </div>
                      <div className="compared-fact-name">
                        {src.name}
                        {src.value ? ` — ${src.value}` : ""}
                      </div>
                      <div className="doc-meta-line">
                        {documentMap[src.document_id]?.filename ||
                          `Document #${src.document_id}`}{" "}
                        · Page {src.source_page}
                      </div>
                      <div className="compared-fact-evidence">
                        “{src.evidence}”
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
