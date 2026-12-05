import { useCallback, useEffect, useState } from "react";
import { FileText, LayoutGrid, List, Sparkles } from "lucide-react";
import DocumentUploader from "./DocumentUploader";
import DocumentCard from "./DocumentCard";
import DocumentTable from "./DocumentTable";
import ExtractedTextModal from "./ExtractedTextModal";
import ConfirmDialog from "../common/ConfirmDialog";
import LoadingSpinner from "../common/LoadingSpinner";
import EmptyState from "../common/EmptyState";
import ErrorMessage from "../common/ErrorMessage";
import Button from "../common/Button";
import {
  deleteDocument,
  extractClinicalFacts,
  extractDocumentText,
  getExtractedText,
  getPatientDocuments,
} from "../../api/documentApi";
import { useToast } from "../../context/ToastContext";

export default function PatientDocumentsPanel({
  patientId,
  onDataChanged,
  onNavigateToFacts,
}) {
  const notify = useToast();
  const [documents, setDocuments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [viewMode, setViewMode] = useState("table");
  const [busyAction, setBusyAction] = useState("");
  const [workflowError, setWorkflowError] = useState("");
  const [extractionSummary, setExtractionSummary] = useState(null);

  // Text viewer modal state
  const [textModalDoc, setTextModalDoc] = useState(null);
  const [textModalData, setTextModalData] = useState(null);
  const [textModalLoading, setTextModalLoading] = useState(false);
  const [textModalError, setTextModalError] = useState("");

  // Delete confirmation state
  const [docToDelete, setDocToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadDocuments = useCallback(async () => {
    if (!patientId) return;
    setLoading(true);
    setError("");
    try {
      const list = await getPatientDocuments(patientId);
      setDocuments(list);
    } catch (err) {
      setError(err.friendlyMessage || "Failed to load patient documents.");
    } finally {
      setLoading(false);
    }
  }, [patientId]);

  useEffect(() => {
    setExtractionSummary(null);
    setWorkflowError("");
    loadDocuments();
  }, [loadDocuments]);

  const handleUploaded = async (doc) => {
    notify.success(`Uploaded "${doc.filename}" successfully.`);
    await loadDocuments();
    onDataChanged?.();
  };

  const handleExtractText = async (doc) => {
    setWorkflowError("");
    setExtractionSummary(null);
    setBusyAction(`text-${doc.id}`);
    try {
      const result = await extractDocumentText(doc.id);
      notify.success(
        `Text extracted from "${doc.filename}" (${result.total_pages} page(s), ${result.extraction_method}).`
      );
      await loadDocuments();
      onDataChanged?.();
    } catch (err) {
      const msg = err.friendlyMessage || "Document text extraction failed.";
      setWorkflowError(msg);
      notify.error(msg);
      await loadDocuments();
    } finally {
      setBusyAction("");
    }
  };

  const handleViewText = async (doc) => {
    setTextModalDoc(doc);
    setTextModalData(null);
    setTextModalError("");
    setTextModalLoading(true);
    try {
      const data = await getExtractedText(doc.id);
      setTextModalData(data);
    } catch (err) {
      setTextModalError(err.friendlyMessage || "Failed to fetch extracted text.");
    } finally {
      setTextModalLoading(false);
    }
  };

  const handleExtractFacts = async (doc) => {
    setWorkflowError("");
    setExtractionSummary(null);
    setBusyAction(`facts-${doc.id}`);
    try {
      const result = await extractClinicalFacts(doc.id);
      setExtractionSummary({ filename: doc.filename, ...result });
      notify.success(
        `Extracted ${result.total_accepted} clinical fact(s) from "${doc.filename}". They are pending human review.`
      );
      onDataChanged?.();
    } catch (err) {
      const msg =
        err.friendlyMessage || "AI clinical fact extraction failed.";
      setWorkflowError(msg);
      notify.error(msg);
    } finally {
      setBusyAction("");
    }
  };

  const handleConfirmDelete = async () => {
    if (!docToDelete) return;
    setDeleting(true);
    try {
      await deleteDocument(docToDelete.id);
      notify.success(
        `Deleted "${docToDelete.filename}" and its associated clinical facts.`
      );
      setDocToDelete(null);
      await loadDocuments();
      onDataChanged?.();
    } catch (err) {
      notify.error(err.friendlyMessage || "Failed to delete document.");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <DocumentUploader patientId={patientId} onUploaded={handleUploaded} />

      {workflowError && (
        <ErrorMessage
          title="Document Processing Error"
          message={workflowError}
        />
      )}

      {extractionSummary && (
        <div className="card">
          <div className="card-header">
            <div className="toolbar-group">
              <Sparkles size={16} color="#0f766e" />
              <div>
                <h3 className="card-title">
                  Clinical Fact Extraction Complete — {extractionSummary.filename}
                </h3>
                <p className="card-subtitle">
                  All newly extracted facts are marked Pending and require human
                  review before entering verified clinical history.
                </p>
              </div>
            </div>
            {onNavigateToFacts && (
              <Button variant="primary" size="sm" onClick={onNavigateToFacts}>
                Review Pending Facts
              </Button>
            )}
          </div>
          <div className="card-body">
            <div className="extraction-counts">
              <span className="badge badge-neutral">
                Generated: {extractionSummary.total_generated}
              </span>
              <span className="badge badge-success">
                Accepted & Saved: {extractionSummary.total_accepted}
              </span>
              <span className="badge badge-warning">
                Rejected by Validator: {extractionSummary.total_rejected}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="page-toolbar">
        <div>
          <h3 className="card-title">
            Uploaded Documents ({documents.length})
          </h3>
          <p className="card-subtitle">
            Run text extraction first, inspect OCR output, then extract
            structured clinical facts.
          </p>
        </div>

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

      {loading && <LoadingSpinner label="Loading patient documents..." />}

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
            title="No documents uploaded yet"
            description="Upload a scanned prescription, laboratory report, or discharge summary above to begin OCR and clinical fact extraction."
          />
        </div>
      )}

      {!loading && !error && documents.length > 0 && viewMode === "table" && (
        <DocumentTable
          documents={documents}
          busyAction={busyAction}
          onExtractText={handleExtractText}
          onViewText={handleViewText}
          onExtractFacts={handleExtractFacts}
          onDelete={setDocToDelete}
        />
      )}

      {!loading && !error && documents.length > 0 && viewMode === "grid" && (
        <div className="doc-grid">
          {documents.map((doc) => (
            <DocumentCard
              key={doc.id}
              doc={doc}
              busyAction={busyAction}
              onExtractText={handleExtractText}
              onViewText={handleViewText}
              onExtractFacts={handleExtractFacts}
              onDelete={setDocToDelete}
            />
          ))}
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

      <ConfirmDialog
        isOpen={Boolean(docToDelete)}
        onClose={() => setDocToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Medical Document"
        message={
          docToDelete
            ? `Are you sure you want to permanently delete "${docToDelete.filename}"? All clinical facts extracted from this document will also be deleted.`
            : ""
        }
        confirmLabel="Delete Document"
        isLoading={deleting}
      />
    </div>
  );
}
