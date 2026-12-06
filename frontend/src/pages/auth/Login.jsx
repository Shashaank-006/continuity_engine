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
  const [email, setEmail] = useState(() => location.state?.email || "");
  const [password, setPassword] = useState("");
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
      });

      setDemoSession({
        role: session.role,
        email: session.email,
        fullName: session.fullName,
        rememberMe: session.rememberMe,
        patientId: session.patientId || session.user?.patient_id || null,
        accessToken: session.accessToken,
        user: session.user,
      });

      const targetPath = isPatient ? "/patient/dashboard" : "/admin/dashboard";
      setSuccessMessage(
        isPatient
          ? "Patient sign-in complete. Opening Patient Portal..."
          : "Admin sign-in complete. Opening Hospital Admin Dashboard..."
      );
      notify.success(
        isPatient
          ? "Signed in to Patient Portal."
          : "Signed in to Hospital Admin Dashboard."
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

        <div className="auth-row-between">
          <label className="toggle-label">
            <input
              type="checkbox"
              className="toggle-checkbox"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              disabled={submitting}
            />
            <span>Remember me</span>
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
