import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { AppProvider, useApp } from "./context/AppContext";
import { DashboardLayout } from "./components/DashboardLayout";
import { AdvancedSettingsDrawer } from "./components/AdvancedSettingsDrawer";
import { UploadModal } from "./components/UploadModal";
import { CommandPalette } from "./components/CommandPalette";
import ToastContainer from "./components/ui/Toast";
import LandingPage from "./pages/LandingPage";
import { AboutPage } from "./pages/app/AboutPage";
import { OverviewPage } from "./pages/app/OverviewPage";
import { ClusteringPage } from "./pages/app/ClusteringPage";
import { ComparisonPage } from "./pages/app/ComparisonPage";
import { RulesExplorerPage } from "./pages/app/RulesExplorerPage";
import { SimulatorPage } from "./pages/app/SimulatorPage";
import { HistoryPage } from "./pages/app/HistoryPage";

function AppShell() {
  const { toasts, dismissToast } = useApp();

  return (
    <>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/app" element={<DashboardLayout />}>
          <Route index element={<OverviewPage />} />
          <Route path="about" element={<AboutPage />} />
          <Route path="clustering" element={<ClusteringPage />} />
          <Route path="comparison" element={<ComparisonPage />} />
          <Route path="rules" element={<RulesExplorerPage />} />
          <Route path="simulator" element={<SimulatorPage />} />
          <Route path="history" element={<HistoryPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <AdvancedSettingsDrawer />
      <UploadModal />
      <CommandPalette />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <AppProvider>
        <BrowserRouter>
          <AppShell />
        </BrowserRouter>
      </AppProvider>
    </MotionConfig>
  );
}
