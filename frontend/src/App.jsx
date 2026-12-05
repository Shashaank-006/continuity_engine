import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useParams,
} from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import { ROLES, RoleProvider } from "./context/RoleContext";
import RoleGuard from "./components/auth/RoleGuard";
import MainLayout from "./components/layout/MainLayout";
import Login from "./pages/auth/Login";
import Signup from "./pages/auth/Signup";
import ForgotPassword from "./pages/auth/ForgotPassword";
import Dashboard from "./pages/Dashboard";
import AddPatient from "./pages/AddPatient";
import Documents from "./pages/Documents";
import ClinicalFacts from "./pages/ClinicalFacts";
import PatientWorkspaceLayout from "./pages/workspace/PatientWorkspaceLayout";
import WorkspaceOverview from "./pages/workspace/WorkspaceOverview";
import WorkspaceDocuments from "./pages/workspace/WorkspaceDocuments";
import WorkspaceFacts from "./pages/workspace/WorkspaceFacts";
import WorkspaceTimeline from "./pages/workspace/WorkspaceTimeline";
import WorkspaceIntelligence from "./pages/workspace/WorkspaceIntelligence";
import WorkspaceAIComparison from "./pages/workspace/WorkspaceAIComparison";
import WorkspaceBriefing from "./pages/workspace/WorkspaceBriefing";
import PatientOverview from "./pages/patient/PatientOverview";
import PatientDocuments from "./pages/patient/PatientDocuments";
import PatientMedicalHistory from "./pages/patient/PatientMedicalHistory";
import PatientTimelinePage from "./pages/patient/PatientTimelinePage";
import PatientBriefingPage from "./pages/patient/PatientBriefingPage";
import NotFound from "./pages/NotFound";

function LegacyPatientWorkspaceRedirect() {
  const { patientId } = useParams();
  return <Navigate to={`/admin/patient/${patientId}/overview`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <RoleProvider>
          <Routes>
            {/* Entry & Authentication Routes (Frontend Demo) */}
            <Route path="/" element={<Navigate to="/login" replace />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />

            {/* Hospital Admin Portal (Frontend Role-Guarded) */}
            <Route
              path="/admin"
              element={
                <RoleGuard allowedRole={ROLES.ADMIN}>
                  <MainLayout portal={ROLES.ADMIN} />
                </RoleGuard>
              }
            >
              <Route
                index
                element={<Navigate to="/admin/dashboard" replace />}
              />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="add-patient" element={<AddPatient />} />
              <Route path="documents" element={<Documents />} />
              <Route path="facts" element={<ClinicalFacts />} />

              {/* Individual Patient Workspace */}
              <Route
                path="patient/:patientId"
                element={<PatientWorkspaceLayout />}
              >
                <Route index element={<Navigate to="overview" replace />} />
                <Route path="overview" element={<WorkspaceOverview />} />
                <Route path="documents" element={<WorkspaceDocuments />} />
                <Route path="facts" element={<WorkspaceFacts />} />
                <Route path="timeline" element={<WorkspaceTimeline />} />
                <Route
                  path="intelligence"
                  element={<WorkspaceIntelligence />}
                />
                <Route
                  path="ai-comparison"
                  element={<WorkspaceAIComparison />}
                />
                <Route path="briefing" element={<WorkspaceBriefing />} />
              </Route>
            </Route>

            {/* Patient Portal — Read-Only (Frontend Role-Guarded) */}
            <Route
              path="/patient"
              element={
                <RoleGuard allowedRole={ROLES.PATIENT}>
                  <MainLayout portal={ROLES.PATIENT} />
                </RoleGuard>
              }
            >
              <Route
                index
                element={<Navigate to="/patient/dashboard" replace />}
              />
              <Route path="dashboard" element={<PatientOverview />} />
              <Route path="documents" element={<PatientDocuments />} />
              <Route
                path="medical-history"
                element={<PatientMedicalHistory />}
              />
              <Route path="timeline" element={<PatientTimelinePage />} />
              <Route path="briefing" element={<PatientBriefingPage />} />
            </Route>

            {/* Legacy redirects (also pass through RoleGuard on target) */}
            <Route
              path="/patients/:patientId"
              element={<LegacyPatientWorkspaceRedirect />}
            />
            <Route
              path="/admin/patients/:patientId"
              element={<LegacyPatientWorkspaceRedirect />}
            />
            <Route
              path="/documents"
              element={<Navigate to="/admin/documents" replace />}
            />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </RoleProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
