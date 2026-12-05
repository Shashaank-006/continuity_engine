import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Menu, UserCheck } from "lucide-react";
import { checkDbHealth, checkHealth } from "../../api/healthApi";
import { getPatient } from "../../api/patientApi";
import { ROLES, useRole } from "../../context/RoleContext";

function derivePageMeta(pathname, portal) {
  if (portal === ROLES.PATIENT) {
    if (pathname === "/patient/dashboard" || pathname === "/patient") {
      return {
        title: "My Overview",
        breadcrumbs: [
          { label: "Patient Portal" },
          { label: "My Overview" },
        ],
      };
    }
    if (pathname === "/patient/documents") {
      return {
        title: "My Documents",
        breadcrumbs: [
          { label: "My Overview", to: "/patient/dashboard" },
          { label: "My Documents" },
        ],
      };
    }
    if (pathname === "/patient/medical-history") {
      return {
        title: "My Medical History",
        breadcrumbs: [
          { label: "My Overview", to: "/patient/dashboard" },
          { label: "My Medical History" },
        ],
      };
    }
    if (pathname === "/patient/timeline") {
      return {
        title: "My Timeline",
        breadcrumbs: [
          { label: "My Overview", to: "/patient/dashboard" },
          { label: "My Timeline" },
        ],
      };
    }
    if (pathname === "/patient/briefing") {
      return {
        title: "My AI Patient Briefing",
        breadcrumbs: [
          { label: "My Overview", to: "/patient/dashboard" },
          { label: "My AI Patient Briefing" },
        ],
      };
    }
    return {
      title: "Patient Portal",
      breadcrumbs: [{ label: "My Overview", to: "/patient/dashboard" }],
    };
  }

  if (pathname === "/admin/dashboard" || pathname === "/admin") {
    return {
      title: "Dashboard",
      breadcrumbs: [{ label: "Hospital Admin" }, { label: "Dashboard" }],
    };
  }
  if (pathname === "/admin/add-patient") {
    return {
      title: "Add Patient",
      breadcrumbs: [
        { label: "Dashboard", to: "/admin/dashboard" },
        { label: "Add Patient" },
      ],
    };
  }
  if (pathname.startsWith("/admin/patient/")) {
    const parts = pathname.split("/").filter(Boolean);
    const idSeg = parts[2] ? `#${parts[2]}` : "Patient";
    const sectionSeg = parts[3] || "overview";
    const sectionLabels = {
      overview: "Overview",
      documents: "Documents",
      facts: "Clinical Facts",
      timeline: "Medical Timeline",
      intelligence: "Cross-Document Intelligence",
      "ai-comparison": "AI Comparison",
      briefing: "AI Patient Briefing",
    };
    const sectionLabel = sectionLabels[sectionSeg] || "Workspace";
    return {
      title: `Patient Workspace — ${sectionLabel}`,
      breadcrumbs: [
        { label: "Dashboard", to: "/admin/dashboard" },
        {
          label: `Patient ${idSeg}`,
          to: parts[2] ? `/admin/patient/${parts[2]}/overview` : "/admin/dashboard",
        },
        { label: sectionLabel },
      ],
    };
  }
  if (pathname === "/admin/documents") {
    return {
      title: "Documents",
      breadcrumbs: [
        { label: "Dashboard", to: "/admin/dashboard" },
        { label: "Documents" },
      ],
    };
  }
  if (pathname === "/admin/facts") {
    return {
      title: "Clinical Fact Review",
      breadcrumbs: [
        { label: "Dashboard", to: "/admin/dashboard" },
        { label: "Clinical Fact Review" },
      ],
    };
  }
  return {
    title: "Continuity Engine",
    breadcrumbs: [{ label: "Dashboard", to: "/admin/dashboard" }],
  };
}

export default function Header({ portal = ROLES.ADMIN, onOpenMobileMenu }) {
  const location = useLocation();
  const { patientPortalId, setPatientPortalId } = useRole();

  const [apiStatus, setApiStatus] = useState("checking");
  const [portalPatient, setPortalPatient] = useState(null);

  useEffect(() => {
    let active = true;
    async function probe() {
      try {
        await checkHealth();
        await checkDbHealth();
        if (active) setApiStatus("online");
      } catch {
        if (active) setApiStatus("offline");
      }
    }
    probe();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (portal !== ROLES.PATIENT || !patientPortalId) {
      setPortalPatient(null);
      return () => {
        active = false;
      };
    }
    getPatient(patientPortalId)
      .then((data) => {
        if (active) setPortalPatient(data);
      })
      .catch(() => {
        if (active) setPortalPatient(null);
      });
    return () => {
      active = false;
    };
  }, [portal, patientPortalId]);

  const isPatientPortal = portal === ROLES.PATIENT;
  const meta = derivePageMeta(location.pathname, portal);

  return (
    <header className="top-header">
      <div className="header-left">
        <button
          type="button"
          className="mobile-menu-btn"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        <div className="header-title-block">
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            {meta.breadcrumbs.map((crumb, index) => (
              <span
                key={`${crumb.label}-${index}`}
                className="breadcrumb-item"
              >
                {index > 0 && <ChevronRight size={12} />}
                {crumb.to ? (
                  <Link to={crumb.to} className="breadcrumb-link">
                    {crumb.label}
                  </Link>
                ) : (
                  <span>{crumb.label}</span>
                )}
              </span>
            ))}
          </nav>
          <h1 className="header-page-title">{meta.title}</h1>
        </div>
      </div>

      <div className="header-right">
        {isPatientPortal && (
          <>
            <span className="badge badge-info">Read-Only View</span>
            {portalPatient && (
              <div className="patient-selector-wrap">
                <UserCheck size={14} color="#0f766e" />
                <span className="patient-selector-label">
                  {portalPatient.display_name} (
                  <span className="mono">{portalPatient.patient_reference}</span>
                  )
                </span>
                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ padding: "2px 8px", fontSize: 12 }}
                  onClick={() => setPatientPortalId(null)}
                >
                  Change ID
                </button>
              </div>
            )}
          </>
        )}

        <div
          className="health-pill"
          title={
            apiStatus === "online"
              ? "FastAPI & PostgreSQL connected"
              : apiStatus === "offline"
              ? "FastAPI backend unreachable"
              : "Checking API connectivity"
          }
        >
          <span
            className={`health-dot ${
              apiStatus === "online"
                ? "online"
                : apiStatus === "offline"
                ? "offline"
                : ""
            }`.trim()}
          />
          <span>
            {apiStatus === "online"
              ? "API Connected"
              : apiStatus === "offline"
              ? "API Offline"
              : "Checking API"}
          </span>
        </div>
      </div>
    </header>
  );
}
