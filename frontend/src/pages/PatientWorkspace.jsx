import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  Edit2,
  FileText,
  ClipboardCheck,
  Clock,
  Sparkles,
  LayoutDashboard,
  GitCompare,
} from "lucide-react";
import Button from "../components/common/Button";
import StatusBadge from "../components/common/StatusBadge";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import PatientFormModal from "../components/patients/PatientFormModal";
import PatientDocumentsPanel from "../components/documents/PatientDocumentsPanel";
import PatientFactsPanel from "../components/clinical/PatientFactsPanel";
import TimelineView from "../components/timeline/TimelineView";
import PatientBriefingView from "../components/intelligence/PatientBriefingView";
import { getPatient, updatePatient } from "../api/patientApi";
import { getPatientDocuments } from "../api/documentApi";
import { getPatientFacts } from "../api/clinicalFactApi";
import { getPatientTimeline } from "../api/timelineApi";
import { usePatientContext } from "../context/PatientContext";
import { useToast } from "../context/ToastContext";
import {
  formatDate,
  formatDateTime,
  getDocumentStatusTone,
  getFactTypeLabel,
  getVerificationTone,
} from "../utils/formatters";

const TABS = [
  { key: "overview", label: "Overview", icon: LayoutDashboard },
  { key: "documents", label: "Documents", icon: FileText },
  { key: "facts", label: "Clinical Facts", icon: ClipboardCheck },
  { key: "timeline", label: "Timeline", icon: Clock },
  { key: "briefing", label: "AI Briefing", icon: Sparkles },
];

