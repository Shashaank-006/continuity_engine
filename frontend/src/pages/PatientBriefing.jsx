import { useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PatientBriefingView from "../components/intelligence/PatientBriefingView";
import NoPatientSelected from "../components/common/NoPatientSelected";
import LoadingSpinner from "../components/common/LoadingSpinner";
import ErrorMessage from "../components/common/ErrorMessage";
import Button from "../components/common/Button";
import { usePatientContext } from "../context/PatientContext";

export default function PatientBriefing() {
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
        title="Select a patient to view AI Patient Briefing"
        description="AI briefings synthesize a patient's human-verified clinical facts with supporting [F#] citations."
      />
    );
  }

  return (
    <div className="page-stack">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              AI Patient Briefing — {selectedPatient.display_name}
            </h2>
            <p className="card-subtitle mono">
              {selectedPatient.patient_reference} · Grounded in verified
              clinical facts
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate(`/admin/patients/${selectedPatientId}`)}
          >
            Open Patient Workspace
            <ArrowRight size={14} />
          </Button>
        </div>
      </div>

      <PatientBriefingView
        patientId={selectedPatientId}
        onGoToFacts={() => navigate(`/admin/patients/${selectedPatientId}?tab=facts`)}
      />
    </div>
  );
}
