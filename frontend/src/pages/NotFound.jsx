import { Link } from "react-router-dom";
import { FileQuestion } from "lucide-react";
import EmptyState from "../components/common/EmptyState";
import { ROLES, useRole } from "../context/RoleContext";

export default function NotFound() {
  const { role } = useRole();
  const homePath =
    role === ROLES.ADMIN
      ? "/admin/dashboard"
      : role === ROLES.PATIENT
      ? "/patient/dashboard"
      : "/login";

  return (
    <div className="card">
      <EmptyState
        icon={FileQuestion}
        title="Page not found"
        description="The requested Continuity Engine view does not exist."
        action={
          <Link to={homePath} className="btn btn-primary">
            Return Home
          </Link>
        }
      />
    </div>
  );
}
