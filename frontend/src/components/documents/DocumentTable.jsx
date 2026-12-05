import { ScanText, Eye, Sparkles, Trash2, Loader2 } from "lucide-react";
import Button from "../common/Button";
import StatusBadge from "../common/StatusBadge";
import {
  formatDateTime,
  formatFileSize,
  formatFileTypeLabel,
  getDocumentStatusTone,
} from "../../utils/formatters";

export default function DocumentTable({
  documents,
  busyAction,
  onExtractText,
  onViewText,
  onExtractFacts,
  onDelete,
}) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Document</th>
              <th>Type & Size</th>
              <th>Status</th>
              <th>Pages / Method</th>
              <th>Uploaded</th>
              <th>Workflow Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((doc) => {
              const isExtractingText = busyAction === `text-${doc.id}`;
              const isExtractingFacts = busyAction === `facts-${doc.id}`;
              const isBusy = Boolean(busyAction);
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
                  <td>
                    <div>
                      {doc.page_count ? `${doc.page_count} page(s)` : "—"}
                    </div>
                    <div className="doc-meta-line">
                      {doc.extraction_method || "Not extracted"}
                    </div>
                  </td>
                  <td>
                    <div>{formatDateTime(doc.created_at)}</div>
                    {doc.processed_at && (
                      <div className="doc-meta-line">
                        Processed {formatDateTime(doc.processed_at)}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="toolbar-group">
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
                          ? "Extracting..."
                          : isExtracted
                          ? "Re-extract"
                          : "Extract Text"}
                      </Button>

                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => onViewText(doc)}
                        disabled={!isExtracted || isBusy}
                      >
                        <Eye size={14} />
                        View Text
                      </Button>

                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => onExtractFacts(doc)}
                        disabled={!isExtracted || isBusy}
                      >
                        {isExtractingFacts ? (
                          <Loader2 size={14} className="spinner" />
                        ) : (
                          <Sparkles size={14} />
                        )}
                        {isExtractingFacts ? "Analyzing..." : "Extract Facts"}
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
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
