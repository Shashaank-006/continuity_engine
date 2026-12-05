import { useNavigate, useOutletContext } from "react-router-dom";
import PatientBriefingView from "../../components/intelligence/PatientBriefingView";

export default function WorkspaceBriefing() {
  const navigate = useNavigate();
  const { patientId } = useOutletContext();

  return (
    <PatientBriefingView
      patientId={patientId}
      onGoToFacts={() => navigate(`/admin/patient/${patientId}/facts`)}
    />
  );
}
