import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ArrowRight, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import RoleAccountSelector from "../../components/auth/RoleAccountSelector";
import PasswordInput from "../../components/auth/PasswordInput";
import SignupSuccessCard from "../../components/auth/SignupSuccessCard";
import Button from "../../components/common/Button";
import { ACCOUNT_TYPES, mockSignup } from "../../services/authService";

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

const INITIAL_VALUES = {
  fullName: "",
  hospitalName: "",
  designation: "",
  contactNumber: "",
  patientReference: "",
  email: "",
  password: "",
  confirmPassword: "",
};

export default function Signup() {
  const location = useLocation();
  const navigate = useNavigate();

  const [selectedRole, setSelectedRole] = useState(() =>
    resolveInitialRole(location)
  );
  const [values, setValues] = useState(INITIAL_VALUES);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [signupResult, setSignupResult] = useState(null);

  const isPatient = selectedRole === ACCOUNT_TYPES.PATIENT;

  const handleRoleChange = (nextRole) => {
    setSelectedRole(nextRole);
    setFieldErrors({});
    setFormError("");
  };

  const updateField = (field, nextValue) => {
    setValues((prev) => ({ ...prev, [field]: nextValue }));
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
    setFieldErrors({});
    setSubmitting(true);

    try {
      const result = await mockSignup({
        role: selectedRole,
        values,
      });
      setSignupResult(result);
    } catch (err) {
      if (err.validationErrors) {
        setFieldErrors(err.validationErrors);
      } else {
        setFormError(
          err.friendlyMessage ||
            err.message ||
            "Unable to validate registration details."
        );
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create a Continuity Engine Account"
      subtitle="Register a Hospital Admin workspace or Patient Portal account."
    >
      {signupResult ? (
        <SignupSuccessCard
          result={signupResult}
          onGoToLogin={() =>
            navigate("/login", {
              state: {
                role: selectedRole,
                email: signupResult.email,
                patientIdentifier:
                  selectedRole === ACCOUNT_TYPES.PATIENT
                    ? signupResult.patientIdentifier
                    : "",
              },
            })
          }
        />
      ) : (
        <form onSubmit={handleSubmit} className="card-body page-stack" noValidate>
          <RoleAccountSelector
            selectedRole={selectedRole}
            onSelectRole={handleRoleChange}
            disabled={submitting}
          />

          {formError && (
            <div className="alert alert-error" role="alert">
              <div className="alert-content">{formError}</div>
            </div>
          )}

          <div className="form-group">
            <label htmlFor="signup-full-name" className="form-label">
              Full Name
            </label>
            <input
              id="signup-full-name"
              type="text"
              className="form-input"
              value={values.fullName}
              onChange={(e) => updateField("fullName", e.target.value)}
              placeholder={
                isPatient ? "e.g., Eleanor Vance" : "e.g., Dr. Jordan Hayes"
              }
              autoComplete="name"
              disabled={submitting}
              required
            />
            {fieldErrors.fullName && (
              <span className="form-error">{fieldErrors.fullName}</span>
            )}
          </div>

          {!isPatient ? (
            <>
              <div className="form-group">
                <label htmlFor="signup-hospital-name" className="form-label">
                  Hospital Name
                </label>
                <input
                  id="signup-hospital-name"
                  type="text"
                  className="form-input"
                  value={values.hospitalName}
                  onChange={(e) => updateField("hospitalName", e.target.value)}
                  placeholder="e.g., St. Jude Regional Medical Center"
                  disabled={submitting}
                  required
                />
                {fieldErrors.hospitalName && (
                  <span className="form-error">{fieldErrors.hospitalName}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="signup-work-email" className="form-label">
                  Work Email
                </label>
                <input
                  id="signup-work-email"
                  type="email"
                  className="form-input"
                  value={values.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="e.g., admin@hospital.org"
                  autoComplete="email"
                  disabled={submitting}
                  required
                />
                {fieldErrors.email && (
                  <span className="form-error">{fieldErrors.email}</span>
                )}
              </div>

              <div className="overview-two-col">
                <div className="form-group">
                  <label htmlFor="signup-designation" className="form-label">
                    Designation (optional)
                  </label>
                  <input
                    id="signup-designation"
                    type="text"
                    className="form-input"
                    value={values.designation}
                    onChange={(e) => updateField("designation", e.target.value)}
                    placeholder="e.g., Health Records Officer"
                    disabled={submitting}
                  />
                </div>

                <div className="form-group">
                  <label htmlFor="signup-contact" className="form-label">
                    Contact Number (optional)
                  </label>
                  <input
                    id="signup-contact"
                    type="tel"
                    className="form-input"
                    value={values.contactNumber}
                    onChange={(e) =>
                      updateField("contactNumber", e.target.value)
                    }
                    placeholder="e.g., +1 555 010 2030"
                    disabled={submitting}
                  />
                  {fieldErrors.contactNumber && (
                    <span className="form-error">
                      {fieldErrors.contactNumber}
                    </span>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <div className="form-group">
                <label htmlFor="signup-patient-email" className="form-label">
                  Email Address
                </label>
                <input
                  id="signup-patient-email"
                  type="email"
                  className="form-input"
                  value={values.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  placeholder="e.g., patient@example.com"
                  autoComplete="email"
                  disabled={submitting}
                  required
                />
                {fieldErrors.email && (
                  <span className="form-error">{fieldErrors.email}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="signup-patient-ref" className="form-label">
                  Existing Patient Reference ID (optional)
                </label>
                <input
                  id="signup-patient-ref"
                  type="text"
                  className="form-input mono"
                  value={values.patientReference}
                  onChange={(e) =>
                    updateField("patientReference", e.target.value)
                  }
                  placeholder="e.g., TEST001 or CE-20261128-4B2FCB53"
                  disabled={submitting}
                />
                <span className="form-hint">
                  If your hospital already registered you, enter your Patient
                  Reference ID to link your existing records. Otherwise leave
                  blank to create a new profile.
                </span>
              </div>
            </>
          )}

          <PasswordInput
            id="signup-password"
            label="Password"
            value={values.password}
            onChange={(e) => updateField("password", e.target.value)}
            placeholder="Minimum 8 characters"
            hint="At least 8 characters including a letter and a number."
            error={fieldErrors.password}
            disabled={submitting}
            autoComplete="new-password"
          />

          <PasswordInput
            id="signup-confirm-password"
            label="Confirm Password"
            value={values.confirmPassword}
            onChange={(e) => updateField("confirmPassword", e.target.value)}
            placeholder="Re-enter your password"
            error={fieldErrors.confirmPassword}
            disabled={submitting}
            autoComplete="new-password"
          />

          <Button type="submit" variant="primary" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 size={15} className="spinner" />
                Creating Account...
              </>
            ) : (
              <>
                {isPatient
                  ? "Create Patient Account"
                  : "Create Hospital Admin Account"}
                <ArrowRight size={15} />
              </>
            )}
          </Button>
        </form>
      )}

      <div className="auth-footer-switch">
        Already have an account?{" "}
        <Link
          to="/login"
          state={{ role: selectedRole }}
          className="auth-link"
        >
          Login
        </Link>
      </div>
    </AuthLayout>
  );
}
