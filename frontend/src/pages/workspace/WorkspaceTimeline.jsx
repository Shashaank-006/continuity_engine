import { useOutletContext } from "react-router-dom";
import TimelineView from "../../components/timeline/TimelineView";

export default function WorkspaceTimeline() {
  const { patientId } = useOutletContext();

  return <TimelineView patientId={patientId} />;
}
