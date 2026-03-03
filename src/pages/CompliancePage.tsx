import { lazy, Suspense } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar, Receipt, Landmark, IndianRupee, Shield, Award, FileCheck, FileText, AlertTriangle } from "lucide-react";
import PageHeader from "@/components/shared/PageHeader";
import { TabSkeleton } from "@/components/shared/PageSkeleton";
import { useSearchParams } from "react-router-dom";

const Compliance = lazy(() => import("./Compliance"));
const BoardMeetings = lazy(() => import("./BoardMeetings"));
const LicensesTab = lazy(() => import("@/components/governance/LicensesTab"));
const AgreementsTab = lazy(() => import("@/components/team/AgreementsTab"));
const GSTComplianceEngine = lazy(() => import("@/components/compliance/GSTComplianceEngine"));
const AgreementTemplatesTab = lazy(() => import("@/components/team/AgreementTemplatesTab"));

export default function CompliancePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = searchParams.get("tab") || "calendar";

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Compliance"
        description="Calendar, GST, TDS, Board Meetings, ESI/PF, Licenses, Agreements & Templates"
      />

      <div className="mt-1 mb-4 flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border text-xs text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-warning" />
        <span>
          <strong>Disclaimer:</strong> AI-generated compliance suggestions are for informational support only. 
          Always verify deadlines and requirements with a qualified professional (CA/CS).
        </span>
      </div>

      <Tabs value={tab} onValueChange={(v) => setSearchParams({ tab: v })} className="mt-2">
        <TabsList className="flex flex-wrap h-auto gap-1 mb-4">
          <TabsTrigger value="calendar" className="gap-1.5">
            <Calendar className="h-3.5 w-3.5" /> Calendar
          </TabsTrigger>
          <TabsTrigger value="gst" className="gap-1.5">
            <Receipt className="h-3.5 w-3.5" /> GST
          </TabsTrigger>
          <TabsTrigger value="tds" className="gap-1.5">
            <IndianRupee className="h-3.5 w-3.5" /> TDS
          </TabsTrigger>
          <TabsTrigger value="board" className="gap-1.5">
            <Landmark className="h-3.5 w-3.5" /> Board Meetings
          </TabsTrigger>
          <TabsTrigger value="esi-pf" className="gap-1.5">
            <Shield className="h-3.5 w-3.5" /> ESI / PF
          </TabsTrigger>
          <TabsTrigger value="licenses" className="gap-1.5">
            <Award className="h-3.5 w-3.5" /> Licenses
          </TabsTrigger>
          <TabsTrigger value="agreements" className="gap-1.5">
            <FileCheck className="h-3.5 w-3.5" /> Agreements
          </TabsTrigger>
          <TabsTrigger value="templates" className="gap-1.5">
            <FileText className="h-3.5 w-3.5" /> Templates
          </TabsTrigger>
        </TabsList>

        <Suspense fallback={<TabSkeleton />}>
          <TabsContent value="calendar">
            <Compliance />
          </TabsContent>
          <TabsContent value="gst">
            <GSTComplianceEngine />
          </TabsContent>
          <TabsContent value="tds">
            <ComplianceFiltered category="TDS" />
          </TabsContent>
          <TabsContent value="board">
            <BoardMeetings />
          </TabsContent>
          <TabsContent value="esi-pf">
            <ComplianceFiltered category="PAYROLL" />
          </TabsContent>
          <TabsContent value="licenses">
            <LicensesTab />
          </TabsContent>
          <TabsContent value="agreements">
            <AgreementsTab />
          </TabsContent>
          <TabsContent value="templates">
            <AgreementTemplatesTab />
          </TabsContent>
        </Suspense>
      </Tabs>
    </div>
  );
}

// Filtered compliance view for specific categories
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle2, Clock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import EmptyState from "@/components/shared/EmptyState";

function ComplianceFiltered({ category }: { category: string }) {
  const { company } = useCompany();
  const { toast } = useToast();
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchItems = async () => {
    if (!company) return;
    setLoading(true);
    const { data } = await supabase
      .from("compliance_items")
      .select("*")
      .eq("company_id", company.id)
      .eq("category", category)
      .order("due_date", { ascending: true });
    setItems(data ?? []);
    setLoading(false);
  };

  useEffect(() => { fetchItems(); }, [company, category]);

  const markComplete = async (id: string) => {
    await supabase.from("compliance_items").update({ status: "completed" }).eq("id", id);
    await supabase.from("compliance_completions").insert({ company_id: company!.id, compliance_item_id: id });
    toast({ title: "Marked as completed" });
    fetchItems();
  };

  const today = new Date().toISOString().split("T")[0];

  const statusBadge = (item: any) => {
    if (item.status === "completed") return <Badge variant="default">Completed</Badge>;
    if (item.due_date < today) return <Badge variant="destructive">Overdue</Badge>;
    const diff = Math.ceil((new Date(item.due_date).getTime() - Date.now()) / 86400000);
    if (diff <= 7) return <Badge className="bg-[hsl(var(--warning))] text-[hsl(var(--warning-foreground))]">Due Soon</Badge>;
    return <Badge variant="secondary">Upcoming</Badge>;
  };

  if (loading) return <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>;

  if (items.length === 0) {
    return (
      <EmptyState
        icon={Calendar}
        title={`No ${category} compliance items`}
        description="Items will appear here once seeded from the Calendar tab or added automatically."
      />
    );
  }

  const overdue = items.filter(i => i.due_date < today && i.status !== "completed");
  const pending = items.filter(i => i.due_date >= today && i.status !== "completed");
  const completed = items.filter(i => i.status === "completed");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-destructive">{overdue.length}</p><p className="text-xs text-muted-foreground">Overdue</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-warning">{pending.length}</p><p className="text-xs text-muted-foreground">Pending</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-chart-2">{completed.length}</p><p className="text-xs text-muted-foreground">Completed</p></CardContent></Card>
      </div>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Frequency</TableHead>
            <TableHead>Due Date</TableHead>
            <TableHead>Location</TableHead>
            <TableHead>Status</TableHead>
            <TableHead></TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {[...overdue, ...pending, ...completed].map(item => (
            <TableRow key={item.id}>
              <TableCell className="font-medium text-sm">{item.name}</TableCell>
              <TableCell><Badge variant="outline" className="text-xs capitalize">{item.frequency || "—"}</Badge></TableCell>
              <TableCell className="text-sm">{item.due_date}</TableCell>
              <TableCell className="text-sm text-muted-foreground">{item.location_name || "Company"}</TableCell>
              <TableCell>{statusBadge(item)}</TableCell>
              <TableCell>
                {item.status !== "completed" && (
                  <Button size="sm" variant="ghost" onClick={() => markComplete(item.id)}>
                    <CheckCircle2 className="h-4 w-4" />
                  </Button>
                )}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
