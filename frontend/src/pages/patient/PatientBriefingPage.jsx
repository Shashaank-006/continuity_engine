import PatientBriefingView from "../../components/intelligence/PatientBriefingView";
import PatientIdentityGate from "../../components/patient/PatientIdentityGate";

export default function PatientBriefingPage() {
  return (
    <PatientIdentityGate>
      {({ patient, patientId }) => (
        <div className="page-stack">
          <div className="card">
            <div className="card-header">
              <div>
                <h2 className="card-title">
                  My AI Patient Briefing — {patient.display_name}
                </h2>
                <p className="card-subtitle mono">
                  {patient.patient_reference} · Read-only summary grounded in
                  verified clinical facts
                </p>
              </div>
            </div>
          </div>

          <PatientBriefingView patientId={patientId} readOnly />
        </div>
      )}
    </PatientIdentityGate>
  );
}
