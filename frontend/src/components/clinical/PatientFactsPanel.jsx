import { useCallback, useEffect, useMemo, useState } from "react";
import { ClipboardCheck, LayoutGrid, List } from "lucide-react";
import ClinicalFactCard from "./ClinicalFactCard";
import ClinicalFactTable from "./ClinicalFactTable";
import FactReviewModal from "./FactReviewModal";
import FactCorrectionModal from "./FactCorrectionModal";
import SearchBar from "../common/SearchBar";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import { getPatientDocuments } from "../../api/documentApi";
import {
  correctFact,
  getPatientFacts,
  verifyFact,
} from "../../api/clinicalFactApi";
import { FACT_TYPE_META } from "../../utils/formatters";
import { useToast } from "../../context/ToastContext";

export default function PatientFactsPanel({ patientId, onDataChanged }) {
  const notify = useToast();
  const [facts, setFacts] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [statusFilter, setStatusFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("cards");

  // Review modal state
  const [reviewState, setReviewState] = useState({
    fact: null,
    action: "verified",
  });
  const [submittingReview, setSubmittingReview] = useState(false);

  // Correction modal state
  const [factToCorrect, setFactToCorrect] = useState(null);
  const [submittingCorrection, setSubmittingCorrection] = useState(false);

  const loadData = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const [factList, docList] = await Promise.all([
        getPatientFacts(patientId),
        getPatientDocuments(patientId),
      ]);
      setFacts(factList);
      setDocuments(docList);
    } catch (err) {
      setError(err.friendlyMessage || "Failed to load clinical facts.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const doc of documents) {
      map[doc.id] = doc;
    }
    return map;
  }, [documents]);

  const counts = useMemo(() => {
    const summary = { all: facts.length, pending: 0, verified: 0, rejected: 0 };
    for (const f of facts) {
      if (f.verification_status === "verified") summary.verified += 1;
      else if (f.verification_status === "rejected") summary.rejected += 1;
      else summary.pending += 1;
    }
    return summary;
  }, [facts]);

  const filteredFacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facts.filter((f) => {
      if (statusFilter !== "all" && f.verification_status !== statusFilter) {
        return false;
      }
      if (typeFilter !== "all" && f.fact_type !== typeFilter) {
        return false;
      }
      if (!q) return true;
      const docName = (documentMap[f.document_id]?.filename || "").toLowerCase();
      return (
        f.name.toLowerCase().includes(q) ||
        (f.value || "").toLowerCase().includes(q) ||
        f.evidence.toLowerCase().includes(q) ||
        docName.includes(q)
      );
    });
  }, [facts, statusFilter, typeFilter, searchQuery, documentMap]);

  const handleReviewSubmit = async (factId, payload) => {
    setSubmittingReview(true);
    try {
      const updated = await verifyFact(factId, payload);
      notify.success(
        `Fact F${updated.id} marked as ${updated.verification_status}.`
      );
      setReviewState({ fact: null, action: "verified" });
      await loadData();
      onDataChanged?.();
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleCorrectionSubmit = async (factId, payload) => {
    setSubmittingCorrection(true);
    try {
      const updated = await correctFact(factId, payload);
      notify.success(`Saved correction for Fact F${updated.id}.`);
      setFactToCorrect(null);
      await loadData();
      onDataChanged?.();
    } finally {
      setSubmittingCorrection(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="alert alert-info">
        <div className="alert-content">
          <strong>Human Verification Required:</strong> AI-extracted clinical
          facts start as <strong>Pending</strong>. Verify or reject facts
          against the quoted source evidence before relying on them in the
          verified timeline or patient briefing.
        </div>
      </div>

      <div className="page-toolbar">
        <div className="toolbar-group">
          <div className="filter-pill-group" role="tablist">
            {[
              { key: "all", label: `All (${counts.all})` },
              { key: "pending", label: `Pending (${counts.pending})` },
              { key: "verified", label: `Verified (${counts.verified})` },
              { key: "rejected", label: `Rejected (${counts.rejected})` },
            ].map((item) => (
              <button
                key={item.key}
                type="button"
                className={`filter-pill ${
                  statusFilter === item.key ? "active" : ""
                }`}
                onClick={() => setStatusFilter(item.key)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <select
            className="form-select"
            style={{ width: "auto", minWidth: 160 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter by clinical fact type"
          >
            <option value="all">All Fact Types</option>
            {Object.entries(FACT_TYPE_META).map(([key, meta]) => (
              <option key={key} value={key}>
                {meta.label}
              </option>
            ))}
          </select>
        </div>

        <div className="toolbar-group">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            placeholder="Filter facts or evidence..."
            ariaLabel="Filter clinical facts"
          />

          <div className="filter-pill-group" role="group" aria-label="View mode">
            <button
              type="button"
              className={`filter-pill ${viewMode === "cards" ? "active" : ""}`}
              onClick={() => setViewMode("cards")}
            >
              <LayoutGrid size={13} /> Cards
            </button>
            <button
              type="button"
              className={`filter-pill ${viewMode === "table" ? "active" : ""}`}
              onClick={() => setViewMode("table")}
            >
              <List size={13} /> Table
            </button>
          </div>
        </div>
      </div>

      {loading && <LoadingSpinner label="Loading clinical facts..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load clinical facts"
          message={error}
          onRetry={loadData}
        />
      )}

      {!loading && !error && facts.length === 0 && (
        <div className="card">
          <EmptyState
            icon={ClipboardCheck}
            title="No clinical facts extracted yet"
            description="Upload a medical document, run text extraction, and then run Extract Facts from the Documents tab."
          />
        </div>
      )}

      {!loading &&
        !error &&
        facts.length > 0 &&
        filteredFacts.length === 0 && (
          <div className="card">
            <EmptyState
              icon={ClipboardCheck}
              title="No matching clinical facts"
              description="Try clearing the search term or switching status and category filters."
            />
          </div>
        )}

      {!loading &&
        !error &&
        filteredFacts.length > 0 &&
        viewMode === "cards" && (
          <div className="facts-card-list">
            {filteredFacts.map((fact) => (
              <ClinicalFactCard
                key={fact.id}
                fact={fact}
                documentName={documentMap[fact.document_id]?.filename}
                onReview={(targetFact, action) =>
                  setReviewState({ fact: targetFact, action })
                }
                onCorrect={setFactToCorrect}
              />
            ))}
          </div>
        )}

      {!loading &&
        !error &&
        filteredFacts.length > 0 &&
        viewMode === "table" && (
          <ClinicalFactTable
            facts={filteredFacts}
            documentMap={documentMap}
            onReview={(targetFact, action) =>
              setReviewState({ fact: targetFact, action })
            }
            onCorrect={setFactToCorrect}
          />
        )}

      <FactReviewModal
        isOpen={Boolean(reviewState.fact)}
        onClose={() => setReviewState({ fact: null, action: "verified" })}
        fact={reviewState.fact}
        initialAction={reviewState.action}
        documentName={
          reviewState.fact
            ? documentMap[reviewState.fact.document_id]?.filename
            : ""
        }
        onSubmit={handleReviewSubmit}
        isSubmitting={submittingReview}
      />

      <FactCorrectionModal
        isOpen={Boolean(factToCorrect)}
        onClose={() => setFactToCorrect(null)}
        fact={factToCorrect}
        onSubmit={handleCorrectionSubmit}
        isSubmitting={submittingCorrection}
      />
    </div>
  );
}
