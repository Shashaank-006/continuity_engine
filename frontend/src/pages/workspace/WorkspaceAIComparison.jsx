import { useOutletContext } from "react-router-dom";
import AIComparisonView from "../../components/intelligence/AIComparisonView";

export default function WorkspaceAIComparison() {
  const { patientId } = useOutletContext();

  return <AIComparisonView patientId={patientId} />;
}
