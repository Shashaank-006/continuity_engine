import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { getPatients } from "../api/patientApi";

const PatientContext = createContext(null);

const STORAGE_KEY = "continuity_selected_patient_id";

export function PatientProvider({ children }) {
  const [patients, setPatients] = useState([]);
  const [selectedPatientId, setSelectedPatientIdState] = useState(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? Number(saved) : null;
  });
  const [loadingPatients, setLoadingPatients] = useState(true);
  const [patientsError, setPatientsError] = useState("");

  const refreshPatients = useCallback(async () => {
    setLoadingPatients(true);
    setPatientsError("");
    try {
      const list = await getPatients();
      setPatients(list);

      setSelectedPatientIdState((currentId) => {
        if (currentId && list.some((p) => p.id === Number(currentId))) {
          return Number(currentId);
        }
        const nextId = list.length > 0 ? list[0].id : null;
        if (nextId) {
          localStorage.setItem(STORAGE_KEY, String(nextId));
        } else {
          localStorage.removeItem(STORAGE_KEY);
        }
        return nextId;
      });
    } catch (err) {
      setPatientsError(err.friendlyMessage || "Failed to load patients.");
    } finally {
      setLoadingPatients(false);
    }
  }, []);

  useEffect(() => {
    refreshPatients();
  }, [refreshPatients]);

  const setSelectedPatientId = useCallback((id) => {
    if (!id) {
      setSelectedPatientIdState(null);
      localStorage.removeItem(STORAGE_KEY);
      return;
    }
    const numericId = Number(id);
    setSelectedPatientIdState(numericId);
    localStorage.setItem(STORAGE_KEY, String(numericId));
  }, []);

  const selectedPatient =
    patients.find((p) => p.id === Number(selectedPatientId)) || null;

  return (
    <PatientContext.Provider
      value={{
        patients,
        selectedPatientId,
        selectedPatient,
        setSelectedPatientId,
        loadingPatients,
        patientsError,
        refreshPatients,
      }}
    >
      {children}
    </PatientContext.Provider>
  );
}

export function usePatientContext() {
  const ctx = useContext(PatientContext);
  if (!ctx) {
    throw new Error("usePatientContext must be used within a PatientProvider");
  }
  return ctx;
}
