import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ClipboardList, FileText, CheckCircle2, Clock } from "lucide-react";
import { format } from "date-fns";

interface Application {
  id: string;
  company_id: string;
  status: string;
  created_at: string;
  companies: { name: string } | null;
  incubation_programs: { name: string } | null;
}

export default function FundingAgencyDashboard() {
  const { user } = useAuth();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      // Funding reviewers see applications to programs of type 'funding'
      const { data: programs } = await supabase.from("incubation_programs")
        .select("id").eq("program_type", "funding");
      const progIds = (programs ?? []).map(p => p.id);
      if (progIds.length === 0) { setLoading(false); return; }

      const { data: apps } = await supabase.from("program_applications")
        .select("id, company_id, status, created_at, companies:company_id(name), incubation_programs:program_id(name)")
        .in("program_id", progIds)
        .order("created_at", { ascending: false });
      setApplications((apps ?? []) as Application[]);
      setLoading(false);
    };
    load();
  }, [user]);

  return (
    <div className="animate-fade-in">
      <PageHeader title="Funding Agency Dashboard" description="Review funding applications and access shared documents" />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <StatCard title="Total Applications" value={String(applications.length)} icon={ClipboardList} />
        <StatCard title="Under Review" value={String(applications.filter(a => a.status === "under_review").length)} icon={Clock} />
        <StatCard title="Accepted" value={String(applications.filter(a => a.status === "accepted").length)} icon={CheckCircle2} />
      </div>

      {!loading && applications.length === 0 ? (
        <EmptyState icon={ClipboardList} title="No applications" description="Funding applications will appear here." />
      ) : (
        <div className="data-table-wrapper">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Startup</TableHead>
                <TableHead>Program</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Applied</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {applications.map(app => (
                <TableRow key={app.id}>
                  <TableCell className="font-medium">{app.companies?.name || "—"}</TableCell>
                  <TableCell>{app.incubation_programs?.name || "—"}</TableCell>
                  <TableCell>
                    <Badge variant={app.status === "accepted" ? "default" : "outline"} className="capitalize">
                      {app.status.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-sm text-muted-foreground">
                    {format(new Date(app.created_at), "dd MMM yyyy")}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