export default function PatientWorkspace() {
  const { patientId } = useParams();
  const numericPatientId = Number(patientId);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const notify = useToast();
  const { setSelectedPatientId, refreshPatients } = usePatientContext();

  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab = TABS.some((t) => t.key === requestedTab)
    ? requestedTab
    : "overview";

  const [patient, setPatient] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [facts, setFacts] = useState([]);
  const [verifiedTimeline, setVerifiedTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadWorkspaceSummary = useCallback(async () => {
    if (!numericPatientId || Number.isNaN(numericPatientId)) {
      setError("Invalid patient identifier.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [patientData, docList, factList, timelineList] = await Promise.all([
        getPatient(numericPatientId),
        getPatientDocuments(numericPatientId),
        getPatientFacts(numericPatientId),
        getPatientTimeline(numericPatientId, false),
      ]);
      setPatient(patientData);
      setDocuments(docList);
      setFacts(factList);
      setVerifiedTimeline(timelineList);
      setSelectedPatientId(patientData.id);
    } catch (err) {
      setError(err.friendlyMessage || "Failed to load patient workspace.");
    } finally {
      setLoading(false);
    }
  }, [numericPatientId, setSelectedPatientId]);

  useEffect(() => {
    loadWorkspaceSummary();
  }, [loadWorkspaceSummary]);

  const setTab = (tabKey) => {
    setSearchParams({ tab: tabKey });
  };

  const stats = useMemo(() => {
    const pending = facts.filter(
      (f) => f.verification_status === "pending"
    ).length;
    const verified = facts.filter(
      (f) => f.verification_status === "verified"
    ).length;
    const rejected = facts.filter(
      (f) => f.verification_status === "rejected"
    ).length;
    return {
      documents: documents.length,
      extractedDocs: documents.filter((d) => d.status === "extracted").length,
      facts: facts.length,
      pending,
      verified,
      rejected,
    };
  }, [documents, facts]);

  const handleEditSubmit = async (payload) => {
    setSavingEdit(true);
    try {
      const updated = await updatePatient(numericPatientId, payload);
      setPatient(updated);
      notify.success("Patient details updated.");
      setEditOpen(false);
      await refreshPatients();
    } finally {
      setSavingEdit(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading patient workspace..." />;
  }

  if (error || !patient) {
    return (
      <div className="page-stack">
        <div>
          <Button variant="secondary" size="sm" onClick={() => navigate("/admin/patients")}>
            <ArrowLeft size={14} />
            Back to Patients
          </Button>
        </div>
        <ErrorMessage
          title="Patient Workspace Unavailable"
          message={error || "Patient record not found."}
          onRetry={loadWorkspaceSummary}
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="workspace-banner">
        <div className="workspace-header-row">
          <div>
            <div className="workspace-patient-title">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/admin/patients")}
                aria-label="Back to patients list"
              >
                <ArrowLeft size={15} />
              </Button>
              <div>
                <h2 className="workspace-patient-name">
                  {patient.display_name}
                </h2>
                <div className="workspace-meta-row">
                  <span className="badge badge-neutral mono">
                    {patient.patient_reference}
                  </span>
                  <span className="text-muted mono">ID #{patient.id}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                  >
                    <Edit2 size={13} />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setSelectedPatientId(patient.id);
                      navigate("/admin/intelligence");
                    }}
                  >
                    <GitCompare size={13} />
                    Cross-Document Intelligence
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="workspace-stat-pills">
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.documents}</span>
              <span className="stat-pill-label">Documents</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.facts}</span>
              <span className="stat-pill-label">Extracted Facts</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.pending}</span>
              <span className="stat-pill-label">Pending Review</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.verified}</span>
              <span className="stat-pill-label">Verified Facts</span>
            </div>
          </div>
        </div>

        <nav className="tabs-bar" aria-label="Patient workspace sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const count =
              tab.key === "documents"
                ? stats.documents
                : tab.key === "facts"
                ? stats.facts
                : null;
            return (
              <button
                key={tab.key}
                type="button"
                className={`tab-btn ${activeTab === tab.key ? "active" : ""}`}
                onClick={() => setTab(tab.key)}
              >
                <Icon size={15} />
                <span>{tab.label}</span>
                {count !== null && <span className="tab-count">{count}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      {activeTab === "overview" && (
        <div className="page-stack">
          <div className="overview-two-col">
            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Uploaded Documents Preview</h3>
                  <p className="card-subtitle">
                    {stats.extractedDocs} of {stats.documents} document(s) have
                    extracted text
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTab("documents")}
                >
                  Manage Documents
                </Button>
              </div>
              <div className="card-body">
                {documents.length === 0 ? (
                  <p className="text-muted">
                    No documents uploaded for this patient yet.
                  </p>
                ) : (
                  <div className="activity-list">
                    {documents.slice(0, 4).map((doc) => (
                      <div
                        key={doc.id}
                        className="activity-row"
                        style={{ paddingLeft: 0, paddingRight: 0 }}
                      >
                        <div>
                          <div className="doc-filename">{doc.filename}</div>
                          <div className="doc-meta-line">
                            Uploaded {formatDateTime(doc.created_at)}
                          </div>
                        </div>
                        <StatusBadge
                          label={doc.status}
                          tone={getDocumentStatusTone(doc.status)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Verification Statistics</h3>
                  <p className="card-subtitle">
                    Review status across all extracted clinical facts
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTab("facts")}
                >
                  Review Facts
                </Button>
              </div>
              <div className="card-body">
                <div className="verification-bar">
                  <div
                    className="verification-segment-verified"
                    style={{
                      width: `${
                        stats.facts ? (stats.verified / stats.facts) * 100 : 0
                      }%`,
                    }}
                  />
                  <div
                    className="verification-segment-pending"
                    style={{
                      width: `${
                        stats.facts ? (stats.pending / stats.facts) * 100 : 0
                      }%`,
                    }}
                  />
                  <div
                    className="verification-segment-rejected"
                    style={{
                      width: `${
                        stats.facts ? (stats.rejected / stats.facts) * 100 : 0
                      }%`,
                    }}
                  />
                </div>
                <div className="verification-legend">
                  <span className="legend-item">
                    Verified: <strong>{stats.verified}</strong>
                  </span>
                  <span className="legend-item">
                    Pending: <strong>{stats.pending}</strong>
                  </span>
                  <span className="legend-item">
                    Rejected: <strong>{stats.rejected}</strong>
                  </span>
                </div>
              </div>
            </section>
          </div>

          <div className="overview-two-col">
            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">Verified Timeline Preview</h3>
                  <p className="card-subtitle">
                    Chronological events confirmed by human review
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setTab("timeline")}
                >
                  Full Timeline
                </Button>
              </div>
              <div className="card-body">
                {verifiedTimeline.length === 0 ? (
                  <p className="text-muted">
                    No verified facts in the timeline yet. Verify extracted
                    facts in the Clinical Facts tab.
                  </p>
                ) : (
                  <div className="activity-list">
                    {verifiedTimeline.slice(0, 5).map((item) => (
                      <div
                        key={item.id}
                        className="activity-row"
                        style={{ paddingLeft: 0, paddingRight: 0 }}
                      >
                        <div>
                          <div className="activity-title">
                            {item.name}
                            {item.value ? ` — ${item.value}` : ""}
                          </div>
                          <div className="activity-sub">
                            {getFactTypeLabel(item.fact_type)} ·{" "}
                            {formatDate(item.event_date)}
                          </div>
                        </div>
                        <StatusBadge
                          label={item.verification_status}
                          tone={getVerificationTone(item.verification_status)}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            <section className="card">
              <div className="card-header">
                <div>
                  <h3 className="card-title">AI Patient Briefing Preview</h3>
                  <p className="card-subtitle">
                    Synthesized from verified clinical facts with source
                    citations
                  </p>
                </div>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setTab("briefing")}
                  disabled={stats.verified === 0}
                >
                  <Sparkles size={14} />
                  Open Briefing
                </Button>
              </div>
              <div className="card-body">
                {stats.verified === 0 ? (
                  <p className="text-muted">
                    At least one verified clinical fact is required before an AI
                    Patient Briefing can be generated. Currently {stats.pending}{" "}
                    fact(s) are pending human review.
                  </p>
                ) : (
                  <p className="text-secondary">
                    <strong>{stats.verified} verified clinical fact(s)</strong>{" "}
                    are ready to be synthesized into a chronological AI Patient
                    Briefing with [F#] source references. Open the{" "}
                    <strong>AI Briefing</strong> tab to generate and inspect the
                    briefing.
                  </p>
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {activeTab === "documents" && (
        <PatientDocumentsPanel
          patientId={numericPatientId}
          onDataChanged={loadWorkspaceSummary}
          onNavigateToFacts={() => setTab("facts")}
        />
      )}

      {activeTab === "facts" && (
        <PatientFactsPanel
          patientId={numericPatientId}
          onDataChanged={loadWorkspaceSummary}
        />
      )}

      {activeTab === "timeline" && (
        <TimelineView patientId={numericPatientId} />
      )}

      {activeTab === "briefing" && (
        <PatientBriefingView
          patientId={numericPatientId}
          onGoToFacts={() => setTab("facts")}
        />
      )}

      <PatientFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        initialPatient={patient}
        isSubmitting={savingEdit}
      />
    </div>
  );
}
