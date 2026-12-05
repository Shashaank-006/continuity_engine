import { Activity, Info } from "lucide-react";

export default function AuthLayout({
  title,
  subtitle,
  children,
  footerNotice = "Frontend Demonstration Mode: Authentication, password hashing, and role authorization will be enforced by the FastAPI backend in a later phase.",
}) {
  return (
    <div className="auth-shell">
      <div className="auth-container">
        <div className="role-entry-header">
          <div className="role-entry-brand">
            <div className="brand-mark">
              <Activity size={20} />
            </div>
            <div className="brand-text">
              <span className="brand-name">Continuity Engine</span>
              <span className="brand-tagline">Clinical Record Intelligence</span>
            </div>
          </div>

          <h1 className="role-entry-title">{title}</h1>
          {subtitle && <p className="role-entry-subtitle">{subtitle}</p>}
        </div>

        <section className="card auth-card">{children}</section>

        <div className="alert alert-info">
          <Info size={18} className="alert-icon" />
          <div className="alert-content">{footerNotice}</div>
        </div>
      </div>
    </div>
  );
}
