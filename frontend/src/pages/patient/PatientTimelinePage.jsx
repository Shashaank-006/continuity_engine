import TimelineView from "../../components/timeline/TimelineView";
import PatientIdentityGate from "../../components/patient/PatientIdentityGate";

export default function PatientTimelinePage() {
  return (
    <PatientIdentityGate>
      {({ patient, patientId }) => (
        <div className="page-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  My Clinical Timeline — {patient.display_name}
                </h2>
                <p className="card-subtitle mono">
                  {patient.patient_reference} · Chronological verified medical
                  events grouped by date
                </p>
              </div>
            </div>
          </div>

          <TimelineView patientId={patientId} verifiedOnly />
        </div>
      )}
    </PatientIdentityGate>
  );
}
