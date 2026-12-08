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

import MainLayout from "./layouts/MainLayout";
import Login from "./pages/Login/Login";

import Dashboard from "./pages/Dashboard/Dashboard";
import ClinicalTrials from "./pages/ClinicalTrials/ClinicalTrials";
import Sites from "./pages/Sites/Sites";
import Participants from "./pages/Participants/Participants";
import Visits from "./pages/Visits/Visits";
import Pharmacovigilance from "./pages/Pharmacovigilance/Pharmacovigilance";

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

function AppRoutes() {
  return (
    <Routes>
      {/* Public route */}
      <Route path="/login" element={<Login />} />

      {/* Protected application */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<Navigate to="/dashboard" replace />} />

          {/* Core CTMS Modules */}

          <Route path="/dashboard" element={<Dashboard />} />

          <Route path="/trials" element={<ClinicalTrials />} />

          <Route path="/sites" element={<Sites />} />

          <Route path="/participants" element={<Participants />} />

          <Route path="/visits" element={<Visits />} />

          <Route path="/pharmacovigilance" element={<Pharmacovigilance />} />

          {/* Compliance and Management Modules */}

          <Route
            path="/compliance"
            element={<ModuleWorkspace key="compliance" moduleKey="compliance" />}
          />

          <Route
            path="/data-quality"
            element={<ModuleWorkspace key="data-quality" moduleKey="data-quality" />}
          />

          <Route
            path="/monitoring"
            element={<ModuleWorkspace key="monitoring" moduleKey="monitoring" />}
          />

          <Route
            path="/documents"
            element={<ModuleWorkspace key="documents" moduleKey="documents" />}
          />

          <Route path="/analytics" element={<Analytics />} />

          <Route
            path="/audit-trail"
            element={<ModuleWorkspace key="audit-trail" moduleKey="audit-trail" />}
          />

          <Route
            path="/integrations"
            element={<ModuleWorkspace key="integrations" moduleKey="integrations" />}
          />

          <Route
            path="/administration"
            element={<ModuleWorkspace key="administration" moduleKey="administration" />}
          />

          {/* AI Intelligence Modules */}

          <Route path="/ai-risk-prediction" element={<AIRiskPrediction />} />

          <Route path="/shap-explainability" element={<SHAPExplainability />} />

          <Route path="/digital-twin" element={<DigitalTwin />} />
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
