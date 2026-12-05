import { useNavigate, useOutletContext } from "react-router-dom";
import { Sparkles, Upload } from "lucide-react";
import Button from "../../components/common/Button";
import StatusBadge from "../../components/common/StatusBadge";
import {
  formatDate,
  formatDateTime,
  getDocumentStatusTone,
  getFactTypeLabel,
  getVerificationTone,
} from "../../utils/formatters";

export default function WorkspaceOverview() {
  const navigate = useNavigate();
  const { patientId, documents, verifiedTimeline, stats } = useOutletContext();
  const base = `/admin/patient/${patientId}`;

  return (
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
              variant={documents.length === 0 ? "primary" : "secondary"}
              size="sm"
              onClick={() => navigate(`${base}/documents`)}
            >
              {documents.length === 0 && <Upload size={14} />}
              {documents.length === 0 ? "Upload Documents" : "Manage Documents"}
            </Button>
          </div>
          <div className="card-body">
            {documents.length === 0 ? (
              <p className="text-muted">
                No documents uploaded for this patient yet. Continue to the
                Documents tab to upload prescriptions or lab reports.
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
              onClick={() => navigate(`${base}/facts`)}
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
              onClick={() => navigate(`${base}/timeline`)}
            >
              Full Timeline
            </Button>
          </div>
          <div className="card-body">
            {verifiedTimeline.length === 0 ? (
              <p className="text-muted">
                No verified facts in the timeline yet. Verify extracted facts
                in Clinical Facts.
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
                Synthesized from verified clinical facts with source citations
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              onClick={() => navigate(`${base}/briefing`)}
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
                <strong>{stats.verified} verified clinical fact(s)</strong> are
                ready to be synthesized into a chronological AI Patient Briefing
                with [F#] source references.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
