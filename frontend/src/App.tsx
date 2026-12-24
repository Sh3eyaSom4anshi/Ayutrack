import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { AuthProvider } from "@/context/AuthContext";
import { useAuth } from "@/hooks/useAuth";
import { Toaster } from "@/components/ui/sonner";

import LoginPage from "@/pages/Login/LoginPage";
import DashboardPage from "@/pages/Dashboard/DashboardPage";
import TrialsPage from "@/pages/Trials/TrialsPage";
import TrialDetailPage from "@/pages/Trials/TrialDetailPage";
import SitesPage from "@/pages/Sites/SitesPage";
import ParticipantsPage from "@/pages/Participants/ParticipantsPage";
import VisitsPage from "@/pages/Visits/VisitsPage";
import ProductsPage from "@/pages/Products/ProductsPage";
import PharmacovigilancePage from "@/pages/Pharmacovigilance/PharmacovigilancePage";
import RiskIntelligencePage from "@/pages/RiskPrediction/RiskIntelligencePage";
import DigitalTwinPage from "@/pages/DigitalTwin/DigitalTwinPage";
import FederatedLearningPage from "@/pages/FederatedLearning/FederatedLearningPage";
import CompliancePage from "@/pages/Compliance/CompliancePage";
import MonitoringPage from "@/pages/Monitoring/MonitoringPage";
import DataQualityPage from "@/pages/DataQuality/DataQualityPage";
import AuditTrailPage from "@/pages/AuditTrail/AuditTrailPage";
import AdministrationPage from "@/pages/Administration/AdministrationPage";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function ProtectedRoute() {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-xs font-medium text-muted-foreground">
        Verifying AyuTrack session…
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route index element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardPage />} />

              {/* Clinical Operations */}
              <Route path="/trials" element={<TrialsPage />} />
              <Route path="/trials/:trialId" element={<TrialDetailPage />} />
              <Route path="/sites" element={<SitesPage />} />
              <Route path="/participants" element={<ParticipantsPage />} />
              <Route path="/visits" element={<VisitsPage />} />

              {/* Treatment Management */}
              <Route path="/products" element={<ProductsPage view="products" />} />
              <Route path="/formulations" element={<ProductsPage view="formulations" />} />
              <Route path="/treatment-arms" element={<ProductsPage view="arms" />} />
              <Route path="/medication-exposure" element={<ProductsPage view="exposures" />} />

              {/* Patient Safety */}
              <Route path="/safety/adverse-events" element={<PharmacovigilancePage view="adverse-events" />} />
              <Route path="/safety/serious-events" element={<PharmacovigilancePage view="serious-events" />} />
              <Route path="/safety/assessments" element={<PharmacovigilancePage view="assessments" />} />
              <Route path="/safety/causality" element={<PharmacovigilancePage view="causality" />} />
              <Route path="/pharmacovigilance" element={<Navigate to="/safety/adverse-events" replace />} />

              {/* Research Intelligence (clean clinical terminology) */}
              <Route path="/intelligence/risk-detection" element={<RiskIntelligencePage view="detection" />} />
              <Route path="/intelligence/risk-factors" element={<RiskIntelligencePage view="factors" />} />
              <Route path="/intelligence/history" element={<RiskIntelligencePage view="history" />} />
              <Route path="/intelligence/scenario-simulator" element={<DigitalTwinPage />} />
              <Route path="/intelligence/collaborative-network" element={<FederatedLearningPage />} />
              <Route path="/ai-risk-intelligence" element={<Navigate to="/intelligence/risk-detection" replace />} />
              <Route path="/digital-twin" element={<Navigate to="/intelligence/scenario-simulator" replace />} />
              <Route path="/federated-learning" element={<Navigate to="/intelligence/collaborative-network" replace />} />

              {/* Quality & Compliance */}
              <Route path="/monitoring" element={<MonitoringPage />} />
              <Route path="/compliance" element={<CompliancePage />} />
              <Route path="/data-quality" element={<DataQualityPage />} />
              <Route path="/audit" element={<AuditTrailPage />} />
              <Route path="/audit-trail" element={<Navigate to="/audit" replace />} />

              {/* Administration */}
              <Route path="/administration" element={<AdministrationPage view="users" />} />
              <Route path="/administration/permissions" element={<AdministrationPage view="permissions" />} />
              <Route path="/administration/status" element={<AdministrationPage view="status" />} />
            </Route>

            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </BrowserRouter>
        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
