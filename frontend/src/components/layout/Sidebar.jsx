import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  UserPlus,
  FileText,
  ClipboardCheck,
  Clock,
  Sparkles,
  PanelLeftClose,
  PanelLeftOpen,
  Activity,
  HeartPulse,
  ArrowLeftRight,
} from "lucide-react";
import { ROLES, useRole } from "../../context/RoleContext";

const ADMIN_NAV_ITEMS = [
  {
    to: "/admin/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  { to: "/admin/add-patient", label: "Add Patient", icon: UserPlus },
  { to: "/admin/documents", label: "Documents", icon: FileText },
  {
    to: "/admin/facts",
    label: "Clinical Fact Review",
    icon: ClipboardCheck,
  },
];

const PATIENT_NAV_ITEMS = [
  {
    to: "/patient/dashboard",
    label: "My Overview",
    icon: LayoutDashboard,
    end: true,
  },
  { to: "/patient/documents", label: "My Documents", icon: FileText },
  {
    to: "/patient/medical-history",
    label: "My Medical History",
    icon: HeartPulse,
  },
  { to: "/patient/timeline", label: "My Timeline", icon: Clock },
  {
    to: "/patient/briefing",
    label: "My AI Patient Briefing",
    icon: Sparkles,
  },
];

export default function Sidebar({
  portal = ROLES.ADMIN,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const navigate = useNavigate();
  const { clearRole, demoUser } = useRole();

  const isPatientPortal = portal === ROLES.PATIENT;
  const navItems = isPatientPortal ? PATIENT_NAV_ITEMS : ADMIN_NAV_ITEMS;
  const homePath = isPatientPortal
    ? "/patient/dashboard"
    : "/admin/dashboard";

  const handleSwitchRole = () => {
    onCloseMobile();
    clearRole();
    navigate("/login");
  };

  return (
    <>
      <div
        className={`sidebar-overlay ${mobileOpen ? "open" : ""}`}
        onClick={onCloseMobile}
      />
      <aside
        className={`sidebar ${collapsed ? "collapsed" : ""} ${
          mobileOpen ? "mobile-open" : ""
        }`.trim()}
        aria-label="Primary navigation"
      >
        <div className="sidebar-brand">
          <NavLink
            to={homePath}
            className="brand-link"
            onClick={onCloseMobile}
            title="Continuity Engine"
          >
            <div className="brand-mark">
              <Activity size={18} />
            </div>
            <div className="brand-text">
              <span className="brand-name">Continuity Engine</span>
              <span className="brand-tagline">
                {isPatientPortal
                  ? "Personal Health Portal"
                  : "Hospital Record Intelligence"}
              </span>
            </div>
          </NavLink>
          <button
            type="button"
            className="sidebar-collapse-btn"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <PanelLeftOpen size={15} />
            ) : (
              <PanelLeftClose size={15} />
            )}
          </button>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">
            {isPatientPortal ? "Patient Portal" : "Hospital Operations"}
          </div>
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={onCloseMobile}
                className={({ isActive }) =>
                  `nav-item ${isActive ? "active" : ""}`.trim()
                }
                title={collapsed ? item.label : undefined}
              >
                <Icon size={18} className="nav-item-icon" />
                <span className="nav-item-label">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <div className="user-avatar">
              {isPatientPortal ? "PT" : "HA"}
            </div>
            <div className="sidebar-user-meta">
              <div className="sidebar-user-name">
                {isPatientPortal ? "Patient" : "Hospital Admin"}
              </div>
              <div className="sidebar-user-role">
                {demoUser?.email ||
                  (isPatientPortal
                    ? "Read-Only Demo View"
                    : "Healthcare Institution")}
              </div>
            </div>
          </div>

          <button
            type="button"
            className="btn btn-secondary btn-sm sidebar-switch-btn"
            onClick={handleSwitchRole}
            title="Sign out / Switch Role"
          >
            <ArrowLeftRight size={14} />
            <span className="sidebar-switch-label">Sign Out / Switch</span>
          </button>
        </div>
      </aside>
    </>
  );
}
