import { useCallback, useEffect, useState } from "react";
import { ShieldCheck } from "lucide-react";
import LoadingSpinner from "../common/LoadingSpinner";
import ErrorMessage from "../common/ErrorMessage";
import PatientIdentifierLookup from "../common/PatientIdentifierLookup";
import { getPatient } from "../../api/patientApi";
import { useRole } from "../../context/RoleContext";

/**
 * Loads the currently identified patient for the read-only Patient Portal.
 * If no patient ID/reference has been identified yet, displays an ID/reference
 * lookup screen without listing other patients.
 */
export default function PatientIdentityGate({ children }) {
  const { patientPortalId, setPatientPortalId } = useRole();
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadPatient = useCallback(async () => {
    if (!patientPortalId) {
      setPatient(null);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getPatient(patientPortalId);
      setPatient(data);
    } catch (err) {
      if (err?.response?.status === 404) {
        setPatient(null);
        setPatientPortalId(null);
        setError("The selected patient profile could not be found.");
      } else {
        setError(err.friendlyMessage || "Unable to load patient profile.");
      }
    } finally {
      setLoading(false);
    }
  }, [patientPortalId, setPatientPortalId]);

  useEffect(() => {
    loadPatient();
  }, [loadPatient]);

  if (loading) {
    return <LoadingSpinner label="Loading your patient profile..." />;
  }

  if (error && patientPortalId) {
    return (
      <ErrorMessage
        title="Patient Profile Unavailable"
        message={error}
        onRetry={loadPatient}
      />
    );
  }

  if (!patientPortalId || !patient) {
    return (
      <div className="page-stack">
        <div className="alert alert-info">
          <ShieldCheck size={18} className="alert-icon" />
          <div className="alert-content">
            <strong>Patient Portal (Demo):</strong> Identify your patient
            profile using your assigned Patient ID or Patient Reference to view
            your personal medical documents, verified history, timeline, and AI
            briefing. Role selection is for demonstration only.
          </div>
        </div>

        {error && (
          <div className="alert alert-warning">
            <div className="alert-content">{error}</div>
          </div>
        )}

        <PatientIdentifierLookup
          title="Identify Your Patient Profile"
          subtitle="Enter your numeric Patient ID or Patient Reference (e.g., PAT-2026-001) to open your read-only portal."
          buttonLabel="Access My Records"
          placeholder="Enter your Patient ID or Reference..."
          onPatientFound={(found) => {
            setError("");
            setPatientPortalId(found.id);
          }}
        />
      </div>
    );
  }

  return children({
    patient,
    patientId: patient.id,
    clearPatient: () => setPatientPortalId(null),
    refreshPatient: loadPatient,
    onPatientUpdated: setPatient,
  });
}
