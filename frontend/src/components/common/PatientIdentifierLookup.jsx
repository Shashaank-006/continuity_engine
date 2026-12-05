import { useState } from "react";
import { ArrowRight, Search } from "lucide-react";
import Button from "./Button";
import { findPatientByIdOrReference } from "../../utils/patientLookup";

export default function PatientIdentifierLookup({
  title = "Identify Existing Patient",
  subtitle = "Enter a patient ID (e.g., 1) or patient reference (e.g., PAT-2026-001).",
  buttonLabel = "Load Patient",
  placeholder = "Enter Patient ID or Reference...",
  onPatientFound,
  compact = false,
}) {
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSearching(true);
    try {
      const patient = await findPatientByIdOrReference(query);
      onPatientFound?.(patient);
    } catch (err) {
      setError(
        err.friendlyMessage ||
          err.message ||
          "Unable to locate the specified patient."
      );
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="card">
      {!compact && (
        <div className="card-header">
          <div>
            <h3 className="card-title">{title}</h3>
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
        </div>
      )}
      <div className="card-body">
        <form onSubmit={handleSubmit} className="page-stack">
          {error && (
            <div className="alert alert-error" role="alert">
              <div className="alert-content">{error}</div>
            </div>
          )}

          <div className="lookup-form-row">
            <div className="search-box" style={{ maxWidth: "none", flex: 1 }}>
              <Search size={16} className="search-box-icon" />
              <input
                type="text"
                className="search-box-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={placeholder}
                disabled={searching}
                aria-label={title}
                required
              />
            </div>

            <Button type="submit" variant="primary" disabled={searching}>
              {searching ? "Searching..." : buttonLabel}
              <ArrowRight size={14} />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
