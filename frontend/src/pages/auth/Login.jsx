import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import RoleAccountSelector from "../../components/auth/RoleAccountSelector";
import PasswordInput from "../../components/auth/PasswordInput";
import Button from "../../components/common/Button";
import { useRole } from "../../context/RoleContext";
import { useToast } from "../../context/ToastContext";
import { ACCOUNT_TYPES, mockLogin } from "../../services/authService";

function resolveInitialRole(location) {
  const stateRole = location.state?.role;
  if (stateRole === ACCOUNT_TYPES.ADMIN || stateRole === ACCOUNT_TYPES.PATIENT) {
    return stateRole;
  }
  const paramRole = new URLSearchParams(location.search).get("role");
  if (paramRole === ACCOUNT_TYPES.ADMIN || paramRole === ACCOUNT_TYPES.PATIENT) {
    return paramRole;
  }
  return ACCOUNT_TYPES.ADMIN;
}

export default function Login() {
  const location = useLocation();
  const navigate = useNavigate();
  const notify = useToast();
  const { setDemoSession } = useRole();

  const [selectedRole, setSelectedRole] = useState(() =>
    resolveInitialRole(location)
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [patientIdentifier, setPatientIdentifier] = useState(
    () => location.state?.patientIdentifier || ""
  );
  const [rememberMe, setRememberMe] = useState(false);

  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isPatient = selectedRole === ACCOUNT_TYPES.PATIENT;

  const handleRoleChange = (nextRole) => {
    setSelectedRole(nextRole);
    setFieldErrors({});
    setFormError("");
    setSuccessMessage("");
  };

  const clearFieldError = (field) => {
    if (fieldErrors[field]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSuccessMessage("");
    setFieldErrors({});
    setSubmitting(true);

    try {
      const session = await mockLogin({
        role: selectedRole,
        email,
        password,
        rememberMe,
        patientIdentifier: isPatient ? patientIdentifier : "",
      });

      setDemoSession({
        role: session.role,
        email: session.email,
        rememberMe: session.rememberMe,
        patientId: session.patient?.id || null,
      });

      const targetPath = isPatient ? "/patient/dashboard" : "/admin/dashboard";
      setSuccessMessage(
        isPatient
          ? "Simulated patient sign-in complete. Opening Patient Portal..."
          : "Simulated admin sign-in complete. Opening Hospital Admin Dashboard..."
      );
      notify.success(
        isPatient
          ? "Entered Patient Portal (demo session)."
          : "Entered Hospital Admin Dashboard (demo session)."
      );
      navigate(targetPath, { replace: true });
    } catch (err) {
      if (err.validationErrors) {
        setFieldErrors(err.validationErrors);
      } else {
        setFormError(
          err.friendlyMessage ||
            err.message ||
            "Unable to complete simulated login."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Sign In to Continuity Engine"
      subtitle="Select your account type below to access the Hospital Admin workspace or read-only Patient Portal."
    >
      <form onSubmit={handleSubmit} className="card-body page-stack" noValidate>
        <RoleAccountSelector
          selectedRole={selectedRole}
          onSelectRole={handleRoleChange}
          disabled={submitting}
        />

        <div className="review-target-summary">
          <div className="doc-meta-line">
            <strong>
              {isPatient ? "Patient Portal Access:" : "Hospital Admin Access:"}
            </strong>{" "}
            {isPatient
              ? "Read-only personal health records, verified history, timeline, and AI patient briefing."
              : "Manage hospital patient workspaces, upload medical documents, run OCR/AI extraction, and review clinical facts."}
          </div>
        </div>

        {formError && (
          <div className="alert alert-error" role="alert">
            <div className="alert-content">{formError}</div>
          </div>
        )}

        {successMessage && (
          <div className="alert alert-success" role="status">
            <CheckCircle2 size={18} className="alert-icon" />
            <div className="alert-content">{successMessage}</div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="login-email" className="form-label">
            {isPatient ? "Email Address" : "Work Email Address"}
          </label>
          <input
            id="login-email"
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              clearFieldError("email");
            }}
            placeholder={
              isPatient ? "e.g., patient@example.com" : "e.g., admin@hospital.org"
            }
            autoComplete="email"
            disabled={submitting}
            required
          />
          {fieldErrors.email && (
            <span className="form-error">{fieldErrors.email}</span>
          )}
        </div>

        <PasswordInput
          id="login-password"
          label="Password"
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            clearFieldError("password");
          }}
          placeholder="Enter your password"
          error={fieldErrors.password}
          disabled={submitting}
          autoComplete="current-password"
        />

        {isPatient && (
          <div className="form-group">
            <label htmlFor="login-patient-id" className="form-label">
              Patient ID or Reference (optional for demo)
            </label>
            <input
              id="login-patient-id"
              type="text"
              className="form-input"
              value={patientIdentifier}
              onChange={(e) => setPatientIdentifier(e.target.value)}
              placeholder="e.g., 2 or PAT-2026-001"
              disabled={submitting}
            />
            <span className="form-hint">
              If provided, loads that existing patient record on sign-in. Leave
              blank to enter your Patient ID/Reference inside the portal.
            </span>
          </div>
        )}

        <div className="auth-row-between">
          <label className="toggle-label">
            <input
              type="checkbox"
              className="toggle-checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={submitting}
            />
            <span>Remember me (demo preference)</span>
          </label>

          <Link
            to="/forgot-password"
            state={{ role: selectedRole, email }}
            className="auth-link"
          >
            Forgot password?
          </Link>
        </div>

        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={15} className="spinner" />
              Signing in...
            </>
          ) : (
            <>
              {isPatient
                ? "Sign In to Patient Portal"
                : "Sign In as Hospital Admin"}
              <ArrowRight size={15} />
            </>
          )}
        </Button>

        <span className="form-hint" style={{ textAlign: "center" }}>
          Demo notice: Enter any valid email and password to preview the
          frontend workflow.
        </span>
      </form>

      <div className="auth-footer-switch">
        Don&apos;t have an account?{" "}
        <Link
          to="/signup"
          state={{ role: selectedRole }}
          className="auth-link"
        >
          Sign up
        </Link>
      </div>
    </AuthLayout>
  );
}
