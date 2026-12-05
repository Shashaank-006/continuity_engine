import {
  FileText,
  ScanText,
  Eye,
  Sparkles,
  Trash2,
  Loader2,
} from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import {
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  getDocumentStatusTone,
} from "../../utils/formatters";

export default function DocumentCard({
  doc,
  busyAction,
  onExtractText,
  onViewText,
  onExtractFacts,
  onDelete,
}) {
  const isExtractingText = busyAction === `text-${doc.id}`;
  const isExtractingFacts = busyAction === `facts-${doc.id}`;
  const isBusy = Boolean(busyAction);
  const isExtracted = doc.status === "extracted";

  return (
    <article className="doc-card">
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
          <span className="doc-detail-value">{doc.page_count ?? "—"}</span>
        </div>
        <div>
          <span className="doc-detail-label">Method</span>
          <span className="doc-detail-value">
            {doc.extraction_method || "Not extracted"}
          </span>
        </div>
        <div>
          <span className="doc-detail-label">Uploaded</span>
          <span className="doc-detail-value">
            {formatDateTime(doc.created_at)}
          </span>
        </div>
        <div>
          <span className="doc-detail-label">Processed</span>
          <span className="doc-detail-value">
            {formatDateTime(doc.processed_at)}
          </span>
        </div>
      </div>

      <div className="doc-actions">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onExtractText(doc)}
          disabled={isBusy}
        >
          {isExtractingText ? (
            <Loader2 size={14} className="spinner" />
          ) : (
            <ScanText size={14} />
          )}
          {isExtractingText
            ? "Extracting Text..."
            : isExtracted
            ? "Re-extract Text"
            : "Extract Text"}
        </Button>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => onViewText(doc)}
          disabled={!isExtracted || isBusy}
          title={
            isExtracted
              ? "View extracted text"
              : "Run text extraction first"
          }
        >
          <Eye size={14} />
          View Text
        </Button>

        <Button
          variant="primary"
          size="sm"
          onClick={() => onExtractFacts(doc)}
          disabled={!isExtracted || isBusy}
          title={
            isExtracted
              ? "Extract structured clinical facts using Gemini"
              : "Run text extraction first"
          }
        >
          {isExtractingFacts ? (
            <Loader2 size={14} className="spinner" />
          ) : (
            <Sparkles size={14} />
          )}
          {isExtractingFacts ? "Extracting Facts..." : "Extract Facts"}
        </Button>

        <Button
          variant="danger-outline"
          size="sm"
          onClick={() => onDelete(doc)}
          disabled={isBusy}
          aria-label={`Delete ${doc.filename}`}
        >
          <Trash2 size={14} />
        </Button>
      </div>
    </article>
  );
}
