import { createContext, useCallback, useContext, useState } from "react";

export const ROLES = {
  ADMIN: "admin",
  PATIENT: "patient",
};

const ROLE_STORAGE_KEY = "continuity_demo_role";
const DEMO_USER_STORAGE_KEY = "continuity_demo_user";
const PATIENT_PORTAL_ID_KEY = "continuity_patient_portal_id";
const ADMIN_LOOKUP_ID_KEY = "continuity_admin_lookup_id";

const RoleContext = createContext(null);

function readStoredRole() {
  const saved =
    localStorage.getItem(ROLE_STORAGE_KEY) ||
    sessionStorage.getItem(ROLE_STORAGE_KEY);
  if (saved === ROLES.ADMIN || saved === ROLES.PATIENT) {
    return saved;
  }
  return null;
}

function readStoredDemoUser() {
  try {
    const raw =
      localStorage.getItem(DEMO_USER_STORAGE_KEY) ||
      sessionStorage.getItem(DEMO_USER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed.email === "string") {
      return {
        email: parsed.email,
        role: parsed.role || null,
        rememberMe: Boolean(parsed.rememberMe),
      };
    }
    return null;
  } catch {
    return null;
  }
}

function readStoredNumericId(key) {
  const saved = localStorage.getItem(key);
  if (!saved) return null;
  const num = Number(saved);
  return Number.isInteger(num) && num > 0 ? num : null;
}

export function RoleProvider({ children }) {
  const [role, setRoleState] = useState(readStoredRole);
  const [demoUser, setDemoUserState] = useState(readStoredDemoUser);
  const [patientPortalId, setPatientPortalIdState] = useState(() =>
    readStoredNumericId(PATIENT_PORTAL_ID_KEY)
  );
  const [adminLookupPatientId, setAdminLookupPatientIdState] = useState(() =>
    readStoredNumericId(ADMIN_LOOKUP_ID_KEY)
  );

  const setRole = useCallback(
    (nextRole, { rememberMe = true } = {}) => {
      localStorage.removeItem(ROLE_STORAGE_KEY);
      sessionStorage.removeItem(ROLE_STORAGE_KEY);

      if (nextRole === ROLES.ADMIN || nextRole === ROLES.PATIENT) {
        if (role !== nextRole) {
          setAdminLookupPatientIdState(null);
          localStorage.removeItem(ADMIN_LOOKUP_ID_KEY);
          localStorage.removeItem("continuity_selected_patient_id");
        }
        setRoleState(nextRole);
        const storage = rememberMe ? localStorage : sessionStorage;
        storage.setItem(ROLE_STORAGE_KEY, nextRole);
      } else {
        setRoleState(null);
      }
    },
    [role]
  );

  const setDemoSession = useCallback(
    ({ role: nextRole, email, rememberMe = false, patientId = null }) => {
      // Clear any previous admin/patient transient state first
      setAdminLookupPatientIdState(null);
      localStorage.removeItem(ADMIN_LOOKUP_ID_KEY);
      localStorage.removeItem("continuity_selected_patient_id");

      localStorage.removeItem(ROLE_STORAGE_KEY);
      sessionStorage.removeItem(ROLE_STORAGE_KEY);
      localStorage.removeItem(DEMO_USER_STORAGE_KEY);
      sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);

      const storage = rememberMe ? localStorage : sessionStorage;
      if (nextRole === ROLES.ADMIN || nextRole === ROLES.PATIENT) {
        setRoleState(nextRole);
        storage.setItem(ROLE_STORAGE_KEY, nextRole);

        // Only store non-sensitive demo display metadata (never passwords)
        const userMeta = {
          email: (email || "").trim(),
          role: nextRole,
          rememberMe: Boolean(rememberMe),
        };
        setDemoUserState(userMeta);
        storage.setItem(DEMO_USER_STORAGE_KEY, JSON.stringify(userMeta));
      }

      if (nextRole === ROLES.PATIENT && patientId) {
        const num = Number(patientId);
        if (Number.isInteger(num) && num > 0) {
          setPatientPortalIdState(num);
          localStorage.setItem(PATIENT_PORTAL_ID_KEY, String(num));
        }
      } else {
        setPatientPortalIdState(null);
        localStorage.removeItem(PATIENT_PORTAL_ID_KEY);
      }
    },
    []
  );

  const clearRole = useCallback(() => {
    setRoleState(null);
    setDemoUserState(null);
    setAdminLookupPatientIdState(null);
    setPatientPortalIdState(null);
    localStorage.removeItem(ROLE_STORAGE_KEY);
    sessionStorage.removeItem(ROLE_STORAGE_KEY);
    localStorage.removeItem(DEMO_USER_STORAGE_KEY);
    sessionStorage.removeItem(DEMO_USER_STORAGE_KEY);
    localStorage.removeItem(ADMIN_LOOKUP_ID_KEY);
    localStorage.removeItem(PATIENT_PORTAL_ID_KEY);
    localStorage.removeItem("continuity_selected_patient_id");
  }, []);

  const setPatientPortalId = useCallback((id) => {
    const num = Number(id);
    if (!id || !Number.isInteger(num) || num <= 0) {
      setPatientPortalIdState(null);
      localStorage.removeItem(PATIENT_PORTAL_ID_KEY);
      return;
    }
    setPatientPortalIdState(num);
    localStorage.setItem(PATIENT_PORTAL_ID_KEY, String(num));
  }, []);

  const setAdminLookupPatientId = useCallback((id) => {
    const num = Number(id);
    if (!id || !Number.isInteger(num) || num <= 0) {
      setAdminLookupPatientIdState(null);
      localStorage.removeItem(ADMIN_LOOKUP_ID_KEY);
      return;
    }
    setAdminLookupPatientIdState(num);
    localStorage.setItem(ADMIN_LOOKUP_ID_KEY, String(num));
  }, []);

  return (
    <RoleContext.Provider
      value={{
        role,
        demoUser,
        setRole,
        setDemoSession,
        clearRole,
        isAdmin: role === ROLES.ADMIN,
        isPatient: role === ROLES.PATIENT,
        patientPortalId,
        setPatientPortalId,
        adminLookupPatientId,
        setAdminLookupPatientId,
      }}
    >
      {children}
    </RoleContext.Provider>
  );
}

export function useRole() {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used within a RoleProvider");
  }
  return ctx;
}
