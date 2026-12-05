import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  ArrowRight,
  Building2,
  CheckCircle2,
  Info,
  User,
} from "lucide-react";
import Button from "../components/common/Button";
import { ROLES, useRole } from "../context/RoleContext";
import { findPatientByIdOrReference } from "../utils/patientLookup";

export default function RoleSelection() {
  const navigate = useNavigate();
  const { setRole, setPatientPortalId, setAdminLookupPatientId } = useRole();

  const [patientInput, setPatientInput] = useState("");
  const [lookupError, setLookupError] = useState("");
  const [lookingUp, setLookingUp] = useState(false);

  const handleSelectAdmin = () => {
    setAdminLookupPatientId(null);
    setRole(ROLES.ADMIN);
    navigate("/admin");
  };

  const handleSelectPatient = async (e) => {
    e.preventDefault();
    setLookupError("");
    const trimmed = patientInput.trim();

    if (!trimmed) {
      setRole(ROLES.PATIENT);
      navigate("/patient/dashboard");
      return;
    }

    setLookingUp(true);
    try {
      const patient = await findPatientByIdOrReference(trimmed);
      setPatientPortalId(patient.id);
      setRole(ROLES.PATIENT);
      navigate("/patient/dashboard");
    } catch (err) {
      setLookupError(
        err.friendlyMessage ||
          err.message ||
          "Could not find a patient with that ID or reference."
      );
    } finally {
      setLookingUp(false);
    }
  };

  return (
    <div className="role-entry-shell">
      <div className="role-entry-container">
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

          <h1 className="role-entry-title">Select Portal Experience</h1>
          <p className="role-entry-subtitle">
            Choose a role below to open either the Hospital Admin operational
            workspace or the read-only Patient personal medical portal.
          </p>
        </div>

        <div className="role-cards-grid">
          <section className="card role-card">
            <div className="role-card-top">
              <div className="role-card-icon">
                <Building2 size={22} />
              </div>
              <span className="badge badge-teal">Healthcare Institution</span>
            </div>

            <div>
              <h2 className="role-card-title">Hospital Admin</h2>
              <p className="role-card-desc">
                Register patients, upload medical documents, run text and AI
                extraction, review clinical facts, and inspect patient-level
                cross-document intelligence.
              </p>
            </div>

            <ul className="role-feature-list">
              <li>
                <CheckCircle2 size={14} />
                <span>Register new patients or locate existing records</span>
              </li>
              <li>
                <CheckCircle2 size={14} />
                <span>Upload prescriptions, lab reports &amp; trigger OCR/AI</span>
              </li>
              <li>
                <CheckCircle2 size={14} />
                <span>Verify, reject, or correct extracted clinical facts</span>
              </li>
              <li>
                <CheckCircle2 size={14} />
                <span>
                  Open individual patient workspaces with intelligence &amp;
                  briefings
                </span>
              </li>
            </ul>

            <div className="role-card-footer">
              <Button variant="primary" onClick={handleSelectAdmin}>
                Enter Hospital Admin
                <ArrowRight size={15} />
              </Button>
            </div>
          </section>

          <form className="card role-card" onSubmit={handleSelectPatient}>
            <div className="role-card-top">
              <div className="role-card-icon role-card-icon-info">
                <User size={22} />
              </div>
              <span className="badge badge-info">Read-Only Portal</span>
            </div>

            <div>
              <h2 className="role-card-title">Patient</h2>
              <p className="role-card-desc">
                Access your personal medical history in a simplified, read-only
                view. Identify your profile using your Patient ID or Reference.
              </p>
            </div>

            <div className="form-group">
              <label htmlFor="entry-patient-id" className="form-label">
                Patient ID or Reference (optional)
              </label>
              <input
                id="entry-patient-id"
                type="text"
                className="form-input"
                value={patientInput}
                onChange={(e) => setPatientInput(e.target.value)}
                placeholder="e.g., 2 or PAT-2026-001"
                disabled={lookingUp}
              />
              <span className="form-hint">
                Leave blank to enter the Patient Portal and identify your
                profile there.
              </span>
              {lookupError && <span className="form-error">{lookupError}</span>}
            </div>

            <ul className="role-feature-list">
              <li>
                <CheckCircle2 size={14} />
                <span>View personal overview, documents, and verified history</span>
              </li>
              <li>
                <CheckCircle2 size={14} />
                <span>Explore your chronological timeline and AI briefing</span>
              </li>
            </ul>

            <div className="role-card-footer">
              <Button type="submit" variant="secondary" disabled={lookingUp}>
                {lookingUp ? "Loading Patient..." : "Enter Patient Portal"}
                <ArrowRight size={15} />
              </Button>
            </div>
          </form>
        </div>

        <div className="alert alert-info">
          <Info size={18} className="alert-icon" />
          <div className="alert-content">
            <strong>Frontend Role Demonstration:</strong> This role selector
            demonstrates the Hospital Admin and Patient workflows without
            authentication, login, or backend access control.
          </div>
        </div>
      </div>
    </div>
  );
}
