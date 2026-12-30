import { useCallback, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { CPLayout } from './components/CPLayout';
import { CPToastBar, type CPToast } from './components/CPPrimitives';
import { CareerPilotAuthProvider, useCareerPilotAuth } from './contexts/CareerPilotAuthContext';
import { CPAuthScreen, CPGateScreen } from './pages/CPAuthAndGate';
import { CPCompaniesPage, CPGrowthPage, CPInterviewsPage, CPNotificationsPage } from './pages/CPHubPages';
import { CPAnalyticsPage, CPIntegrationsPage, CPSettingsPage } from './pages/CPInsightsAndSettingsPages';
import { CPJobDetailPage, CPJobsPage, CPOverviewPage } from './pages/CPOverviewAndJobsPages';
import { CPAgentsPage, CPApplicationsPage, CPAutomationPage } from './pages/CPPipelineAndAgentsPages';
import { CPProfilesPage, CPResumesPage, CPSchedulerPage } from './pages/CPProfilesAndResumesPages';
import { CPAssistantPage, CPCoverLettersPage } from './pages/CPStudioAndAssistantPages';

function CareerPilotShell() {
  const { user, gate, loading, blockedMessage } = useCareerPilotAuth();
  const [toast, setToast] = useState<CPToast | null>(null);

  const notify = useCallback((t: CPToast) => {
    setToast(t);
    window.setTimeout(() => setToast((cur) => (cur?.text === t.text ? null : cur)), 4200);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#10141C] text-[#9AA5B5] flex items-center justify-center text-sm">
        Loading CareerPilot AI...
      </div>
    );
  }

  if (gate && !gate.canAccess) {
    return (
      <CPGateScreen
        reason={gate.blockReason === 'NONE' ? 'DISABLED' : gate.blockReason}
        message={
          blockedMessage ||
          (gate.blockReason === 'MAINTENANCE' ? gate.maintenanceMessage : gate.disabledMessage)
        }
      />
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="register" element={<CPAuthScreen initialMode="register" />} />
        <Route path="*" element={<CPAuthScreen initialMode="login" />} />
      </Routes>
    );
  }

  return (
    <CPLayout>
      <Routes>
        <Route index element={<CPOverviewPage />} />
        <Route path="jobs" element={<CPJobsPage onNotify={notify} />} />
        <Route path="jobs/:id" element={<CPJobDetailPage onNotify={notify} />} />
        <Route path="profiles" element={<CPProfilesPage onNotify={notify} />} />
        <Route path="scheduler" element={<CPSchedulerPage onNotify={notify} />} />
        <Route path="resumes" element={<CPResumesPage onNotify={notify} />} />
        <Route path="cover-letters" element={<CPCoverLettersPage onNotify={notify} />} />
        <Route path="applications" element={<CPApplicationsPage onNotify={notify} />} />
        <Route path="assistant" element={<CPAssistantPage onNotify={notify} />} />
        <Route path="agents" element={<CPAgentsPage onNotify={notify} />} />
        <Route path="automation" element={<CPAutomationPage onNotify={notify} />} />
        <Route path="notifications" element={<CPNotificationsPage onNotify={notify} />} />
        <Route path="companies" element={<CPCompaniesPage onNotify={notify} />} />
        <Route path="interviews" element={<CPInterviewsPage onNotify={notify} />} />
        <Route path="growth" element={<CPGrowthPage onNotify={notify} />} />
        <Route path="analytics" element={<CPAnalyticsPage onNotify={notify} />} />
        <Route path="integrations" element={<CPIntegrationsPage onNotify={notify} />} />
        <Route path="settings" element={<CPSettingsPage onNotify={notify} />} />
        <Route path="*" element={<Navigate to="/careerpilot" replace />} />
      </Routes>
      <CPToastBar toast={toast} onDismiss={() => setToast(null)} />
    </CPLayout>
  );
}

export function CareerPilotApp() {
  return (
    <CareerPilotAuthProvider>
      <CareerPilotShell />
    </CareerPilotAuthProvider>
  );
}
