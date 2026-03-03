import PageHeader from "@/components/shared/PageHeader";
import RunwayGauge from "@/components/founder-dashboard/RunwayGauge";
import RevenueExpenseChart from "@/components/founder-dashboard/RevenueExpenseChart";
import BurnBreakdownDonut from "@/components/founder-dashboard/BurnBreakdownDonut";
import GrantUtilizationBars from "@/components/founder-dashboard/GrantUtilizationBars";
import MilestoneTimeline from "@/components/founder-dashboard/MilestoneTimeline";
import ComplianceRadar from "@/components/founder-dashboard/ComplianceRadar";
import ActivityFeed from "@/components/founder-dashboard/ActivityFeed";
import TrancheUtilizationWidget from "@/components/shared/TrancheUtilizationWidget";
import { useCompany } from "@/lib/company-context";

export default function FounderStoryDashboard() {
  const { company } = useCompany();

  return (
    <div className="space-y-6">

      {/* Row 1: Survival + Profitability */}
      <div className="grid gap-6 lg:grid-cols-2">
        <RunwayGauge />
        <RevenueExpenseChart />
      </div>

      {/* Row 2: Cost structure */}
      <BurnBreakdownDonut />

      {/* Row 3: Tranche Utilization + Grant Bars + Milestone Timeline */}
      <div className="grid gap-6 lg:grid-cols-3">
        <TrancheUtilizationWidget companyId={company?.id} />
        <GrantUtilizationBars />
        <MilestoneTimeline />
      </div>

      {/* Row 4: Compliance Health */}
      <ComplianceRadar />

      {/* Bottom: Activity feed */}
      <ActivityFeed />
    </div>
  );
}
