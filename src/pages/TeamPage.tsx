import { lazy, Suspense } from "react";
import PageHeader from "@/components/shared/PageHeader";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Cpu } from "lucide-react";
import { useSearchParams } from "react-router-dom";

const TechIPTab = lazy(() => import("@/components/governance/TechIPTab"));

const FALLBACK = <div className="py-8 text-center text-muted-foreground">Loading...</div>;

export default function TeamPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "tech-ip";

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Technology"
        description="Technology assets, intellectual property, and innovation management"
      />

      <Tabs value={tab} onValueChange={v => setSearchParams({ tab: v })} className="mt-6">
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="tech-ip"><Cpu className="h-3.5 w-3.5 mr-1" />Technology & IP</TabsTrigger>
        </TabsList>

        <TabsContent value="tech-ip">
          <Suspense fallback={FALLBACK}><TechIPTab /></Suspense>
        </TabsContent>
      </Tabs>
    </div>
  );
}
