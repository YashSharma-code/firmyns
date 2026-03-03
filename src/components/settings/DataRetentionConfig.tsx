import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Trash2, Clock, CheckCircle2 } from "lucide-react";

const RETENTION_OPTIONS = [
  { value: "30", label: "30 days" },
  { value: "60", label: "60 days" },
  { value: "90", label: "90 days (default)" },
  { value: "180", label: "180 days" },
  { value: "365", label: "1 year" },
];

export default function DataRetentionConfig() {
  const { user } = useAuth();
  const { company } = useCompany();
  const { toast } = useToast();
  const [retentionDays, setRetentionDays] = useState("90");
  const [autoPurge, setAutoPurge] = useState(false);
  const [lastPurge, setLastPurge] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [configId, setConfigId] = useState<string | null>(null);

  useEffect(() => {
    if (!company) return;
    supabase
      .from("data_retention_config" as any)
      .select("*")
      .eq("company_id", company.id)
      .maybeSingle()
      .then(({ data }: any) => {
        if (data) {
          setRetentionDays(String(data.retention_days));
          setAutoPurge(data.auto_purge_enabled);
          setLastPurge(data.last_purge_at);
          setConfigId(data.id);
        }
      });
  }, [company]);

  const handleSave = async () => {
    if (!company || !user) return;
    setSaving(true);
    try {
      if (configId) {
        const { error } = await supabase
          .from("data_retention_config" as any)
          .update({
            retention_days: parseInt(retentionDays),
            auto_purge_enabled: autoPurge,
          })
          .eq("id", configId);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("data_retention_config" as any)
          .insert({
            company_id: company.id,
            retention_days: parseInt(retentionDays),
            auto_purge_enabled: autoPurge,
          });
        if (error) throw error;
      }
      toast({ title: "Retention policy saved" });
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Trash2 className="h-4 w-4 text-primary" />
          Data Retention & Auto-Purge
        </CardTitle>
        <CardDescription>
          Configure how long soft-deleted records are retained before permanent deletion. Audit logs are never purged.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label>Retention Period</Label>
            <Select value={retentionDays} onValueChange={setRetentionDays}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {RETENTION_OPTIONS.map((o) => (
                  <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Soft-deleted records older than this will be permanently removed.
            </p>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>Auto-Purge</Label>
              <Switch checked={autoPurge} onCheckedChange={setAutoPurge} />
            </div>
            <p className="text-xs text-muted-foreground">
              When enabled, a scheduled process will permanently delete expired records daily.
            </p>
            {lastPurge && (
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                Last purge: {new Date(lastPurge).toLocaleDateString()}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-lg border border-border p-3">
          <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
          <p className="text-xs text-muted-foreground">
            <strong>Compliance note:</strong> Audit logs, consent records, and statutory filings are exempt from auto-purge
            and will be retained as per regulatory requirements.
          </p>
        </div>

        <Button size="sm" onClick={handleSave} disabled={saving}>
          {saving ? "Saving…" : "Save Retention Policy"}
        </Button>
      </CardContent>
    </Card>
  );
}
