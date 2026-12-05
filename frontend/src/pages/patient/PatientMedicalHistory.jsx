import { useCallback, useEffect, useMemo, useState } from "react";
import { HeartPulse, LayoutGrid, List, ShieldCheck } from "lucide-react";
import ClinicalFactCard from "../../components/clinical/ClinicalFactCard";
import ClinicalFactTable from "../../components/clinical/ClinicalFactTable";
import SearchBar from "../../components/common/SearchBar";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import PatientIdentityGate from "../../components/patient/PatientIdentityGate";
import { getPatientDocuments } from "../../api/documentApi";
import { getPatientFacts } from "../../api/clinicalFactApi";
import { FACT_TYPE_META } from "../../utils/formatters";

function PatientMedicalHistoryContent({ patient, patientId }) {
  const [facts, setFacts] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [typeFilter, setTypeFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("cards");

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [factList, docList] = await Promise.all([
        getPatientFacts(patientId),
        getPatientDocuments(patientId),
      ]);
      setFacts(factList.filter((f) => f.verification_status === "verified"));
      setDocuments(docList);
    } catch (err) {
      setError(err.friendlyMessage || "Unable to load your medical history.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const documentMap = useMemo(() => {
    const map = {};
    for (const doc of documents) {
      map[doc.id] = doc;
    }
    return map;
  }, [documents]);

  const filteredFacts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return facts.filter((f) => {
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
  }, [facts, typeFilter, searchQuery, documentMap]);

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              My Verified Medical History — {patient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {patient.patient_reference} · Confirmed diagnoses, medications,
              lab results, procedures &amp; observations
            </p>
          </div>
          <span className="badge badge-success">
            {facts.length} Verified Record(s)
          </span>
        </div>
      </div>

      <div className="alert alert-info">
        <ShieldCheck size={18} className="alert-icon" />
        <div className="alert-content">
          <strong>Verified Records Only:</strong> This read-only view displays
          only clinical facts confirmed by human verification, together with
          their source documents and quoted evidence.
        </div>
      </div>

      <div className="page-toolbar">
        <div className="toolbar-group">
          <select
            className="form-select"
            style={{ width: "auto", minWidth: 180 }}
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            aria-label="Filter medical history by category"
          >
            <option value="all">All Categories</option>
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
            placeholder="Search diagnoses, medications, labs..."
            ariaLabel="Search medical history"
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

      {loading && <LoadingSpinner label="Loading your verified medical history..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load medical history"
          message={error}
          onRetry={loadHistory}
        />
      )}

      {!loading && !error && facts.length === 0 && (
        <div className="card">
          <EmptyState
            icon={HeartPulse}
            title="No verified medical history yet"
            description="Your verified diagnoses, medications, laboratory results, and procedures will appear here once reviewed and confirmed."
          />
        </div>
      )}

      {!loading &&
        !error &&
        facts.length > 0 &&
        filteredFacts.length === 0 && (
          <div className="card">
            <EmptyState
              icon={HeartPulse}
              title="No matching records"
              description="Try clearing your search term or selecting a different category."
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
                readOnly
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
            readOnly
          />
        )}
    </div>
  );
}

export default function PatientMedicalHistory() {
  return (
    <PatientIdentityGate>
      {({ patient, patientId }) => (
        <PatientMedicalHistoryContent patient={patient} patientId={patientId} />
      )}
    </PatientIdentityGate>
  );
}
