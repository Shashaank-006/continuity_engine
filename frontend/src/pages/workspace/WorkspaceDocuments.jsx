import { useNavigate, useOutletContext } from "react-router-dom";
import PatientDocumentsPanel from "../../components/documents/PatientDocumentsPanel";

export default function WorkspaceDocuments() {
  const navigate = useNavigate();
  const { patientId, reloadWorkspace } = useOutletContext();

  return (
    <PatientDocumentsPanel
      patientId={patientId}
      onDataChanged={reloadWorkspace}
      onNavigateToFacts={() => navigate(`/admin/patient/${patientId}/facts`)}
    />
  );
}
