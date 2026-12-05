import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ArrowLeft, Info, Loader2 } from "lucide-react";
import AuthLayout from "../../components/auth/AuthLayout";
import Button from "../../components/common/Button";
import { mockForgotPassword } from "../../services/authService";

export default function ForgotPassword() {
  const location = useLocation();
  const [email, setEmail] = useState(location.state?.email || "");
  const [emailError, setEmailError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [resultMessage, setResultMessage] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailError("");
    setResultMessage("");
    setSubmitting(true);

    try {
      const res = await mockForgotPassword({ email });
      setResultMessage(res.message);
    } catch (err) {
      setEmailError(
        err.validationErrors?.email ||
          err.message ||
          "Enter a valid email address."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Password Recovery"
      subtitle="Enter the email address associated with your Continuity Engine account."
    >
      <form onSubmit={handleSubmit} className="card-body page-stack" noValidate>
        {resultMessage && (
          <div className="alert alert-info" role="status">
            <Info size={18} className="alert-icon" />
            <div className="alert-content">{resultMessage}</div>
          </div>
        )}

        <div className="form-group">
          <label htmlFor="forgot-email" className="form-label">
            Email Address
          </label>
          <input
            id="forgot-email"
            type="email"
            className="form-input"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (emailError) setEmailError("");
            }}
            placeholder="e.g., name@example.com"
            autoComplete="email"
            disabled={submitting}
            required
          />
          {emailError && <span className="form-error">{emailError}</span>}
        </div>

        <Button type="submit" variant="primary" disabled={submitting}>
          {submitting ? (
            <>
              <Loader2 size={15} className="spinner" />
              Checking...
            </>
          ) : (
            "Check Password Recovery Status"
          )}
        </Button>
      </form>

      <div className="auth-footer-switch">
        <Link
          to="/login"
          state={{ role: location.state?.role }}
          className="auth-link"
          style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeft size={14} />
          Back to Login
        </Link>
      </div>
    </AuthLayout>
  );
}
