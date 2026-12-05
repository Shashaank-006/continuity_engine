export const FACT_TYPE_META = {
  diagnosis: { label: "Diagnosis", tone: "indigo" },
  medication: { label: "Medication", tone: "teal" },
  lab_result: { label: "Lab Result", tone: "blue" },
  procedure: { label: "Procedure", tone: "slate" },
  allergy: { label: "Allergy", tone: "rose" },
  vital_sign: { label: "Vital Sign", tone: "cyan" },
  observation: { label: "Observation", tone: "violet" },
  other: { label: "Other", tone: "neutral" },
};

export function getFactTypeLabel(factType) {
  return FACT_TYPE_META[factType]?.label || factType || "Other";
}

export function formatFileSize(bytes) {
  if (bytes === null || bytes === undefined) return "—";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function formatDate(dateString) {
  if (!dateString) return "Date not specified";
  const parsed = new Date(`${dateString}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateString;
  return parsed.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(isoString) {
  if (!isoString) return "—";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return isoString;
  return parsed.toLocaleString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatFileTypeLabel(contentType, filename = "") {
  const lower = filename.toLowerCase();
  if (lower.endsWith(".pdf") || contentType === "application/pdf") return "PDF";
  if (lower.endsWith(".png") || contentType === "image/png") return "PNG";
  if (
    lower.endsWith(".jpg") ||
    lower.endsWith(".jpeg") ||
    contentType === "image/jpeg"
  ) {
    return "JPEG";
  }
  return contentType || "File";
}

export function getVerificationTone(status) {
  switch ((status || "").toLowerCase()) {
    case "verified":
      return "success";
    case "rejected":
      return "danger";
    case "pending":
    default:
      return "warning";
  }
}

export function getDocumentStatusTone(status) {
  switch ((status || "").toLowerCase()) {
    case "extracted":
      return "success";
    case "processing":
      return "info";
    case "failed":
      return "danger";
    case "uploaded":
    default:
      return "neutral";
  }
}
