import { useOutletContext } from "react-router-dom";
import PatientFactsPanel from "../../components/clinical/PatientFactsPanel";

export default function WorkspaceFacts() {
  const { patientId, reloadWorkspace } = useOutletContext();

  return (
    <PatientFactsPanel
      patientId={patientId}
      onDataChanged={reloadWorkspace}
    />
  );
}
