import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Users,
  FileText,
  ClipboardList,
  Clock,
  ScanText,
  CheckCircle2,
  Upload,
  RefreshCw,
  UserPlus,
} from "lucide-react";
import Button from "../components/common/Button";
import StatusBadge from "../components/common/StatusBadge";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import { getPatients } from "../api/patientApi";
import { getPatientDocuments } from "../api/documentApi";
import { getPatientFacts } from "../api/clinicalFactApi";
import {
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  getDocumentStatusTone,
} from "../utils/formatters";

export default function Dashboard() {
  const navigate = useNavigate();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [patients, setPatients] = useState([]);
  const [documents, setDocuments] = useState([]);
  const [facts, setFacts] = useState([]);
  const [partialWarning, setPartialWarning] = useState("");

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError("");
    setPartialWarning("");
    try {
      const patientList = await getPatients();
      setPatients(patientList);

      if (patientList.length === 0) {
        setDocuments([]);
        setFacts([]);
        setLoading(false);
        return;
      }

      const docResults = await Promise.allSettled(
        patientList.map((p) => getPatientDocuments(p.id))
      );
      const factResults = await Promise.allSettled(
        patientList.map((p) => getPatientFacts(p.id))
      );

      let failedCount = 0;
      const allDocs = [];
      docResults.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          const patient = patientList[idx];
          res.value.forEach((doc) => {
            allDocs.push({ ...doc, patient });
          });
        } else {
          failedCount += 1;
        }
      });

      const allFacts = [];
      factResults.forEach((res, idx) => {
        if (res.status === "fulfilled") {
          const patient = patientList[idx];
          res.value.forEach((fact) => {
            allFacts.push({ ...fact, patient });
          });
        } else {
          failedCount += 1;
        }
      });

      if (failedCount > 0) {
        setPartialWarning(
          `Some patient records (${failedCount}) could not be aggregated completely.`
        );
      }

      setDocuments(allDocs);
      setFacts(allFacts);
    } catch (err) {
      setError(err.friendlyMessage || "Unable to load overview statistics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadOverview();
  }, [loadOverview]);

  if (loading) {
    return <LoadingSpinner label="Aggregating clinical records overview..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Overview Unavailable"
        message={error}
        onRetry={loadOverview}
      />
    );
  }

  const totalPatients = patients.length;
  const totalDocuments = documents.length;
  const totalFacts = facts.length;
  const pendingFacts = facts.filter(
    (f) => f.verification_status === "pending"
  ).length;
  const verifiedFacts = facts.filter(
    (f) => f.verification_status === "verified"
  ).length;
  const rejectedFacts = facts.filter(
    (f) => f.verification_status === "rejected"
  ).length;

  const recentDocuments = [...documents]
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
    .slice(0, 8);

  const activityEvents = [];
  documents.forEach((doc) => {
    if (doc.created_at) {
      activityEvents.push({
        id: `doc-upload-${doc.id}`,
        timestamp: doc.created_at,
        kind: "upload",
        title: `Uploaded "${doc.filename}"`,
        subtitle: `${doc.patient?.display_name || `Patient #${doc.patient_id}`} · ${formatFileSize(doc.file_size)}`,
        patientId: doc.patient_id,
      });
    }
    if (doc.processed_at) {
      activityEvents.push({
        id: `doc-proc-${doc.id}`,
        timestamp: doc.processed_at,
        kind: "extract",
        title: `Text extracted (${doc.extraction_method || "OCR"}) — "${doc.filename}"`,
        subtitle: `${doc.patient?.display_name || `Patient #${doc.patient_id}`} · ${doc.page_count ?? 1} page(s)`,
        patientId: doc.patient_id,
      });
    }
  });

  facts.forEach((fact) => {
    if (fact.reviewed_at) {
      activityEvents.push({
        id: `fact-rev-${fact.id}`,
        timestamp: fact.reviewed_at,
        kind: "review",
        title: `Fact F${fact.id} (${fact.name}) marked ${fact.verification_status}`,
        subtitle: fact.patient?.display_name || `Patient #${fact.patient_id}`,
        patientId: fact.patient_id,
      });
    }
  });

  const recentActivity = activityEvents
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
    .slice(0, 8);

  const verifiedPct = totalFacts ? (verifiedFacts / totalFacts) * 100 : 0;
  const pendingPct = totalFacts ? (pendingFacts / totalFacts) * 100 : 0;
  const rejectedPct = totalFacts ? (rejectedFacts / totalFacts) * 100 : 0;

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <div>
          <h2 className="card-title">Hospital Clinical Record Overview</h2>
          <p className="card-subtitle">
            Live metrics aggregated across patient records, uploaded documents,
            and human-verified clinical facts.
          </p>
        </div>

        <div className="toolbar-group">
          <Button variant="secondary" size="sm" onClick={loadOverview}>
            <RefreshCw size={14} />
            Refresh
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => navigate("/admin/add-patient")}
          >
            <UserPlus size={14} />
            Add / Open Patient
          </Button>
        </div>
      </div>

      {partialWarning && (
        <div className="alert alert-warning">
          <div className="alert-content">{partialWarning}</div>
        </div>
      )}

      <section className="kpi-grid" aria-label="Key metrics">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total Patients</span>
            <div className="kpi-icon">
              <Users size={18} />
            </div>
          </div>
          <div className="kpi-value">{totalPatients}</div>
          <div className="kpi-meta">Registered patient workspaces</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Uploaded Documents</span>
            <div className="kpi-icon info">
              <FileText size={18} />
            </div>
          </div>
          <div className="kpi-value">{totalDocuments}</div>
          <div className="kpi-meta">
            {documents.filter((d) => d.status === "extracted").length} text
            extracted
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Extracted Clinical Facts</span>
            <div className="kpi-icon">
              <ClipboardList size={18} />
            </div>
          </div>
          <div className="kpi-value">{totalFacts}</div>
          <div className="kpi-meta">{verifiedFacts} human verified</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Pending Facts for Review</span>
            <div className="kpi-icon warning">
              <Clock size={18} />
            </div>
          </div>
          <div className="kpi-value">{pendingFacts}</div>
          <div className="kpi-meta">Awaiting clinical verification</div>
        </div>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h3 className="card-title">Verification Pipeline Coverage</h3>
            <p className="card-subtitle">
              Clinical facts require human verification before entering verified
              timelines and AI patient briefings.
            </p>
          </div>
          <span className="badge badge-neutral">
            {totalFacts} total fact(s)
          </span>
        </div>
        <div className="card-body">
          <div className="verification-bar" aria-label="Verification breakdown">
            <div
              className="verification-segment-verified"
              style={{ width: `${verifiedPct}%` }}
            />
            <div
              className="verification-segment-pending"
              style={{ width: `${pendingPct}%` }}
            />
            <div
              className="verification-segment-rejected"
              style={{ width: `${rejectedPct}%` }}
            />
          </div>
          <div className="verification-legend">
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ backgroundColor: "#16a34a" }}
              />
              Verified: {verifiedFacts}
            </span>
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ backgroundColor: "#d97706" }}
              />
              Pending Review: {pendingFacts}
            </span>
            <span className="legend-item">
              <span
                className="legend-swatch"
                style={{ backgroundColor: "#dc2626" }}
              />
              Rejected: {rejectedFacts}
            </span>
          </div>
        </div>
      </section>

      <div className="dashboard-grid">
        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recently Uploaded Documents</h3>
              <p className="card-subtitle">
                Latest medical files ingested across hospital patient workspaces
              </p>
            </div>
            <Link to="/admin/documents" className="btn btn-ghost btn-sm">
              Manage Documents
            </Link>
          </div>
          {recentDocuments.length === 0 ? (
            <EmptyState
              icon={FileText}
              title="No uploaded documents"
              description="Register or identify a patient to upload medical PDFs or scanned prescriptions."
              action={
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => navigate("/admin/add-patient")}
                >
                  Add / Open Patient
                </Button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Patient</th>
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
                        <Link
                          to={`/admin/patient/${doc.patient_id}/documents`}
                          className="breadcrumb-link"
                        >
                          {doc.patient?.display_name ||
                            `Patient #${doc.patient_id}`}
                        </Link>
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

        <section className="card">
          <div className="card-header">
            <div>
              <h3 className="card-title">Recent Processing Activity</h3>
              <p className="card-subtitle">
                Uploads, OCR extractions, and human fact verification events
              </p>
            </div>
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={Clock}
              title="No processing activity yet"
              description="Document uploads, OCR extraction runs, and clinical fact review timestamps will appear here."
            />
          ) : (
            <div className="activity-list">
              {recentActivity.map((item) => (
                <div key={item.id} className="activity-row">
                  <div className="activity-main">
                    <div className="activity-dot-icon">
                      {item.kind === "upload" && <Upload size={14} />}
                      {item.kind === "extract" && <ScanText size={14} />}
                      {item.kind === "review" && <CheckCircle2 size={14} />}
                    </div>
                    <div>
                      <div className="activity-title">{item.title}</div>
                      <div className="activity-sub">{item.subtitle}</div>
                    </div>
                  </div>
                  <span className="activity-time">
                    {formatDateTime(item.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
