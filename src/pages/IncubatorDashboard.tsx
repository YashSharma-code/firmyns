import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Building2, ClipboardList, FileText, Users, CheckCircle2, XCircle, 
  MessageSquare, ThumbsUp, ThumbsDown, Info,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import TrancheUtilizationWidget from "@/components/shared/TrancheUtilizationWidget";
import { format } from "date-fns";

interface Application {
  id: string;
  company_id: string;
  status: string;
  created_at: string;
  companies: { name: string } | null;
  incubation_programs: { name: string } | null;
}

export default function IncubatorDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [selectedApp, setSelectedApp] = useState<Application | null>(null);
  const [feedbackContent, setFeedbackContent] = useState("");
  const [feedbackType, setFeedbackType] = useState("general");
  const [visibleToStartup, setVisibleToStartup] = useState(false);

  useEffect(() => {
    if (!user) return;
    const load = async () => {
      // Get programs managed by this user
      const { data: programs } = await supabase.from("incubation_programs")
        .select("id").eq("managed_by_user_id", user.id);
      const progIds = (programs ?? []).map(p => p.id);
      if (progIds.length === 0) { setLoading(false); return; }

      const { data: apps } = await supabase.from("program_applications")
        .select("id, company_id, status, created_at, companies:company_id(name), incubation_programs:program_id(name)")
        .in("program_id", progIds)
        .order("created_at", { ascending: false });
      setApplications((apps ?? []) as unknown as Application[]);
      setLoading(false);
    };
    load();
  }, [user]);

  const updateStatus = async (appId: string, status: string) => {
    if (!user) return;
    const { error } = await supabase.from("program_applications")
      .update({ status, reviewed_by: user.id, reviewed_at: new Date().toISOString() })
      .eq("id", appId);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: `Application ${status}` });
    setApplications(prev => prev.map(a => a.id === appId ? { ...a, status } : a));
  };

  const submitFeedback = async () => {
    if (!user || !selectedApp) return;
    const { error } = await supabase.from("incubator_feedback").insert({
      program_application_id: selectedApp.id,
      company_id: selectedApp.company_id,
      reviewer_user_id: user.id,
      feedback_type: feedbackType,
      content: feedbackContent,
      is_visible_to_startup: visibleToStartup,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Feedback submitted" });
    setFeedbackOpen(false);
    setFeedbackContent("");
    setSelectedApp(null);
  };

  const submitted = applications.filter(a => a.status === "submitted").length;
  const accepted = applications.filter(a => a.status === "accepted").length;
  const rejected = applications.filter(a => a.status === "rejected").length;

  return (
    <div className="animate-fade-in">
      <PageHeader title="Incubator Dashboard" description="Review startups and manage applications" />

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <StatCard title="Total Applications" value={String(applications.length)} icon={ClipboardList} />
        <StatCard title="Pending Review" value={String(submitted)} icon={Info} />
        <StatCard title="Accepted" value={String(accepted)} icon={CheckCircle2} />
        <StatCard title="Rejected" value={String(rejected)} icon={XCircle} />
      </div>

      <Tabs defaultValue="applications">
        <TabsList className="mb-4">
          <TabsTrigger value="applications"><ClipboardList className="h-3.5 w-3.5 mr-1" />Applications</TabsTrigger>
          <TabsTrigger value="startups"><Building2 className="h-3.5 w-3.5 mr-1" />Assigned Startups</TabsTrigger>
        </TabsList>

        <TabsContent value="applications">
          {!loading && applications.length === 0 ? (
            <EmptyState icon={ClipboardList} title="No applications" description="Applications will appear when startups apply to your programs." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Startup</TableHead>
                    <TableHead>Program</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Applied</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {applications.map(app => (
                    <TableRow key={app.id}>
                      <TableCell className="font-medium">{app.companies?.name || "—"}</TableCell>
                      <TableCell>{app.incubation_programs?.name || "—"}</TableCell>
                      <TableCell>
                        <Badge variant={app.status === "accepted" ? "default" : app.status === "rejected" ? "destructive" : "outline"} className="capitalize">
                          {app.status.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {format(new Date(app.created_at), "dd MMM yyyy")}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {app.status === "submitted" && (
                            <>
                              <Button size="sm" variant="outline" onClick={() => updateStatus(app.id, "under_review")}>Review</Button>
                              <Button size="sm" onClick={() => updateStatus(app.id, "accepted")}>
                                <ThumbsUp className="h-3.5 w-3.5" />
                              </Button>
                              <Button size="sm" variant="destructive" onClick={() => updateStatus(app.id, "rejected")}>
                                <ThumbsDown className="h-3.5 w-3.5" />
                              </Button>
                            </>
                          )}
                          {app.status === "under_review" && (
                            <>
                              <Button size="sm" onClick={() => updateStatus(app.id, "accepted")}>Accept</Button>
                              <Button size="sm" variant="destructive" onClick={() => updateStatus(app.id, "rejected")}>Reject</Button>
                            </>
                          )}
                          <Button size="sm" variant="ghost" onClick={() => { setSelectedApp(app); setFeedbackOpen(true); }}>
                            <MessageSquare className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="startups">
          {(() => {
            const acceptedApps = applications.filter(a => a.status === "accepted");
            if (acceptedApps.length === 0) return <EmptyState icon={Building2} title="No assigned startups" description="Accept applications to see startups here." />;
            return (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {acceptedApps.map(app => (
                   <Card key={app.id}>
                     <CardHeader className="pb-2">
                       <CardTitle className="text-base flex items-center gap-2">
                         <Building2 className="h-4 w-4 text-primary" />
                         {app.companies?.name || "Startup"}
                       </CardTitle>
                     </CardHeader>
                     <CardContent className="space-y-2">
                       <p className="text-sm text-muted-foreground">Program: {app.incubation_programs?.name}</p>
                       <Badge>Accepted</Badge>
                       <TrancheUtilizationWidget companyId={app.company_id} compact />
                     </CardContent>
                   </Card>
                ))}
              </div>
            );
          })()}
        </TabsContent>
      </Tabs>

      {/* Feedback Dialog */}
      <Dialog open={feedbackOpen} onOpenChange={setFeedbackOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add Feedback</DialogTitle></DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Feedback Type</Label>
              <Select value={feedbackType} onValueChange={setFeedbackType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="request_info">Request More Info</SelectItem>
                  <SelectItem value="recommendation">Recommendation</SelectItem>
                  <SelectItem value="rejection">Rejection Reason</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Feedback</Label>
              <Textarea value={feedbackContent} onChange={e => setFeedbackContent(e.target.value)} placeholder="Enter your feedback..." rows={4} />
            </div>
            <div className="flex items-center gap-2">
              <Switch checked={visibleToStartup} onCheckedChange={setVisibleToStartup} />
              <Label className="text-sm">Visible to startup</Label>
            </div>
            <Button className="w-full" onClick={submitFeedback} disabled={!feedbackContent.trim()}>Submit Feedback</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
