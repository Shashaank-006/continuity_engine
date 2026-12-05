import { useOutletContext } from "react-router-dom";
import CrossDocumentView from "../../components/intelligence/CrossDocumentView";

export default function WorkspaceIntelligence() {
  const { patientId } = useOutletContext();

  return <CrossDocumentView patientId={patientId} />;
}
