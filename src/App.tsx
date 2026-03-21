import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/lib/auth";
import { CompanyProvider } from "@/lib/company-context";
import { PermissionsProvider, usePermissions } from "@/lib/permissions";
import { getRoleCategory } from "@/lib/platform-roles";
import { handleSupabaseError } from "@/lib/supabase-error-handler";
import AppLayout from "@/components/layout/AppLayout";
import RoleGuard from "@/components/auth/RoleGuard";
import Auth from "@/pages/Auth";
import ResetPassword from "@/pages/ResetPassword";
import PendingApproval from "@/pages/PendingApproval";
import FeedbackWidget from "@/components/feedback/FeedbackWidget";
import ErrorBoundary from "@/components/shared/ErrorBoundary";
import NetworkStatusBanner from "@/components/shared/NetworkStatusBanner";
import TodayDashboard from "@/pages/TodayDashboard";
import MoneyPage from "@/pages/MoneyPage";
import Projects from "@/pages/Projects";
import ProjectWorkspace from "@/pages/ProjectWorkspace";
import DocumentsHub from "@/pages/DocumentsHub";
import ReportsHub from "@/pages/ReportsHub";
import SettingsHub from "@/pages/SettingsHub";
import Payroll from "@/pages/Payroll";
import GovernancePage from "@/pages/GovernancePage";
import CompliancePage from "@/pages/CompliancePage";
import Ownership from "@/pages/Ownership";
import FirmynAI from "@/pages/FirmynAI";
import HelpCenter from "@/pages/HelpCenter";
import PreOnboardingChecklist from "@/pages/PreOnboardingChecklist";
import ConfirmPayment from "@/pages/ConfirmPayment";
import GrantDetail from "@/pages/GrantDetail";
import SavedGrants from "@/pages/SavedGrants";
import GrantCatalog from "@/pages/GrantCatalog";
import FounderDataRoom from "@/pages/FounderDataRoom";
import FounderApplications from "@/pages/FounderApplications";
import ConsentHistory from "@/pages/ConsentHistory";
import IncubatorDashboard from "@/pages/IncubatorDashboard";
import FundingAgencyDashboard from "@/pages/FundingAgencyDashboard";
import InvestorDashboard from "@/pages/InvestorDashboard";
import SuperAdminDashboard from "@/pages/SuperAdminDashboard";
import DocumentationPage from "@/pages/DocumentationPage";
import IncubatorPortfolioView from "@/pages/IncubatorPortfolioView";
import StakeholderViewsPage from "@/components/team/StakeholderViewsTab";
import TeamPage from "@/pages/TeamPage";
import TrustSecurity from "@/pages/TrustSecurity";
import CookieConsentBanner from "@/components/shared/CookieConsentBanner";
import NotFound from "@/pages/NotFound";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10000),
      staleTime: 30_000,
    },
    mutations: {
      onError: (error) => handleSupabaseError(error),
    },
  },
});

function ProtectedRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  if (!user) return <Navigate to="/auth" replace />;
  return (
    <CompanyProvider>
      <PermissionsProvider>
        <ApprovalGate />
      </PermissionsProvider>
    </CompanyProvider>
  );
}

function ApprovalGate() {
  const { isPendingApproval, loading } = usePermissions();
  if (loading) return <div className="flex h-screen items-center justify-center text-muted-foreground">Loading…</div>;
  if (isPendingApproval) return <PendingApproval />;
  return <AppLayout />;
}

function AuthRoute() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (user) return <Navigate to="/" replace />;
  return <Auth />;
}

