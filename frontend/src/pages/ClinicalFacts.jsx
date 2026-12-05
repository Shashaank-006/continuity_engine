import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PatientFactsPanel from "../components/clinical/PatientFactsPanel";
import PatientIdentifierLookup from "../components/common/PatientIdentifierLookup";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import Button from "../components/common/Button";
import { getPatient } from "../api/patientApi";
import { useRole } from "../context/RoleContext";

export default function ClinicalFacts() {
  const navigate = useNavigate();
  const { adminLookupPatientId, setAdminLookupPatientId } = useRole();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadPatient = useCallback(async () => {
    if (!adminLookupPatientId) {
      setPatient(null);
      setError("");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await getPatient(adminLookupPatientId);
      setPatient(data);
    } catch (err) {
      if (err?.response?.status === 404) {
        setAdminLookupPatientId(null);
        setPatient(null);
      } else {
        setError(err.friendlyMessage || "Unable to load selected patient.");
      }
    } finally {
      setLoading(false);
    }
  }, [adminLookupPatientId, setAdminLookupPatientId]);

  useEffect(() => {
    loadPatient();
  }, [loadPatient]);

  if (loading) {
    return <LoadingSpinner label="Loading selected patient..." />;
  }

  if (error) {
    return (
      <ErrorMessage
        title="Unable to load patient"
        message={error}
        onRetry={loadPatient}
      />
    );
  }

  if (!patient) {
    return (
      <div className="page-stack">
        <PatientIdentifierLookup
          title="Select Patient for Clinical Fact Review"
          subtitle="Identify a patient by their Patient ID or Patient Reference to verify, reject, or correct AI-extracted clinical facts."
          buttonLabel="Load Clinical Facts"
          onPatientFound={(found) => setAdminLookupPatientId(found.id)}
        />
      </div>
    );
  }

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Clinical Fact Review — {patient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {patient.patient_reference} · ID #{patient.id} · Verify, reject,
              or correct extracted facts against source evidence.
            </p>
          </div>
          <div className="toolbar-group">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setAdminLookupPatientId(null)}
            >
              Switch Patient ID
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => navigate(`/admin/patient/${patient.id}/facts`)}
            >
              Open Patient Workspace
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>
      </div>

      <PatientFactsPanel patientId={patient.id} />

      <div className="text-muted">
        Need to upload or extract more documents?{" "}
        <Link
          to={`/admin/patient/${patient.id}/documents`}
          className="breadcrumb-link"
        >
          Go to Patient Documents
        </Link>
      </div>
    </div>
  );
}
