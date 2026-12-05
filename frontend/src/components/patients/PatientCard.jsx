import { ArrowRight, Edit2, Trash2 } from "lucide-react";
import Button from "../common/Button";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "PT";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export default function PatientCard({
  patient,
  onOpenWorkspace,
  onEdit,
  onDelete,
}) {
  return (
    <article className="patient-card">
      <div className="patient-card-top">
        <div className="patient-identity">
          <div className="patient-avatar">{getInitials(patient.display_name)}</div>
          <div>
            <div className="patient-name">{patient.display_name}</div>
            <div className="patient-ref">{patient.patient_reference}</div>
          </div>
        </div>
        <span className="badge badge-neutral mono">ID #{patient.id}</span>
      </div>

      <div className="patient-card-actions">
        <Button
          variant="secondary"
          size="sm"
          onClick={() => onOpenWorkspace(patient)}
        >
          Open Workspace
          <ArrowRight size={14} />
        </Button>

        <div className="action-icon-group">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onEdit(patient)}
            title="Edit patient"
            aria-label={`Edit ${patient.display_name}`}
          >
            <Edit2 size={14} />
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onDelete(patient)}
            title="Delete patient"
            aria-label={`Delete ${patient.display_name}`}
          >
            <Trash2 size={14} color="#b91c1c" />
          </Button>
        </div>
      </div>
    </article>
  );
}
