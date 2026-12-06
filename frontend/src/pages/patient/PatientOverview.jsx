import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  FileText,
  Info,
  Sparkles,
  User,
} from "lucide-react";
import Button from "../../components/common/Button";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import PatientIdentityGate from "../../components/patient/PatientIdentityGate";
import LanguagePreferenceCard from "../../components/patient/LanguagePreferenceCard";
import { getPatientDocuments } from "../../api/documentApi";
import { getPatientFacts } from "../../api/clinicalFactApi";
import { getPatientTimeline } from "../../api/timelineApi";
import {
  FACT_TYPE_META,
  formatDate,
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  getDocumentStatusTone,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

function PatientOverviewContent({ patient, patientId, onPatientUpdated }) {
  const navigate = useNavigate();

  const [documents, setDocuments] = useState([]);
  const [facts, setFacts] = useState([]);
  const [timeline, setTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadHealthOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [docList, factList, timelineList] = await Promise.all([
        getPatientDocuments(patientId),
        getPatientFacts(patientId),
        getPatientTimeline(patientId, false),
      ]);
      setDocuments(docList);
      setFacts(factList);
      setTimeline(timelineList);
    } catch (err) {
      setError(
        err.friendlyMessage || "Unable to load your medical overview."
      );
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadHealthOverview();
  }, [loadHealthOverview]);

  const verifiedFacts = useMemo(
    () => facts.filter((f) => f.verification_status === "verified"),
    [facts]
  );

  const categoryCounts = useMemo(() => {
    const counts = {};
    for (const f of verifiedFacts) {
      counts[f.fact_type] = (counts[f.fact_type] || 0) + 1;
    }
    return counts;
  }, [verifiedFacts]);

  if (loading) {
    return <LoadingSpinner label="Loading your health overview..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Health Overview Unavailable"
        message={error}
        onRetry={loadHealthOverview}
      />
    );
  }

  const recentDocuments = [...documents]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 5);
  const recentEvents = timeline.slice(0, 5);
  const extractedCount = documents.filter((d) => d.status === "extracted").length;

  return (
    <div className="page-stack">
      <div className="alert alert-info">
        <Info size={18} className="alert-icon" />
        <div className="alert-content">
          <strong>Read-Only Patient Portal (Demo):</strong> Viewing records for{" "}
          <strong>{patient.display_name}</strong> (
          <span className="mono">{patient.patient_reference}</span>). Frontend
          role selection is for demonstration only and does not replace backend
          authentication.
        </div>
      </div>

      <section className="kpi-grid" aria-label="Personal health summary">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Patient Reference</span>
            <div className="kpi-icon">
              <User size={18} />
            </div>
          </div>
          <div className="kpi-value" style={{ fontSize: 20 }}>
            {patient.patient_reference}
          </div>
          <div className="kpi-meta">{patient.display_name}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Available Documents</span>
            <div className="kpi-icon info">
              <FileText size={18} />
            </div>
          </div>
          <div className="kpi-value">{documents.length}</div>
          <div className="kpi-meta">
            {extractedCount} document(s) processed
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Verified Clinical Facts</span>
            <div className="kpi-icon">
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className="kpi-value">{verifiedFacts.length}</div>
          <div className="kpi-meta">Confirmed by clinical review</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Clinical Timeline Events</span>
            <div className="kpi-icon">
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-value">{timeline.length}</div>
          <div className="kpi-meta">Chronological verified entries</div>
        </div>
      </section>

      <LanguagePreferenceCard
        patient={patient}
        patientId={patientId}
        onLanguageUpdated={onPatientUpdated}
      />

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Verified Medical History Summary</h3>
            <p className="card-subtitle">
              Breakdown of confirmed diagnoses, medications, lab results,
              procedures, and observations in your record.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate("/patient/medical-history")}
          >
            Explore History
            <ArrowRight size={14} />
          </Button>
        </div>
        <div className="card-body">
          {verifiedFacts.length === 0 ? (
            <p className="text-muted">
              No clinical facts have been verified for your profile yet.
            </p>
          ) : (
            <div className="fact-badges-row">
              {Object.entries(FACT_TYPE_META).map(([key, meta]) => {
                const count = categoryCounts[key] || 0;
                if (count === 0) return null;
                return (
                  <StatusBadge
                    key={key}
                    label={`${meta.label}: ${count}`}
                    tone={meta.tone}
                  />
                );
              })}
            </div>
          )}
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Medical Documents</h3>
              <p className="card-subtitle">
                Prescriptions, lab reports, and uploaded records
              </p>
            </div>
            <Link to="/patient/documents" className="btn btn-ghost btn-sm">
              View All
            </Link>
          </div>
          {recentDocuments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No documents available"
              description="Uploaded medical documents associated with your patient profile will appear here."
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Status</th>
                    <th>Uploaded</th>
                  </tr>
                </thead>
                <tbody>
                  {recentDocuments.map((doc) => (
                    <tr key={doc.id}>
                      <td>
                        <div className="doc-filename">{doc.filename}</div>
                        <div className="doc-meta-line">
                          {formatFileTypeLabel(doc.content_type, doc.filename)} ·{" "}
                          {formatFileSize(doc.file_size)}
                        </div>
                      </td>
                      <td>
                        <StatusBadge
                          label={doc.status}
                          tone={getDocumentStatusTone(doc.status)}
                        />
                      </td>
                      <td className="text-muted">
                        {formatDateTime(doc.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="dashboard-stack">
          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">Recent Clinical Events</h3>
                <p className="card-subtitle">
                  Verified records ordered chronologically
                </p>
              </div>
              <Link to="/patient/timeline" className="btn btn-ghost btn-sm">
                Full Timeline
              </Link>
            </div>
            {recentEvents.length === 0 ? (
              <EmptyState
                icon={Clock}
                title="No verified clinical events yet"
                description="Verified diagnoses, medications, and lab results will appear here."
              />
            ) : (
              <div className="activity-list">
                {recentEvents.map((item) => (
                  <div key={item.id} className="activity-row">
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
          </section>

          <section className="card">
            <div className="card-header">
              <div>
                <h3 className="card-title">My AI Patient Briefing</h3>
                <p className="card-subtitle">
                  Summary of your verified medical history with source references
                </p>
              </div>
              <Button
                variant="primary"
                size="sm"
                onClick={() => navigate("/patient/briefing")}
                disabled={verifiedFacts.length === 0}
              >
                <Sparkles size={14} />
                Read Briefing
              </Button>
            </div>
            <div className="card-body">
              {verifiedFacts.length === 0 ? (
                <p className="text-muted">
                  Your AI Patient Briefing will become available once at least
                  one clinical record has been verified.
                </p>
              ) : (
                <p className="text-secondary">
                  <strong>{verifiedFacts.length} verified record(s)</strong> are
                  available in your chronological AI Patient Briefing with
                  linked document citations.
                </p>
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}

export default function PatientOverview() {
  return (
    <PatientIdentityGate>
      {({ patient, patientId, onPatientUpdated }) => (
        <PatientOverviewContent
          patient={patient}
          patientId={patientId}
          onPatientUpdated={onPatientUpdated}
        />
      )}
    </PatientIdentityGate>
  );
}
