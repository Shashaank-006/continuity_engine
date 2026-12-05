import { Building2, User } from "lucide-react";
import { ACCOUNT_TYPES } from "../../services/authService";

export default function RoleAccountSelector({
  selectedRole,
  onSelectRole,
  disabled = false,
}) {
  return (
    <div className="form-group">
      <span className="form-label">Account Type</span>
      <div
        className="role-selector-grid"
        role="radiogroup"
        aria-label="Account Type"
      >
        <button
          type="button"
          role="radio"
          aria-checked={selectedRole === ACCOUNT_TYPES.ADMIN}
          className={`role-option-btn ${
            selectedRole === ACCOUNT_TYPES.ADMIN ? "active" : ""
          }`.trim()}
          onClick={() => onSelectRole(ACCOUNT_TYPES.ADMIN)}
          disabled={disabled}
        >
          <span className="role-option-icon">
            <Building2 size={17} />
          </span>
          <span className="role-option-text">
            <span className="role-option-title">Hospital Admin</span>
            <span className="role-option-sub">
              Hospital &amp; clinical operations
            </span>
          </span>
        </button>

        <button
          type="button"
          role="radio"
          aria-checked={selectedRole === ACCOUNT_TYPES.PATIENT}
          className={`role-option-btn ${
            selectedRole === ACCOUNT_TYPES.PATIENT ? "active" : ""
          }`.trim()}
          onClick={() => onSelectRole(ACCOUNT_TYPES.PATIENT)}
          disabled={disabled}
        >
          <span className="role-option-icon">
            <User size={17} />
          </span>
          <span className="role-option-text">
            <span className="role-option-title">Patient</span>
            <span className="role-option-sub">
              Personal read-only medical portal
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