// Role-aware home page router
function HomePage() {
  const { role } = usePermissions();
  const category = getRoleCategory(role);
  switch (category) {
    case 'incubator': return <IncubatorDashboard />;
    case 'funding_agency': return <FundingAgencyDashboard />;
    case 'investor': return <InvestorDashboard />;
    case 'platform_admin': return <SuperAdminDashboard />;
    default: return <TodayDashboard />;
  }
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <NetworkStatusBanner />
      <CookieConsentBanner />
      <BrowserRouter>
        <AuthProvider>
          <ErrorBoundary>
          <Routes>
            <Route path="/auth" element={<AuthRoute />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route element={<ProtectedRoutes />}>
              {/* Role-aware home */}
              <Route path="/" element={<HomePage />} />
              <Route path="/stakeholder-views" element={<StakeholderViewsPage />} />
              <Route path="/incubator" element={<Navigate to="/stakeholder-views" replace />} />
              <Route path="/documents" element={<DocumentsHub />} />
              <Route path="/upload" element={<Navigate to="/documents" replace />} />
              <Route path="/data-room" element={<Navigate to="/documents" replace />} />
              <Route path="/help" element={<HelpCenter />} />
              <Route path="/help-legacy" element={<Navigate to="/" replace />} />
              <Route path="/docs" element={<DocumentationPage />} />
              <Route path="/trust" element={<TrustSecurity />} />
              <Route path="/consent" element={<Navigate to="/trust?tab=consent" replace />} />

              {/* Startup routes */}
              <Route element={<RoleGuard allowedCategories={['startup']} />}>
                <Route path="/money" element={<MoneyPage />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/projects/:projectId" element={<ProjectWorkspace />} />
                <Route path="/projects/applications" element={<FounderApplications />} />
                <Route path="/reports/grants/saved" element={<SavedGrants />} />
                <Route path="/reports/grants/catalog" element={<GrantCatalog />} />
                <Route path="/reports/grants/:schemeId" element={<GrantDetail />} />
                <Route path="/reports" element={<ReportsHub />} />
                <Route path="/people" element={<Payroll />} />
                <Route path="/governance" element={<GovernancePage />} />
                <Route path="/compliance" element={<CompliancePage />} />
                <Route path="/ownership" element={<Ownership />} />
                <Route path="/team" element={<TeamPage />} />
                <Route path="/settings" element={<SettingsHub />} />
                <Route path="/ask-firmyn" element={<FirmynAI />} />
                <Route path="/pre-onboarding" element={<PreOnboardingChecklist />} />

                {/* Legacy startup redirects */}
                <Route path="/grants" element={<Navigate to="/projects?tab=grant-finder" replace />} />
                <Route path="/grants/saved" element={<Navigate to="/reports/grants/saved" replace />} />
                <Route path="/grants/catalog" element={<Navigate to="/reports/grants/catalog" replace />} />
                <Route path="/grants/:schemeId" element={<Navigate to="/projects?tab=grant-finder" replace />} />
                <Route path="/overview" element={<Navigate to="/" replace />} />
                <Route path="/today" element={<Navigate to="/" replace />} />
                <Route path="/tasks" element={<Navigate to="/" replace />} />
                <Route path="/procurement" element={<Navigate to="/money" replace />} />
                <Route path="/sales" element={<Navigate to="/money" replace />} />
                <Route path="/finance" element={<Navigate to="/money" replace />} />
                <Route path="/reconciliation" element={<Navigate to="/money" replace />} />
                <Route path="/tds-tracker" element={<Navigate to="/money" replace />} />
                <Route path="/reimbursements" element={<Navigate to="/money" replace />} />
                <Route path="/travel" element={<Navigate to="/money" replace />} />
                <Route path="/assets" element={<Navigate to="/money" replace />} />
                <Route path="/vendors" element={<Navigate to="/money" replace />} />
                <Route path="/compliance-old" element={<Navigate to="/compliance" replace />} />
                <Route path="/licenses" element={<Navigate to="/compliance?tab=licenses" replace />} />
                <Route path="/board-meetings" element={<Navigate to="/governance" replace />} />
                <Route path="/investor-crm" element={<Navigate to="/reports" replace />} />
                <Route path="/payroll" element={<Navigate to="/people" replace />} />
                <Route path="/technology" element={<Navigate to="/governance?tab=risk" replace />} />
                <Route path="/decisions" element={<Navigate to="/" replace />} />
                <Route path="/activity" element={<Navigate to="/" replace />} />
                <Route path="/csr-grants" element={<Navigate to="/projects" replace />} />
                <Route path="/applications" element={<Navigate to="/projects/applications" replace />} />
                <Route path="/readiness" element={<Navigate to="/reports" replace />} />
                <Route path="/readiness-report" element={<Navigate to="/reports" replace />} />
                <Route path="/portfolio-report" element={<Navigate to="/reports" replace />} />
                <Route path="/loan-readiness" element={<Navigate to="/reports" replace />} />
                <Route path="/data-quality" element={<Navigate to="/reports" replace />} />
                <Route path="/risk-contracts" element={<Navigate to="/governance?tab=risk" replace />} />
              </Route>
            </Route>
            <Route path="/confirm-payment" element={<ConfirmPayment />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </ErrorBoundary>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
