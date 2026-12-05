import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PatientDocumentsPanel from "../components/documents/PatientDocumentsPanel";
import PatientIdentifierLookup from "../components/common/PatientIdentifierLookup";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import Button from "../components/common/Button";
import { getPatient } from "../api/patientApi";
import { useRole } from "../context/RoleContext";

export default function Documents() {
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
          title="Select Patient for Document Upload & Extraction"
          subtitle="Identify a patient by their Patient ID or Patient Reference to upload PDFs/images, trigger OCR extraction, or delete documents."
          buttonLabel="Load Patient Documents"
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
              Documents for {patient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {patient.patient_reference} · ID #{patient.id}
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
              onClick={() =>
                navigate(`/admin/patient/${patient.id}/documents`)
              }
            >
              Open Patient Workspace
              <ArrowRight size={14} />
            </Button>
          </div>
        </div>
      </div>

      <PatientDocumentsPanel
        patientId={patient.id}
        onNavigateToFacts={() =>
          navigate(`/admin/patient/${patient.id}/facts`)
        }
      />

      <div className="text-muted">
        Need to review extracted clinical facts?{" "}
        <Link
          to={`/admin/patient/${patient.id}/facts`}
          className="breadcrumb-link"
        >
          Go to Clinical Facts Review
        </Link>
      </div>
    </div>
  );
}
