import { Users } from "lucide-react";
import { useNavigate } from "react-router-dom";
import EmptyState from "./EmptyState";
import Button from "./Button";

export default function NoPatientSelected({
  title = "No patient selected",
  description = "Create or select a patient record to view documents, clinical facts, timeline reconstruction, and AI briefings.",
  actionLabel = "Go to Patients",
  actionTo = "/admin/patients",
  hideAction = false,
}) {
  const navigate = useNavigate();

  return (
    <div className="card">
      <EmptyState
        icon={Users}
        title={title}
        description={description}
        action={
          !hideAction && (
            <Button variant="primary" onClick={() => navigate(actionTo)}>
              {actionLabel}
            </Button>
          )
        }
      />
    </div>
  );
}
