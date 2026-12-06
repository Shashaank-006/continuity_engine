import { useCallback, useEffect, useMemo, useState } from "react";
import { NavLink, Outlet, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  ClipboardCheck,
  Clock,
  Cpu,
  Edit2,
  FileText,
  GitCompare,
  LayoutDashboard,
  Sparkles,
  Trash2,
} from "lucide-react";
import Button from "../../components/common/Button";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import LoadingSpinner from "../../components/common/LoadingSpinner";
import ErrorMessage from "../../components/common/ErrorMessage";
import PatientFormModal from "../../components/patients/PatientFormModal";
import {
  deletePatient,
  getPatient,
  updatePatient,
} from "../../api/patientApi";
import { getPatientDocuments } from "../../api/documentApi";
import { getPatientFacts } from "../../api/clinicalFactApi";
import { getPatientTimeline } from "../../api/timelineApi";
import { useRole } from "../../context/RoleContext";
import { useToast } from "../../context/ToastContext";

export default function PatientWorkspaceLayout() {
  const { patientId } = useParams();
  const numericPatientId = Number(patientId);
  const navigate = useNavigate();
  const notify = useToast();
  const { setAdminLookupPatientId } = useRole();

  const [patient, setPatient] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [facts, setFacts] = useState([]);
  const [verifiedTimeline, setVerifiedTimeline] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [editOpen, setEditOpen] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const loadWorkspace = useCallback(async () => {
    if (!numericPatientId || Number.isNaN(numericPatientId)) {
      setError("Invalid patient identifier.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [patientData, docList, factList, timelineList] = await Promise.all([
        getPatient(numericPatientId),
        getPatientDocuments(numericPatientId),
        getPatientFacts(numericPatientId),
        getPatientTimeline(numericPatientId, false),
      ]);
      setPatient(patientData);
      setDocuments(docList);
      setFacts(factList);
      setVerifiedTimeline(timelineList);
      setAdminLookupPatientId(patientData.id);
    } catch (err) {
      setError(err.friendlyMessage || "Failed to load patient workspace.");
    } finally {
      setLoading(false);
    }
  }, [numericPatientId, setAdminLookupPatientId]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const stats = useMemo(() => {
    const pending = facts.filter(
      (f) => f.verification_status === "pending"
    ).length;
    const verified = facts.filter(
      (f) => f.verification_status === "verified"
    ).length;
    const rejected = facts.filter(
      (f) => f.verification_status === "rejected"
    ).length;
    return {
      documents: documents.length,
      extractedDocs: documents.filter((d) => d.status === "extracted").length,
      facts: facts.length,
      pending,
      verified,
      rejected,
    };
  }, [documents, facts]);

  const handleEditSubmit = async (payload) => {
    setSavingEdit(true);
    try {
      const updated = await updatePatient(numericPatientId, payload);
      setPatient(updated);
      notify.success("Patient details updated.");
      setEditOpen(false);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleConfirmDelete = async () => {
    setDeleting(true);
    try {
      await deletePatient(numericPatientId);
      setAdminLookupPatientId(null);
      notify.success(`Deleted patient "${patient?.display_name || numericPatientId}".`);
      setDeleteOpen(false);
      navigate("/admin/add-patient");
    } catch (err) {
      notify.error(
        err.friendlyMessage ||
          "Could not delete patient. Ensure all associated documents are removed first."
      );
      setDeleteOpen(false);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner label="Loading patient workspace..." />;
  }

  if (error || !patient) {
    return (
      <div className="page-stack">
        <div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate("/admin/add-patient")}
          >
            <ArrowLeft size={14} />
            Back to Add / Identify Patient
          </Button>
        </div>
        <ErrorMessage
          title="Patient Workspace Unavailable"
          message={error || "Patient record not found."}
          onRetry={loadWorkspace}
        />
      </div>
    );
  }

  const base = `/admin/patient/${numericPatientId}`;
  const navItems = [
    { to: `${base}/overview`, label: "Overview", icon: LayoutDashboard },
    {
      to: `${base}/documents`,
      label: "Documents",
      icon: FileText,
      count: stats.documents,
    },
    {
      to: `${base}/facts`,
      label: "Clinical Facts",
      icon: ClipboardCheck,
      count: stats.facts,
    },
    { to: `${base}/timeline`, label: "Medical Timeline", icon: Clock },
    {
      to: `${base}/intelligence`,
      label: "Cross-Document Intelligence",
      icon: GitCompare,
    },
    { to: `${base}/ai-comparison`, label: "AI Comparison", icon: Cpu },
    { to: `${base}/briefing`, label: "AI Patient Briefing", icon: Sparkles },
  ];

  return (
    <div className="page-stack">
      <div className="workspace-banner">
        <div className="workspace-header-row">
          <div>
            <div className="workspace-patient-title">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate("/admin/add-patient")}
                aria-label="Back to Add or Identify Patient"
              >
                <ArrowLeft size={15} />
              </Button>
              <div>
                <h2 className="workspace-patient-name">
                  {patient.display_name}
                </h2>
                <div className="workspace-meta-row">
                  <span className="badge badge-neutral mono">
                    {patient.patient_reference}
                  </span>
                  <span className="badge badge-teal">
                    {patient.preferred_language || "English"}
                  </span>
                  <span className="text-muted mono">ID #{patient.id}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setEditOpen(true)}
                  >
                    <Edit2 size={13} />
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDeleteOpen(true)}
                    title="Delete patient (only when no documents are attached)"
                  >
                    <Trash2 size={13} color="#b91c1c" />
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          </div>

          <div className="workspace-stat-pills">
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.documents}</span>
              <span className="stat-pill-label">Documents</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.facts}</span>
              <span className="stat-pill-label">Extracted Facts</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.pending}</span>
              <span className="stat-pill-label">Pending Review</span>
            </div>
            <div className="stat-pill">
              <span className="stat-pill-value">{stats.verified}</span>
              <span className="stat-pill-label">Verified Facts</span>
            </div>
          </div>
        </div>

        <nav className="tabs-bar" aria-label="Patient workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `tab-btn ${isActive ? "active" : ""}`.trim()
                }
              >
                <Icon size={15} />
                <span>{item.label}</span>
                {item.count !== undefined && (
                  <span className="tab-count">{item.count}</span>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>

      <Outlet
        context={{
          patient,
          patientId: numericPatientId,
          documents,
          facts,
          verifiedTimeline,
          stats,
          reloadWorkspace: loadWorkspace,
        }}
      />

      <PatientFormModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        onSubmit={handleEditSubmit}
        initialPatient={patient}
        isSubmitting={savingEdit}
      />

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Delete Patient Record"
        message={`Delete "${patient.display_name}" (${patient.patient_reference})? Note: patients with associated documents cannot be deleted until their documents are removed.`}
        confirmLabel="Delete Patient"
        isLoading={deleting}
      />
    </div>
  );
}
