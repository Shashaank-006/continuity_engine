import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { LayoutGrid, List, Plus, Users } from "lucide-react";
import Button from "../components/common/Button";
import SearchBar from "../components/common/SearchBar";
import LoadingSpinner from "../components/common/LoadingSpinner";
import EmptyState from "../components/common/EmptyState";
import ErrorMessage from "../components/common/ErrorMessage";
import ConfirmDialog from "../components/common/ConfirmDialog";
import PatientTable from "../components/patients/PatientTable";
import PatientCard from "../components/patients/PatientCard";
import PatientFormModal from "../components/patients/PatientFormModal";
import {
  createPatient,
  deletePatient,
  updatePatient,
} from "../api/patientApi";
import { usePatientContext } from "../context/PatientContext";
import { useToast } from "../context/ToastContext";

export default function Patients() {
  const navigate = useNavigate();
  const notify = useToast();
  const {
    patients,
    loadingPatients,
    patientsError,
    refreshPatients,
    setSelectedPatientId,
  } = usePatientContext();

  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState("table");

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingPatient, setEditingPatient] = useState(null);
  const [submittingForm, setSubmittingForm] = useState(false);

  const [patientToDelete, setPatientToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filteredPatients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        p.patient_reference.toLowerCase().includes(q) ||
        String(p.id).includes(q)
    );
  }, [patients, searchQuery]);

  const handleOpenWorkspace = (patient) => {
    setSelectedPatientId(patient.id);
    navigate(`/admin/patients/${patient.id}`);
  };

  const handleOpenCreate = () => {
    setEditingPatient(null);
    setFormModalOpen(true);
  };

  const handleOpenEdit = (patient) => {
    setEditingPatient(patient);
    setFormModalOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    setSubmittingForm(true);
    try {
      if (editingPatient) {
        const updated = await updatePatient(editingPatient.id, payload);
        notify.success(`Updated patient "${updated.display_name}".`);
      } else {
        const created = await createPatient(payload);
        setSelectedPatientId(created.id);
        notify.success(
          `Registered "${created.display_name}" with ID ${created.patient_reference}.`
        );
      }
      setFormModalOpen(false);
      await refreshPatients();
    } finally {
      setSubmittingForm(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!patientToDelete) return;
    setDeleting(true);
    try {
      await deletePatient(patientToDelete.id);
      notify.success(`Deleted patient "${patientToDelete.display_name}".`);
      setPatientToDelete(null);
      await refreshPatients();
    } catch (err) {
      notify.error(
        err.friendlyMessage ||
          "Could not delete patient. Ensure all associated documents are removed first."
      );
      setPatientToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="page-stack">
      <div className="page-toolbar">
        <SearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by name or patient reference..."
          ariaLabel="Search patients"
        />

        <div className="toolbar-group">
          <div className="filter-pill-group" role="group" aria-label="Layout">
            <button
              type="button"
              className={`filter-pill ${viewMode === "table" ? "active" : ""}`}
              onClick={() => setViewMode("table")}
            >
              <List size={13} /> Table
            </button>
            <button
              type="button"
              className={`filter-pill ${viewMode === "cards" ? "active" : ""}`}
              onClick={() => setViewMode("cards")}
            >
              <LayoutGrid size={13} /> Cards
            </button>
          </div>

          <Button variant="primary" onClick={handleOpenCreate}>
            <Plus size={16} />
            Add Patient
          </Button>
        </div>
      </div>

      {loadingPatients && <LoadingSpinner label="Loading patient registry..." />}

      {!loadingPatients && patientsError && (
        <ErrorMessage
          title="Could not load patients"
          message={patientsError}
          onRetry={refreshPatients}
        />
      )}

      {!loadingPatients && !patientsError && patients.length === 0 && (
        <div className="card">
          <EmptyState
            icon={Users}
            title="No patients registered yet"
            description="Create a patient record with a unique patient reference to start uploading medical documents and reconstructing history."
            action={
              <Button variant="primary" onClick={handleOpenCreate}>
                <Plus size={15} />
                Register First Patient
              </Button>
            }
          />
        </div>
      )}

      {!loadingPatients &&
        !patientsError &&
        patients.length > 0 &&
        filteredPatients.length === 0 && (
          <div className="card">
            <EmptyState
              icon={Users}
              title="No matching patients"
              description="No patients matched your search query."
            />
          </div>
        )}

      {!loadingPatients &&
        !patientsError &&
        filteredPatients.length > 0 &&
        viewMode === "table" && (
          <PatientTable
            patients={filteredPatients}
            onOpenWorkspace={handleOpenWorkspace}
            onEdit={handleOpenEdit}
            onDelete={setPatientToDelete}
          />
        )}

      {!loadingPatients &&
        !patientsError &&
        filteredPatients.length > 0 &&
        viewMode === "cards" && (
          <div className="patients-grid">
            {filteredPatients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                onOpenWorkspace={handleOpenWorkspace}
                onEdit={handleOpenEdit}
                onDelete={setPatientToDelete}
              />
            ))}
          </div>
        )}

      <PatientFormModal
        isOpen={formModalOpen}
        onClose={() => setFormModalOpen(false)}
        onSubmit={handleFormSubmit}
        initialPatient={editingPatient}
        isSubmitting={submittingForm}
      />

      <ConfirmDialog
        isOpen={Boolean(patientToDelete)}
        onClose={() => setPatientToDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete Patient Record"
        message={
          patientToDelete
            ? `Delete "${patientToDelete.display_name}" (${patientToDelete.patient_reference})? Note: patients with associated documents cannot be deleted until their documents are removed.`
            : ""
        }
        confirmLabel="Delete Patient"
        isLoading={deleting}
      />
    </div>
  );
}
