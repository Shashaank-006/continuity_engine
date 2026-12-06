import { Navigate } from "react-router-dom";
import { ROLES, useRole } from "../../context/RoleContext";

/**
 * Frontend-only route guard enforcing UI separation between Hospital Admin
 * and Patient experiences. Note: this is not a substitute for backend auth.
 */
export default function RoleGuard({ allowedRole, children }) {
  const { role, accessToken } = useRole();

  if (!role || !accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (role !== allowedRole) {
    return (
      <Navigate
        to={role === ROLES.PATIENT ? "/patient/dashboard" : "/admin/dashboard"}
        replace
      />
    );
  }

  return children;
}
