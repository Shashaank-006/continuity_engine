import { useCallback, useEffect, useMemo, useState } from "react";
import { Eye, FileText, Globe, Info, LayoutGrid, List, Sparkles } from "lucide-react";
import Button from "../../components/common/Button";
import Modal from "../../components/common/Modal";
import SearchBar from "../../components/common/SearchBar";
import StatusBadge from "../../components/common/StatusBadge";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import EmptyState from "../../components/common/EmptyState";
import ErrorMessage from "../../components/common/ErrorMessage";
import ExtractedTextModal from "../../components/documents/ExtractedTextModal";
import PrescriptionExplanationModal from "../../components/documents/PrescriptionExplanationModal";
import PatientIdentityGate from "../../components/patient/PatientIdentityGate";
import {
  getDocument,
  getExtractedText,
  getPatientDocuments,
} from "../../api/documentApi";
import {
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  getDocumentStatusTone,
} from "../../utils/formatters";
import { DEFAULT_LANGUAGE } from "../../utils/languages";

function PatientDocumentsContent({ patient, patientId }) {
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [textModalDoc, setTextModalDoc] = useState(null);
  const [textModalData, setTextModalData] = useState(null);
  const [textModalLoading, setTextModalLoading] = useState(false);
  const [textModalError, setTextModalError] = useState("");

  const [detailDoc, setDetailDoc] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState("");

  const [explainDoc, setExplainDoc] = useState(null);
  const preferredLanguage = patient?.preferred_language || DEFAULT_LANGUAGE;

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await getPatientDocuments(patientId);
      setDocuments(list);
    } catch (err) {
      setError(err.friendlyMessage || "Unable to load your documents.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return documents;
    return documents.filter(
      (doc) =>
        doc.filename.toLowerCase().includes(q) ||
        formatFileTypeLabel(doc.content_type, doc.filename)
          .toLowerCase()
          .includes(q) ||
        doc.status.toLowerCase().includes(q)
    );
  }, [documents, searchQuery]);

  const handleViewText = async (doc) => {
    setTextModalDoc(doc);
    setTextModalData(null);
    setTextModalError("");
    setTextModalLoading(true);
    try {
      const data = await getExtractedText(doc.id);
      setTextModalData(data);
    } catch (err) {
      setTextModalError(
        err.friendlyMessage || "Unable to load extracted document text."
      );
    } finally {
      setTextModalLoading(false);
    }
  };

  const handleViewDetails = async (doc) => {
    setDetailDoc(doc);
    setDetailError("");
    setDetailLoading(true);
    try {
      const fresh = await getDocument(doc.id);
      setDetailDoc(fresh);
    } catch (err) {
      setDetailError(
        err.friendlyMessage || "Unable to load document details."
      );
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              My Medical Documents — {patient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {patient.patient_reference} · Read-only view of your uploaded
              prescriptions, lab reports, and clinical files.
            </p>
          </div>
          <div className="toolbar-group">
            <span className="badge badge-teal">
              <Globe size={13} />
              Preferred Language: {preferredLanguage}
            </span>
            <span className="badge badge-neutral">
              {documents.length} document(s)
            </span>
          </div>
        </div>
      </div>

      <div className="page-toolbar">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search documents by filename or type..."
          ariaLabel="Search my documents"
        />

        <div className="filter-pill-group" role="group" aria-label="View mode">
          <button
            type="button"
            className={`filter-pill ${viewMode === "table" ? "active" : ""}`}
            onClick={() => setViewMode("table")}
          >
            <List size={13} style={{ marginRight: 5, verticalAlign: "-2px" }} />
            Table
          </button>
          <button
            type="button"
            className={`filter-pill ${viewMode === "grid" ? "active" : ""}`}
            onClick={() => setViewMode("grid")}
          >
            <LayoutGrid
              size={13}
              style={{ marginRight: 5, verticalAlign: "-2px" }}
            />
            Cards
          </button>
        </div>
      </div>

      {loading && <LoadingSpinner label="Loading your medical documents..." />}

      {!loading && error && (
        <ErrorMessage
          title="Could not load documents"
          message={error}
          onRetry={loadDocuments}
        />
      )}

      {!loading && !error && documents.length === 0 && (
        <div className="card">
          <EmptyState
            icon={FileText}
            title="No medical documents available"
            description="No prescriptions, laboratory reports, or medical records have been uploaded for your profile yet."
          />
        </div>
      )}

      {!loading &&
        !error &&
        documents.length > 0 &&
        filteredDocuments.length === 0 && (
          <div className="card">
            <EmptyState
              icon={FileText}
              title="No matching documents"
              description="Try clearing your search filter."
            />
          </div>
        )}

      {!loading &&
        !error &&
        filteredDocuments.length > 0 &&
        viewMode === "table" && (
          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Type &amp; Size</th>
                    <th>Status</th>
                    <th>Pages</th>
                    <th>Uploaded</th>
                    <th>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDocuments.map((doc) => {
                    const isExtracted = doc.status === "extracted";
                    return (
                      <tr key={doc.id}>
                        <td>
                          <div className="doc-filename">{doc.filename}</div>
                          <div className="doc-meta-line mono">Doc #{doc.id}</div>
                        </td>
                        <td>
                          <div>
                            {formatFileTypeLabel(doc.content_type, doc.filename)}
                          </div>
                          <div className="doc-meta-line">
                            {formatFileSize(doc.file_size)}
                          </div>
                        </td>
                        <td>
                          <StatusBadge
                            label={doc.status}
                            tone={getDocumentStatusTone(doc.status)}
                          />
                        </td>
                        <td>{doc.page_count ? `${doc.page_count} page(s)` : "—"}</td>
                        <td>{formatDateTime(doc.created_at)}</td>
                        <td>
                          <div className="toolbar-group">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleViewDetails(doc)}
                            >
                              <Info size={14} />
                              Details
                            </Button>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleViewText(doc)}
                              disabled={!isExtracted}
                              title={
                                isExtracted
                                  ? "Read extracted text"
                                  : "Extracted text is not available yet"
                              }
                            >
                              <Eye size={14} />
                              View Text
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => setExplainDoc(doc)}
                              title={
                                isExtracted
                                  ? `Explain prescription in ${preferredLanguage}`
                                  : "Document must complete text extraction before explanation"
                              }
                            >
                              <Sparkles size={14} />
                              Explain Prescription
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

      {!loading &&
        !error &&
        filteredDocuments.length > 0 &&
        viewMode === "grid" && (
          <div className="doc-grid">
            {filteredDocuments.map((doc) => {
              const isExtracted = doc.status === "extracted";
              return (
                <article key={doc.id} className="doc-card">
                  <div className="doc-card-header">
                    <div className="doc-title-wrap">
                      <div className="doc-file-icon">
                        <FileText size={18} />
                      </div>
                      <div>
                        <div className="doc-filename">{doc.filename}</div>
                        <div className="doc-meta-line">
                          {formatFileTypeLabel(doc.content_type, doc.filename)} ·{" "}
                          {formatFileSize(doc.file_size)} · Doc #{doc.id}
                        </div>
                      </div>
                    </div>
                    <StatusBadge
                      label={doc.status}
                      tone={getDocumentStatusTone(doc.status)}
                    />
                  </div>

                  <div className="doc-details-grid">
                    <div>
                      <span className="doc-detail-label">Pages</span>
                      <span className="doc-detail-value">
                        {doc.page_count ?? "—"}
                      </span>
                    </div>
                    <div>
                      <span className="doc-detail-label">Uploaded</span>
                      <span className="doc-detail-value">
                        {formatDateTime(doc.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="doc-actions">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleViewDetails(doc)}
                    >
                      <Info size={14} />
                      Details
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => handleViewText(doc)}
                      disabled={!isExtracted}
                    >
                      <Eye size={14} />
                      {isExtracted ? "View Text" : "Text Unavailable"}
                    </Button>
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => setExplainDoc(doc)}
                    >
                      <Sparkles size={14} />
                      Explain Prescription
                    </Button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

      <ExtractedTextModal
        isOpen={Boolean(textModalDoc)}
        onClose={() => setTextModalDoc(null)}
        documentMeta={textModalDoc}
        textData={textModalData}
        loading={textModalLoading}
        error={textModalError}
      />

      <PrescriptionExplanationModal
        isOpen={Boolean(explainDoc)}
        onClose={() => setExplainDoc(null)}
        patientId={patientId}
        documentMeta={explainDoc}
        defaultLanguage={preferredLanguage}
      />

      <Modal
        isOpen={Boolean(detailDoc)}
        onClose={() => setDetailDoc(null)}
        title={
          detailDoc
            ? `Document Details — ${detailDoc.filename}`
            : "Document Details"
        }
        footer={
          <Button variant="primary" onClick={() => setDetailDoc(null)}>
            Close
          </Button>
        }
      >
        {detailLoading && <LoadingSpinner label="Loading document details..." />}
        {detailError && (
          <ErrorMessage title="Details unavailable" message={detailError} />
        )}
        {!detailLoading && !detailError && detailDoc && (
          <div className="page-stack">
            <div className="doc-details-grid">
              <div>
                <span className="doc-detail-label">Document ID</span>
                <span className="doc-detail-value mono">#{detailDoc.id}</span>
              </div>
              <div>
                <span className="doc-detail-label">Status</span>
                <span className="doc-detail-value">{detailDoc.status}</span>
              </div>
              <div>
                <span className="doc-detail-label">Format</span>
                <span className="doc-detail-value">
                  {formatFileTypeLabel(
                    detailDoc.content_type,
                    detailDoc.filename
                  )}
                </span>
              </div>
              <div>
                <span className="doc-detail-label">File Size</span>
                <span className="doc-detail-value">
                  {formatFileSize(detailDoc.file_size)}
                </span>
              </div>
              <div>
                <span className="doc-detail-label">Page Count</span>
                <span className="doc-detail-value">
                  {detailDoc.page_count ?? "—"}
                </span>
              </div>
              <div>
                <span className="doc-detail-label">Extraction Method</span>
                <span className="doc-detail-value">
                  {detailDoc.extraction_method || "Not extracted"}
                </span>
              </div>
              <div>
                <span className="doc-detail-label">Uploaded</span>
                <span className="doc-detail-value">
                  {formatDateTime(detailDoc.created_at)}
                </span>
              </div>
              <div>
                <span className="doc-detail-label">Processed</span>
                <span className="doc-detail-value">
                  {formatDateTime(detailDoc.processed_at)}
                </span>
              </div>
            </div>
            <p className="form-hint">
              Raw file downloads are not supported by the current backend API;
              extracted text can be viewed when document status is &quot;extracted&quot;.
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default function PatientDocuments() {
  return (
    <PatientIdentityGate>
      {({ patient, patientId }) => (
        <PatientDocumentsContent patient={patient} patientId={patientId} />
      )}
    </PatientIdentityGate>
  );
}
