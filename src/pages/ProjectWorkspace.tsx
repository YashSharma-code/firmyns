import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft } from "lucide-react";
import ProjectDashboardTab from "@/components/project-workspace/ProjectDashboardTab";
import FounderViewTab from "@/components/project-workspace/FounderViewTab";
import TrancheUtilizationWidget from "@/components/shared/TrancheUtilizationWidget";
import MilestonesTab from "@/components/project-workspace/MilestonesTab";
import ProcurementTab from "@/components/project-workspace/ProcurementTab";
import TransactionsTab from "@/components/project-workspace/TransactionsTab";
import UCSOETab from "@/components/project-workspace/UCSOETab";
import ProjectComplianceTab from "@/components/project-workspace/ProjectComplianceTab";
import ProjectDocumentsTab from "@/components/project-workspace/ProjectDocumentsTab";
import AuditLogTab from "@/components/project-workspace/AuditLogTab";

interface ProjectDetail {
  id: string;
  name: string;
  code: string | null;
  type: string;
  status: string;
  budget_total: number;
  start_date: string | null;
  end_date: string | null;
  funding_source: string | null;
}

export default function ProjectWorkspace() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const { company } = useCompany();
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [hasGrant, setHasGrant] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company || !projectId) return;
    const load = async () => {
      const [{ data: proj }, { data: grants }] = await Promise.all([
        supabase.from("projects").select("*").eq("id", projectId).eq("company_id", company.id).single(),
        supabase.from("grants").select("id").eq("project_id", projectId).eq("company_id", company.id).limit(1),
      ]);
      setProject(proj as ProjectDetail | null);
      setHasGrant((grants ?? []).length > 0);
      setLoading(false);
    };
    load();
  }, [company, projectId]);

  if (loading) return <div className="flex items-center justify-center py-20 text-muted-foreground">Loading project…</div>;
  if (!project) return <div className="flex items-center justify-center py-20 text-muted-foreground">Project not found.</div>;

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

  return (
    <div className="animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 pb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/projects")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold text-foreground truncate">{project.name}</h1>
            {project.code && <span className="text-xs font-mono text-muted-foreground">{project.code}</span>}
            <Badge variant="outline" className="capitalize">{project.type}</Badge>
            <Badge variant={project.status === "active" ? "default" : "secondary"} className="capitalize">{project.status}</Badge>
            {hasGrant && <Badge className="bg-chart-2/20 text-chart-2 border-chart-2/30">CSR/Grant</Badge>}
          </div>
          <p className="text-sm text-muted-foreground mt-0.5">Budget: {fmt(project.budget_total)}</p>
        </div>
      </div>

      {/* Tranche Utilization */}
      <div className="mt-4">
        <TrancheUtilizationWidget companyId={company?.id} projectId={projectId} compact />
      </div>

      {/* Tabs */}
      <Tabs defaultValue="dashboard" className="mt-4">
        <TabsList className="flex flex-wrap h-auto gap-1">
          <TabsTrigger value="dashboard">Dashboard</TabsTrigger>
          <TabsTrigger value="founder">Founder View</TabsTrigger>
          <TabsTrigger value="milestones">Milestones</TabsTrigger>
          <TabsTrigger value="procurement">Procurement</TabsTrigger>
          <TabsTrigger value="transactions">Transactions</TabsTrigger>
          {hasGrant && <TabsTrigger value="ucsoe">UC & SOE</TabsTrigger>}
          <TabsTrigger value="compliance">Compliance</TabsTrigger>
          <TabsTrigger value="documents">Documents</TabsTrigger>
          <TabsTrigger value="audit">Audit Log</TabsTrigger>
        </TabsList>

        <TabsContent value="dashboard"><ProjectDashboardTab projectId={project.id} /></TabsContent>
        <TabsContent value="founder"><FounderViewTab projectId={project.id} /></TabsContent>
        <TabsContent value="milestones"><MilestonesTab projectId={project.id} /></TabsContent>
        <TabsContent value="procurement"><ProcurementTab projectId={project.id} /></TabsContent>
        <TabsContent value="transactions"><TransactionsTab projectId={project.id} /></TabsContent>
        {hasGrant && <TabsContent value="ucsoe"><UCSOETab projectId={project.id} /></TabsContent>}
        <TabsContent value="compliance"><ProjectComplianceTab projectId={project.id} /></TabsContent>
        <TabsContent value="documents"><ProjectDocumentsTab projectId={project.id} /></TabsContent>
        <TabsContent value="audit"><AuditLogTab projectId={project.id} /></TabsContent>
      </Tabs>
    </div>
  );
}
