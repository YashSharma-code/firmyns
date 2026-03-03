import { lazy, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Landmark, ShieldAlert, ScrollText } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { TabSkeleton } from "@/components/shared/PageSkeleton";
import { useSearchParams } from "react-router-dom";

const RiskContracts = lazy(() => import("./RiskContracts"));
const DecisionLogTab = lazy(() => import("@/components/decisions/DecisionLogTab"));
const VentureProfileCard = lazy(() => import("@/components/governance/VentureProfileCard"));

export default function GovernancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "risk";

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Governance"
        description="Risk register, contracts, decision log, and venture profile"
      />
      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v })} className="mt-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="risk" className="gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5" /> Risk & Contracts
          </TabsTrigger>
          <TabsTrigger value="decisions" className="gap-1.5">
            <ScrollText className="h-3.5 w-3.5" /> Decision Log
          </TabsTrigger>
          <TabsTrigger value="venture" className="gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Venture Profile
          </TabsTrigger>
        </TabsList>
        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="risk">
            <RiskContracts />
          </TabsContent>
          <TabsContent value="decisions">
            <DecisionLogTab />
          </TabsContent>
          <TabsContent value="venture">
            <VentureProfileCard />
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}
