import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, GitCompare, Sparkles } from "lucide-react";
import CrossDocumentView from "../components/intelligence/CrossDocumentView";
import AIComparisonView from "../components/intelligence/AIComparisonView";
import NoPatientSelected from "../components/common/NoPatientSelected";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import Button from "../components/common/Button";
import { usePatientContext } from "../context/PatientContext";

export default function CrossDocumentReview({ defaultTab = "matches" }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState(defaultTab);
  const {
    selectedPatientId,
    selectedPatient,
    loadingPatients,
    patientsError,
    refreshPatients,
  } = usePatientContext();

  if (loadingPatients) {
    return <LoadingSpinner label="Loading patient context..." />;
  }

  if (patientsError) {
    return (
      <ErrorMessage
        title="Unable to load patient context"
        message={patientsError}
        onRetry={refreshPatients}
      />
    );
  }

  if (!selectedPatientId || !selectedPatient) {
    return (
      <NoPatientSelected
        title="Select a patient for cross-document intelligence"
        description="Cross-document semantic matching and AI contextual comparison operate across a patient's uploaded documents."
      />
    );
  }

  return (
    <div className="page-stack">
      <div className="workspace-banner">
        <div className="workspace-header-row">
          <div>
            <h2 className="card-title">
              Cross-Document Intelligence — {selectedPatient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {selectedPatient.patient_reference} · Semantic candidate detection
              &amp; Gemini contextual comparison
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/admin/patients/${selectedPatientId}?tab=facts`)}
          >
            Open Fact Review
            <ArrowRight size={14} />
          </Button>
        </div>

        <nav className="tabs-bar" aria-label="Cross-document modes">
          <button
            type="button"
            className={`tab-btn ${activeTab === "matches" ? "active" : ""}`}
            onClick={() => setActiveTab("matches")}
          >
            <GitCompare size={15} />
            <span>Semantic Candidate Matches</span>
          </button>
          <button
            type="button"
            className={`tab-btn ${activeTab === "ai" ? "active" : ""}`}
            onClick={() => setActiveTab("ai")}
          >
            <Sparkles size={15} />
            <span>AI Contextual Comparison</span>
          </button>
        </nav>
      </div>

      {activeTab === "matches" ? (
        <CrossDocumentView patientId={selectedPatientId} />
      ) : (
        <AIComparisonView patientId={selectedPatientId} />
      )}
    </div>
  );
}
