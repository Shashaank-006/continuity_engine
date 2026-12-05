import { useState } from "react";
import { Copy, Check } from "lucide-react";
import Modal from "../common/Modal";
import Button from "../common/Button";
import LoadingSpinner from "../common/LoadingSpinner";
import ErrorMessage from "../common/ErrorMessage";
import { formatDateTime } from "../../utils/formatters";

export default function ExtractedTextModal({
  isOpen,
  onClose,
  documentMeta,
  textData,
  loading,
  error,
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!textData?.extracted_text) return;
    try {
      await navigator.clipboard.writeText(textData.extracted_text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={
        documentMeta
          ? `Extracted Text — ${documentMeta.filename}`
          : "Extracted Text"
      }
      size="lg"
      footer={
        <>
          {textData?.extracted_text && (
            <Button variant="secondary" onClick={handleCopy}>
              {copied ? <Check size={14} /> : <Copy size={14} />}
              {copied ? "Copied" : "Copy Text"}
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {loading && <LoadingSpinner label="Loading extracted document text..." />}

      {error && <ErrorMessage title="Unable to load extracted text" message={error} />}

      {!loading && !error && textData && (
        <div className="page-stack">
          <div className="doc-details-grid">
            <div>
              <span className="doc-detail-label">Extraction Method</span>
              <span className="doc-detail-value">
                {textData.extraction_method || "—"}
              </span>
            </div>
            <div>
              <span className="doc-detail-label">Page Count</span>
              <span className="doc-detail-value">
                {textData.page_count ?? "—"}
              </span>
            </div>
            <div>
              <span className="doc-detail-label">Processed At</span>
              <span className="doc-detail-value">
                {formatDateTime(textData.processed_at)}
              </span>
            </div>
            <div>
              <span className="doc-detail-label">Document ID</span>
              <span className="doc-detail-value mono">
                #{textData.document_id}
              </span>
            </div>
          </div>

          <pre className="extracted-text-pre">
            {textData.extracted_text || "No text content was extracted."}
          </pre>
        </div>
      )}
    </Modal>
  );
}
