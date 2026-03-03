import { useState, lazy, Suspense } from "react";
import PageHeader from "@/components/shared/PageHeader";
import InsightPageHint from "@/components/shared/InsightPageHint";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BarChart3, Target, Landmark, Shield, AlertTriangle, FileCheck, TrendingUp } from "lucide-react";

// Lazy load report sub-pages for performance
const Reports = lazy(() => import("./Reports"));
const ReadinessScore = lazy(() => import("./ReadinessScore"));
const LoanReadiness = lazy(() => import("./LoanReadiness"));
const ReconciliationHealth = lazy(() => import("./ReconciliationHealth"));
const RiskContracts = lazy(() => import("./RiskContracts"));
const ValuationIndicatorTab = lazy(() => import("@/components/team/ValuationIndicatorTab"));

const Loading = () => <p className="text-sm text-muted-foreground py-8 text-center">Loading…</p>;

export default function ReportsInsights() {
  const [tab, setTab] = useState("financial");

  return (
    <div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="financial" className="flex items-center gap-1.5">
            <BarChart3 className="h-3.5 w-3.5" /> Financial Reports
          </TabsTrigger>
          <TabsTrigger value="dd-readiness" className="flex items-center gap-1.5">
            <Target className="h-3.5 w-3.5" /> DD Readiness
          </TabsTrigger>
          <TabsTrigger value="loan-readiness" className="flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Loan Readiness
          </TabsTrigger>
          <TabsTrigger value="valuation" className="flex items-center gap-1.5">
            <TrendingUp className="h-3.5 w-3.5" /> Valuation Indicator
          </TabsTrigger>
          <TabsTrigger value="data-quality" className="flex items-center gap-1.5">
            <Shield className="h-3.5 w-3.5" /> Data Quality
          </TabsTrigger>
          <TabsTrigger value="risk" className="flex items-center gap-1.5">
            <AlertTriangle className="h-3.5 w-3.5" /> Risk & Contracts
          </TabsTrigger>
        </TabsList>

        <Suspense fallback={<Loading />}>
          <TabsContent value="financial"><Reports /></TabsContent>
          <TabsContent value="dd-readiness"><ReadinessScore /></TabsContent>
          <TabsContent value="loan-readiness"><LoanReadiness /></TabsContent>
          <TabsContent value="valuation"><ValuationIndicatorTab /></TabsContent>
          <TabsContent value="data-quality"><ReconciliationHealth /></TabsContent>
          <TabsContent value="risk"><RiskContracts /></TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
