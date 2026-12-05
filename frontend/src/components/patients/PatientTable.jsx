import { ArrowRight, Edit2, Trash2 } from "lucide-react";
import Button from "../common/Button";

export default function PatientTable({
  patients,
  onOpenWorkspace,
  onEdit,
  onDelete,
}) {
  return (
    <div className="card">
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th>
              <th>Patient Reference</th>
              <th>Display Name</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {patients.map((patient) => (
              <tr key={patient.id}>
                <td className="mono">#{patient.id}</td>
                <td className="mono">{patient.patient_reference}</td>
                <td>
                  <strong>{patient.display_name}</strong>
                </td>
                <td>
                  <div className="toolbar-group">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => onOpenWorkspace(patient)}
                    >
                      Open Workspace
                      <ArrowRight size={14} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => onEdit(patient)}
                      aria-label={`Edit ${patient.display_name}`}
                    >
                      <Edit2 size={14} />
                      Edit
                    </Button>
                    <Button
                      variant="danger-outline"
                      size="sm"
                      onClick={() => onDelete(patient)}
                      aria-label={`Delete ${patient.display_name}`}
                    >
                      <Trash2 size={14} />
                      Delete
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
