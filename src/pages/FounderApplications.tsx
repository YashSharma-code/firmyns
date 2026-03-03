import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Send, ClipboardList, MessageSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

interface Program {
  id: string;
  name: string;
  organization_name: string;
  program_type: string;
  application_deadline: string | null;
  status: string;
}

interface Application {
  id: string;
  program_id: string;
  status: string;
  created_at: string;
  incubation_programs: {
    name: string;
    organization_name: string;
  } | null;
}

interface Feedback {
  id: string;
  content: string;
  feedback_type: string;
  created_at: string;
  is_visible_to_startup: boolean;
}

export default function FounderApplications() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [programs, setPrograms] = useState<Program[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [feedback, setFeedback] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [applyOpen, setApplyOpen] = useState(false);
  const [selectedProgram, setSelectedProgram] = useState("");

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const [progsRes, appsRes] = await Promise.all([
        supabase.from("incubation_programs").select("*").eq("status", "active").order("created_at", { ascending: false }),
        supabase.from("program_applications").select("id, program_id, status, created_at, incubation_programs(name, organization_name)")
          .eq("company_id", company.id).order("created_at", { ascending: false }),
      ]);
      setPrograms((progsRes.data ?? []) as Program[]);
      setApplications((appsRes.data ?? []) as unknown as Application[]);

      // Get feedback visible to startup
      const appIds = (appsRes.data ?? []).map((a: { id: string }) => a.id);
      if (appIds.length > 0) {
        const { data: fb } = await supabase.from("incubator_feedback")
          .select("*").in("program_application_id", appIds)
          .eq("is_visible_to_startup", true)
          .order("created_at", { ascending: false });
        setFeedback((fb ?? []) as unknown as Feedback[]);
      }
      setLoading(false);
    };
    load();
  }, [company]);

  const handleApply = async () => {
    if (!company || !user || !selectedProgram) return;
    const { error } = await supabase.from("program_applications").insert({
      program_id: selectedProgram,
      company_id: company.id,
      applied_by: user.id,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Application submitted!" });
    setApplyOpen(false);
    setSelectedProgram("");
    // Refresh
    const { data } = await supabase.from("program_applications")
      .select("id, program_id, status, created_at, incubation_programs(name, organization_name)")
      .eq("company_id", company.id).order("created_at", { ascending: false });
    setApplications((data ?? []) as unknown as Application[]);
  };

  const appliedIds = new Set(applications.map(a => a.program_id));
  const availablePrograms = programs.filter(p => !appliedIds.has(p.id));

  const statusColor = (s: string) => {
    switch (s) {
      case "accepted": return "default";
      case "rejected": return "destructive";
      case "under_review": return "secondary";
      default: return "outline";
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Applications"
        description="Apply to incubation programs and track your applications"
        actions={
          availablePrograms.length > 0 ? (
            <Dialog open={applyOpen} onOpenChange={setApplyOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Send className="mr-1.5 h-4 w-4" /> Apply to Program</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Apply to Program</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <Select value={selectedProgram} onValueChange={setSelectedProgram}>
                    <SelectTrigger><SelectValue placeholder="Select a program" /></SelectTrigger>
                    <SelectContent>
                      {availablePrograms.map(p => (
                        <SelectItem key={p.id} value={p.id}>
                          {p.name} — {p.organization_name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Documents marked as "Shared via Application" will be visible to the program reviewers.
                  </p>
                  <Button className="w-full" onClick={handleApply} disabled={!selectedProgram}>Submit Application</Button>
                </div>
              </DialogContent>
            </Dialog>
          ) : undefined
        }
      />

      <Card className="mb-6">
        <CardHeader><CardTitle className="text-base">My Applications</CardTitle></CardHeader>
        <CardContent>
          {!loading && applications.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No applications yet" description="Apply to an active incubation or funding program." />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Program</TableHead>
                  <TableHead>Organization</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Applied</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {applications.map(a => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">{a.incubation_programs?.name || "—"}</TableCell>
                    <TableCell>{a.incubation_programs?.organization_name || "—"}</TableCell>
                    <TableCell>
                      <Badge variant={statusColor(a.status) as "default" | "destructive" | "secondary" | "outline"} className="capitalize">{a.status.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {format(new Date(a.created_at), "dd MMM yyyy")}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {feedback.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><MessageSquare className="h-4 w-4" /> Feedback</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {feedback.map(fb => (
              <div key={fb.id} className="rounded-md border p-3">
                <div className="flex items-center gap-2 mb-1">
                  <Badge variant="outline" className="capitalize">{fb.feedback_type.replace("_", " ")}</Badge>
                  <span className="text-xs text-muted-foreground">{format(new Date(fb.created_at), "dd MMM yyyy")}</span>
                </div>
                <p className="text-sm">{fb.content}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
