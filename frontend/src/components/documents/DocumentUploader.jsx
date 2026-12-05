import { useRef, useState } from "react";
import { UploadCloud, FileText, X } from "lucide-react";
import Button from "../common/Button";
import { formatFileSize, formatFileTypeLabel } from "../../utils/formatters";
import { uploadDocument } from "../../api/documentApi";

const ALLOWED_EXTENSIONS = [".pdf", ".jpg", ".jpeg", ".png"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

function validateSelectedFile(file) {
  if (!file) return "Please select a file to upload.";
  const lower = file.name.toLowerCase();
  const hasAllowedExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasAllowedExt) {
    return "Only PDF, JPG, JPEG, and PNG files are allowed.";
  }
  if (file.size === 0) {
    return "The selected file is empty (0 bytes).";
  }
  if (file.size > MAX_FILE_SIZE) {
    return "File size cannot exceed 10 MB.";
  }
  return "";
}

export default function DocumentUploader({ patientId, onUploaded }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [validationError, setValidationError] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const handleFilePick = (file) => {
    setUploadError("");
    const err = validateSelectedFile(file);
    if (err) {
      setSelectedFile(null);
      setValidationError(err);
      return;
    }
    setValidationError("");
    setSelectedFile(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragging(false);
    if (uploading || !patientId) return;
    const file = e.dataTransfer?.files?.[0];
    if (file) handleFilePick(file);
  };

  const handleUpload = async () => {
    if (!patientId || !selectedFile || uploading) return;
    setUploading(true);
    setUploadError("");
    setProgress(0);

    try {
      const createdDoc = await uploadDocument(patientId, selectedFile, (pct) => {
        setProgress(pct);
      });
      setSelectedFile(null);
      setProgress(0);
      if (inputRef.current) inputRef.current.value = "";
      onUploaded?.(createdDoc);
    } catch (err) {
      setUploadError(err.friendlyMessage || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3 className="card-title">Upload Medical Document</h3>
          <p className="card-subtitle">
            Supported formats: PDF, JPG, JPEG, PNG (maximum 10 MB). Uploading
            stores the record; text and clinical fact extraction run as separate
            steps.
          </p>
        </div>
      </div>

      <div className="card-body">
        <div
          className={`upload-dropzone ${dragging ? "dragging" : ""} ${
            !patientId || uploading ? "disabled" : ""
          }`.trim()}
          onDragOver={(e) => {
            e.preventDefault();
            if (!uploading && patientId) setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={handleDrop}
          onClick={() => {
            if (!uploading && patientId) inputRef.current?.click();
          }}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === "Enter" || e.key === " ") && !uploading && patientId) {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          aria-label="Select or drop a medical document to upload"
        >
          <input
            ref={inputRef}
            type="file"
            accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFilePick(file);
            }}
          />
          <div className="upload-dropzone-icon">
            <UploadCloud size={22} />
          </div>
          <div className="upload-dropzone-title">
            Drag and drop a medical document here, or click to browse
          </div>
          <div className="upload-dropzone-sub">
            Prescriptions, lab reports, discharge summaries (.pdf, .jpg, .jpeg,
            .png up to 10 MB)
          </div>
        </div>

        {validationError && (
          <div className="alert alert-error" style={{ marginTop: 12 }}>
            <div className="alert-content">{validationError}</div>
          </div>
        )}

        {uploadError && (
          <div className="alert alert-error" style={{ marginTop: 12 }}>
            <div className="alert-content">{uploadError}</div>
          </div>
        )}

        {selectedFile && (
          <div className="upload-file-preview">
            <div className="toolbar-group">
              <FileText size={18} color="#0f766e" />
              <div>
                <div className="doc-filename">{selectedFile.name}</div>
                <div className="doc-meta-line">
                  {formatFileTypeLabel(selectedFile.type, selectedFile.name)} ·{" "}
                  {formatFileSize(selectedFile.size)}
                </div>
              </div>
            </div>

            <div className="toolbar-group">
              {!uploading && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedFile(null);
                    if (inputRef.current) inputRef.current.value = "";
                  }}
                >
                  <X size={14} />
                  Clear
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                onClick={handleUpload}
                disabled={uploading}
              >
                {uploading ? `Uploading (${progress}%)...` : "Upload Document"}
              </Button>
            </div>

            {uploading && (
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{ width: `${progress}%` }}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
