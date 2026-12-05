import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import TimelineView from "../components/timeline/TimelineView";
import NoPatientSelected from "../components/common/NoPatientSelected";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import Button from "../components/common/Button";
import { usePatientContext } from "../context/PatientContext";

export default function Timeline() {
  const navigate = useNavigate();
  const {
    selectedPatientId,
    selectedPatient,
    loadingPatients,
    patientsError,
    refreshPatients,
  } = usePatientContext();

  if (loadingPatients) {
    return <LoadingSpinner label="Loading patient context..." />;
  }

  if (patientsError) {
    return (
      <ErrorMessage
        title="Unable to load patient context"
        message={patientsError}
        onRetry={refreshPatients}
      />
    );
  }

  if (!selectedPatientId || !selectedPatient) {
    return (
      <NoPatientSelected
        title="Select a patient to view clinical timeline"
        description="Chronological medical timelines are reconstructed per patient from extracted clinical facts."
      />
    );
  }

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Clinical Timeline — {selectedPatient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {selectedPatient.patient_reference} · Chronological record
              reconstruction
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/admin/patients/${selectedPatientId}?tab=facts`)}
          >
            Review Clinical Facts
            <ArrowRight size={14} />
          </Button>
        </div>
      </div>

      <TimelineView patientId={selectedPatientId} />
    </div>
  );
}
