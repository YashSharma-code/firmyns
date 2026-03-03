import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { AlertTriangle, Shield, Clock, FileWarning } from "lucide-react";

const INCIDENT_TYPES = [
  { value: "data_breach", label: "Data Breach" },
  { value: "unauthorized_access", label: "Unauthorized Access" },
  { value: "malware", label: "Malware / Ransomware" },
  { value: "phishing", label: "Phishing Attack" },
  { value: "ddos", label: "DDoS Attack" },
  { value: "insider_threat", label: "Insider Threat" },
  { value: "other", label: "Other" },
];

const SEVERITY_LEVELS = [
  { value: "critical", label: "Critical", color: "destructive" as const },
  { value: "high", label: "High", color: "destructive" as const },
  { value: "medium", label: "Medium", color: "secondary" as const },
  { value: "low", label: "Low", color: "outline" as const },
];

export default function SecurityIncidentReport() {
  const { user } = useAuth();
  const { company } = useCompany();
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: "",
    incident_type: "data_breach",
    severity: "medium",
    description: "",
    affected_systems: "",
    affected_users_count: 0,
  });

  const handleSubmit = async () => {
    if (!user || !company || !form.title) return;
    setSubmitting(true);
    try {
      const { error } = await supabase.from("security_incidents" as any).insert({
        company_id: company.id,
        reported_by: user.id,
        title: form.title,
        incident_type: form.incident_type,
        severity: form.severity,
        description: form.description || null,
        affected_systems: form.affected_systems || null,
        affected_users_count: form.affected_users_count,
        discovery_time: new Date().toISOString(),
      });
      if (error) throw error;

      toast({
        title: "Incident reported",
        description: "Per CERT-In guidelines, critical incidents must be reported within 6 hours of discovery. Contact incident@cert-in.org.in for formal submission.",
      });
      setDialogOpen(false);
      setForm({ title: "", incident_type: "data_breach", severity: "medium", description: "", affected_systems: "", affected_users_count: 0 });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Shield className="h-4 w-4 text-primary" />
            Security Incident Reporting (CERT-In)
          </CardTitle>
          <CardDescription>
            As per CERT-In Directions (April 2022), cybersecurity incidents must be reported within 6 hours of discovery.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="flex items-center gap-3 rounded-lg border border-border p-3">
              <Clock className="h-5 w-5 text-warning shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Reporting Window</p>
                <p className="text-sm font-medium">6 hours</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border p-3">
              <FileWarning className="h-5 w-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Report To</p>
                <p className="text-sm font-medium">incident@cert-in.org.in</p>
              </div>
            </div>
            <div className="flex items-center gap-3 rounded-lg border border-border p-3">
              <AlertTriangle className="h-5 w-5 text-muted-foreground shrink-0" />
              <div>
                <p className="text-xs text-muted-foreground">Mandatory For</p>
                <p className="text-sm font-medium">All companies</p>
              </div>
            </div>
          </div>

          <Button onClick={() => setDialogOpen(true)} variant="destructive" size="sm">
            <AlertTriangle className="h-4 w-4 mr-1.5" />
            Report Security Incident
          </Button>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="text-destructive">Report Security Incident</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="space-y-2">
              <Label>Incident Title *</Label>
              <Input
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="Brief description of the incident"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Incident Type</Label>
                <Select value={form.incident_type} onValueChange={(v) => setForm((f) => ({ ...f, incident_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {INCIDENT_TYPES.map((t) => (
                      <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Severity</Label>
                <Select value={form.severity} onValueChange={(v) => setForm((f) => ({ ...f, severity: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {SEVERITY_LEVELS.map((s) => (
                      <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Description</Label>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                placeholder="What happened, when was it discovered, what data/systems were affected…"
                rows={4}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Affected Systems</Label>
                <Input
                  value={form.affected_systems}
                  onChange={(e) => setForm((f) => ({ ...f, affected_systems: e.target.value }))}
                  placeholder="e.g. Database, Auth, Storage"
                />
              </div>
              <div className="space-y-2">
                <Label>Estimated Users Affected</Label>
                <Input
                  type="number"
                  value={form.affected_users_count}
                  onChange={(e) => setForm((f) => ({ ...f, affected_users_count: parseInt(e.target.value) || 0 }))}
                  min={0}
                />
              </div>
            </div>
            <div className="rounded-lg border border-destructive/20 bg-destructive/5 p-3">
              <p className="text-xs text-muted-foreground">
                <strong>CERT-In Requirement:</strong> After logging here, you must also submit to <span className="font-medium text-foreground">incident@cert-in.org.in</span> within 6 hours.
                Include: type of incident, date/time, systems affected, brief description, and remedial actions taken.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleSubmit} disabled={submitting || !form.title}>
              {submitting ? "Submitting…" : "Log Incident"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
