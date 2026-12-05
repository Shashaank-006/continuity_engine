import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, UserPlus } from "lucide-react";
import Button from "../components/common/Button";
import PatientIdentifierLookup from "../components/common/PatientIdentifierLookup";
import { createPatient } from "../api/patientApi";
import { useRole } from "../context/RoleContext";
import { useToast } from "../context/ToastContext";

export default function AddPatient() {
  const navigate = useNavigate();
  const notify = useToast();
  const { setAdminLookupPatientId } = useRole();

  const [displayName, setDisplayName] = useState("");
  const [errors, setErrors] = useState({});
  const [serverError, setServerError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const validate = () => {
    const nextErrors = {};
    const name = displayName.trim();
    if (name.length < 2 || name.length > 200) {
      nextErrors.displayName =
        "Display name must be between 2 and 200 characters.";
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setServerError("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const created = await createPatient({
        display_name: displayName.trim(),
      });
      setAdminLookupPatientId(created.id);
      notify.success(
        `Registered "${created.display_name}" with ID ${created.patient_reference}. Opening workspace to upload documents.`
      );
      navigate(`/admin/patient/${created.id}/documents`);
    } catch (err) {
      setServerError(err.friendlyMessage || "Unable to register patient.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleExistingPatientFound = (patient) => {
    setAdminLookupPatientId(patient.id);
    navigate(`/admin/patient/${patient.id}/overview`);
  };

  return (
    <div className="page-stack">
      <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Register New Patient</h2>
              <p className="card-subtitle">
                Create a patient record and proceed directly to their workspace
                to upload medical documents.
              </p>
            </div>
            <UserPlus size={18} color="#0f766e" />
          </div>
          <div className="card-body">
            <form onSubmit={handleRegister} className="page-stack">
              {serverError && (
                <div className="alert alert-error" role="alert">
                  <div className="alert-content">{serverError}</div>
                </div>
              )}

              <div className="alert alert-info">
                <div className="alert-content">
                  A unique <strong>Patient Reference ID</strong> will be
                  automatically generated when you register this patient.
                </div>
              </div>

              <div className="form-group">
                <label htmlFor="add-patient-name" className="form-label">
                  Display Name
                </label>
                <input
                  id="add-patient-name"
                  type="text"
                  className="form-input"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g., Eleanor Vance"
                  disabled={submitting}
                  required
                />
                <span className="form-hint">
                  Patient name shown in the clinical workspace (2–200
                  characters).
                </span>
                {errors.displayName && (
                  <span className="form-error">{errors.displayName}</span>
                )}
              </div>

              <div className="toolbar-group" style={{ justifyContent: "flex-end" }}>
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting
                    ? "Registering..."
                    : "Register & Continue to Documents"}
                  <ArrowRight size={15} />
                </Button>
              </div>
            </form>
          </div>
        </section>

      <PatientIdentifierLookup
        title="Identify Existing Patient"
        subtitle="Open an already-registered patient's individual workspace using their numeric Patient ID or Patient Reference."
        buttonLabel="Open Workspace"
        placeholder="e.g., 1 or PAT-2026-001"
        onPatientFound={handleExistingPatientFound}
      />
    </div>
  );
}
