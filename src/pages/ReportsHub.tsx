import { useState, lazy, Suspense } from "react";
import { useSearchParams } from "react-router-dom";
import PageHeader from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { TabSkeleton } from "@/components/shared/PageSkeleton";
import { Construction } from "lucide-react";

const FounderStoryDashboard = lazy(() => import("./FounderStoryDashboard"));
const ReportsInsights = lazy(() => import("./ReportsInsights"));
const ReadinessReport = lazy(() => import("./ReadinessReport"));
const PortfolioReport = lazy(() => import("./PortfolioReport"));
const Compliance = lazy(() => import("./Compliance"));
const InvestorDataRoom = lazy(() => import("./InvestorDataRoom"));

export default function ReportsHub() {
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab") || "story";
  const [tab, setTab] = useState(initialTab);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Reports" />

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-4">
          <TabsTrigger value="story">Your Story</TabsTrigger>
          <TabsTrigger value="financial">Financial</TabsTrigger>
          <TabsTrigger value="readiness">Readiness</TabsTrigger>
          <TabsTrigger value="data-room">Data Room</TabsTrigger>
          <TabsTrigger value="valuation">Valuation</TabsTrigger>
        </TabsList>

        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="story"><FounderStoryDashboard /></TabsContent>
          <TabsContent value="financial">
            <ReportsInsights />
            <div className="mt-6">
              <Compliance />
            </div>
          </TabsContent>
          <TabsContent value="readiness">
            <ReadinessReport />
            <div className="mt-6">
              <PortfolioReport />
            </div>
          </TabsContent>
          <TabsContent value="data-room"><InvestorDataRoom /></TabsContent>
          <TabsContent value="valuation">
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-16 text-center">
                <Construction className="h-12 w-12 text-muted-foreground/40 mb-4" />
                <h3 className="text-lg font-semibold text-foreground mb-1">Coming Soon</h3>
                <p className="text-sm text-muted-foreground max-w-md">
                  Valuation insights and indicators are being developed. This section will include AI-powered valuation models tailored for Indian startups.
                </p>
              </CardContent>
            </Card>
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
