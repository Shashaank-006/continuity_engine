import { useState } from "react";
import { ArrowRight, Check, CheckCircle2, Copy } from "lucide-react";
import Button from "../common/Button";
import { ACCOUNT_TYPES } from "../../services/authService";

export default function SignupSuccessCard({ result, onGoToLogin }) {
  const isPatient = result.role === ACCOUNT_TYPES.PATIENT;
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    if (!result.patientIdentifier) return;
    try {
      await navigator.clipboard.writeText(result.patientIdentifier);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div className="card-body page-stack">
      <div className="alert alert-success" role="status">
        <CheckCircle2 size={20} className="alert-icon" />
        <div className="alert-content">
          <div className="alert-title">
            Registration Complete — Unique ID Generated
          </div>
          <div>
            Your{" "}
            <strong>{isPatient ? "Patient" : "Hospital Admin"}</strong>{" "}
            registration for <strong>{result.fullName}</strong> ({result.email})
            is ready.{" "}
            {result.patientRecordCreated ? (
              <span>
                Your patient profile has been registered with a unique
                identifier.
              </span>
            ) : (
              <strong>
                Auth session is frontend demo mode (no auth account stored on
                backend).
              </strong>
            )}
          </div>
        </div>
      </div>

      <div className="review-target-summary">
        <div className="doc-meta-line">
          <strong>Account Type:</strong>{" "}
          {isPatient ? "Patient Portal" : "Hospital Admin"}
        </div>
        {result.hospitalName && (
          <div className="doc-meta-line">
            <strong>Hospital:</strong> {result.hospitalName}
            {result.designation ? ` (${result.designation})` : ""}
          </div>
        )}
        {result.patientIdentifier && (
          <div
            className="toolbar-group"
            style={{ justifyContent: "space-between", marginTop: 4 }}
          >
            <div className="doc-meta-line">
              <strong>
                {isPatient
                  ? "Generated Patient Reference ID:"
                  : "Generated Admin Reference ID:"}
              </strong>{" "}
              <span className="badge badge-teal mono">
                {result.patientIdentifier}
              </span>
              {result.patientId && (
                <span className="text-muted mono" style={{ marginLeft: 8 }}>
                  (Record #{result.patientId})
                </span>
              )}
            </div>
            <Button variant="secondary" size="sm" onClick={handleCopyId}>
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? "Copied" : "Copy ID"}
            </Button>
          </div>
        )}
      </div>

      {isPatient && (
        <div className="alert alert-info">
          <div className="alert-content">
            Save your generated ID{" "}
            <strong className="mono">{result.patientIdentifier}</strong>. We
            will pre-fill it for you when you continue to Login.
          </div>
        </div>
      )}

      <div className="toolbar-group" style={{ justifyContent: "flex-end" }}>
        <Button variant="primary" onClick={onGoToLogin}>
          Continue to Login
          <ArrowRight size={15} />
        </Button>
      </div>
    </div>
  );
}
