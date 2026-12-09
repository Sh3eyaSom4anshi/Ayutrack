import React from "react";
import {
  BrowserRouter,
  Navigate,
  Outlet,
  Route,
  Routes,
  useLocation,
} from "react-router-dom";

import { AuthProvider } from "./context/AuthContext";
import { NotificationProvider } from "./context/NotificationContext";
import { useAuth } from "./hooks/useAuth";
import { usePermissions } from "./hooks/usePermissions";

import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login/Login";
import Unauthorized from "./pages/Unauthorized/Unauthorized";

import Dashboard from "./pages/Dashboard/Dashboard";
import ClinicalTrials from "./pages/ClinicalTrials/ClinicalTrials";
import Sites from "./pages/Sites/Sites";
import Participants from "./pages/Participants/Participants";
import Visits from "./pages/Visits/Visits";
import Pharmacovigilance from "./pages/Pharmacovigilance/Pharmacovigilance";
import RoleManagement from "./pages/RoleManagement/RoleManagement";

import ModuleWorkspace from "./pages/ModuleWorkspace/ModuleWorkspace";

// AI Intelligence pages
import AIRiskPrediction from "./pages/AIRiskPrediction/AIRiskPrediction";
import SHAPExplainability from "./pages/SHAPExplainability/SHAPExplainability";
import DigitalTwin from "./pages/DigitalTwin/DigitalTwin";
import Analytics from "./pages/Analytics/Analytics";

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          color: "#475569",
          fontFamily: "Inter, sans-serif",
        }}
      >
        Loading AyuTrack workspace...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

function RoleProtectedRoute({ routePath, children }) {
  const { canAccessRoute } = usePermissions();

  if (!canAccessRoute(routePath)) {
    return <Unauthorized attemptedPath={routePath} />;
  }

  return children;
}

function AppRoutes() {
  return (
    <Routes>
      {/* Public route */}
      <Route path="/login" element={<Login />} />

      {/* Protected application */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />
          <Route path="/unauthorized" element={<Unauthorized />} />

          {/* Core CTMS Modules */}
          <Route
            path="/dashboard"
            element={
              <RoleProtectedRoute routePath="/dashboard">
                <Dashboard />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/trials"
            element={
              <RoleProtectedRoute routePath="/trials">
                <ClinicalTrials />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/sites"
            element={
              <RoleProtectedRoute routePath="/sites">
                <Sites />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/participants"
            element={
              <RoleProtectedRoute routePath="/participants">
                <Participants />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/visits"
            element={
              <RoleProtectedRoute routePath="/visits">
                <Visits />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/pharmacovigilance"
            element={
              <RoleProtectedRoute routePath="/pharmacovigilance">
                <Pharmacovigilance />
              </RoleProtectedRoute>
            }
          />

          {/* Compliance and Management Modules */}
          <Route
            path="/compliance"
            element={
              <RoleProtectedRoute routePath="/compliance">
                <ModuleWorkspace key="compliance" moduleKey="compliance" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/data-quality"
            element={
              <RoleProtectedRoute routePath="/data-quality">
                <ModuleWorkspace key="data-quality" moduleKey="data-quality" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/monitoring"
            element={
              <RoleProtectedRoute routePath="/monitoring">
                <ModuleWorkspace key="monitoring" moduleKey="monitoring" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/documents"
            element={
              <RoleProtectedRoute routePath="/documents">
                <ModuleWorkspace key="documents" moduleKey="documents" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/analytics"
            element={
              <RoleProtectedRoute routePath="/analytics">
                <Analytics />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/audit-trail"
            element={
              <RoleProtectedRoute routePath="/audit-trail">
                <ModuleWorkspace key="audit-trail" moduleKey="audit-trail" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/integrations"
            element={
              <RoleProtectedRoute routePath="/integrations">
                <ModuleWorkspace key="integrations" moduleKey="integrations" />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/role-management"
            element={
              <RoleProtectedRoute routePath="/role-management">
                <RoleManagement />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/administration"
            element={
              <RoleProtectedRoute routePath="/administration">
                <ModuleWorkspace key="administration" moduleKey="administration" />
              </RoleProtectedRoute>
            }
          />

          {/* AI Intelligence Modules */}
          <Route
            path="/ai-risk-prediction"
            element={
              <RoleProtectedRoute routePath="/ai-risk-prediction">
                <AIRiskPrediction />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/shap-explainability"
            element={
              <RoleProtectedRoute routePath="/shap-explainability">
                <SHAPExplainability />
              </RoleProtectedRoute>
            }
          />

          <Route
            path="/digital-twin"
            element={
              <RoleProtectedRoute routePath="/digital-twin">
                <DigitalTwin />
              </RoleProtectedRoute>
            }
          />
        </Route>
      </Route>

      {/* Fallback */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <NotificationProvider>
      <AuthProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </AuthProvider>
    </NotificationProvider>
  );
}
