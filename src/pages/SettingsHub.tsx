import { useState, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/shared/PageHeader";
import { usePermissions } from "@/lib/permissions";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TabSkeleton } from "@/components/shared/PageSkeleton";
import { Building2, Bell, ShieldCheck, CreditCard, Shield, HardDrive, KeyRound } from "lucide-react";

const SettingsPage = lazy(() => import("./SettingsPage"));
const ComplianceProfileWizard = lazy(() => import("@/components/settings/ComplianceProfileWizard"));
const NotificationSettings = lazy(() => import("@/components/settings/NotificationSettings"));
const TeamAccessTab = lazy(() => import("@/components/settings/TeamAccessTab"));

const SubscriptionCard = lazy(() => import("@/components/settings/SubscriptionCard"));
const DataSharingConsents = lazy(() => import("@/components/settings/DataSharingConsents"));
const DataExportCard = lazy(() => import("@/components/settings/DataExportCard"));

const MFAEnrollment = lazy(() => import("@/components/settings/MFAEnrollment"));
const SecurityIncidentReport = lazy(() => import("@/components/settings/SecurityIncidentReport"));
const DataRetentionConfig = lazy(() => import("@/components/settings/DataRetentionConfig"));
const CertificationEvidenceExport = lazy(() => import("@/components/settings/CertificationEvidenceExport"));

export default function SettingsHub() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "company";
  const [tab, setTab] = useState(initialTab);
  const { role } = usePermissions();
  const isAdmin = role === "founder" || role === "admin" || role === "super_admin";

  return (
    <div className="animate-fade-in">
      <PageHeader title="Settings" description="Company profile, notifications, and access control — things you configure once." />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4 flex flex-wrap h-auto gap-1">
          <TabsTrigger value="company">
            <Building2 className="h-3.5 w-3.5 mr-1.5" />
            Company
          </TabsTrigger>
          <TabsTrigger value="notifications">
            <Bell className="h-3.5 w-3.5 mr-1.5" />
            Notifications
          </TabsTrigger>
          <TabsTrigger value="access">
            <ShieldCheck className="h-3.5 w-3.5 mr-1.5" />
            Access
          </TabsTrigger>
          <TabsTrigger value="subscription">
            <CreditCard className="h-3.5 w-3.5 mr-1.5" />
            Subscription
          </TabsTrigger>
          {isAdmin && (
            <TabsTrigger value="sharing">
              <Shield className="h-3.5 w-3.5 mr-1.5" />
              Data Sharing
            </TabsTrigger>
          )}
          <TabsTrigger value="security">
            <KeyRound className="h-3.5 w-3.5 mr-1.5" />
            Security
          </TabsTrigger>
          <TabsTrigger value="backup">
            <HardDrive className="h-3.5 w-3.5 mr-1.5" />
            Backup
          </TabsTrigger>
        </TabsList>

        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="company" className="space-y-6">
            <SettingsPage />
            <ComplianceProfileWizard />
          </TabsContent>

          <TabsContent value="notifications">
            <NotificationSettings />
          </TabsContent>

          <TabsContent value="access" className="space-y-6">
            <TeamAccessTab />
          </TabsContent>

          <TabsContent value="subscription" className="space-y-6">
            <SubscriptionCard />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="sharing" className="space-y-6">
              <DataSharingConsents />
            </TabsContent>
          )}

          <TabsContent value="security" className="space-y-6">
            <MFAEnrollment />
            <SecurityIncidentReport />
            <DataRetentionConfig />
            <CertificationEvidenceExport />
          </TabsContent>

          <TabsContent value="backup" className="space-y-6">
            <DataExportCard />
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
