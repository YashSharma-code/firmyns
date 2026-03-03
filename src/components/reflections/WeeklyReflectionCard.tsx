import { useState, useEffect } from "react";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/hooks/use-toast";
import { format, startOfWeek, endOfWeek, subWeeks, isThisWeek, isFriday, isToday } from "date-fns";
import { ClipboardList, TrendingDown, FileText, Target, Shield, IndianRupee, Send, CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

interface AutoSummary {
  expenses_count: number;
  expenses_total: number;
  documents_uploaded: number;
  milestones_updated: string[];
  compliance_overdue: number;
  runway_months: number | null;
}

export default function WeeklyReflectionCard() {
  const { company } = useCompany();
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [existing, setExisting] = useState<any>(null);

  const [summary, setSummary] = useState<AutoSummary | null>(null);
  const [wentWell, setWentWell] = useState("");
  const [blockers, setBlockers] = useState("");
  const [nextWeekFocus, setNextWeekFocus] = useState("");

  const now = new Date();
  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(now, { weekStartsOn: 1 });
  const weekLabel = `${format(weekStart, "MMM d")} — ${format(weekEnd, "MMM d, yyyy")}`;

  // Show on Fridays or if no reflection for this week
  const shouldShow = isFriday(now) || isToday(now);

  useEffect(() => {
    if (!company) return;
    loadData();
  }, [company]);

  const loadData = async () => {
    if (!company) return;
    setLoading(true);

    const weekStartStr = format(weekStart, "yyyy-MM-dd");
    const weekEndStr = format(weekEnd, "yyyy-MM-dd");

    // Check for existing reflection
    const { data: reflections } = await supabase
      .from("weekly_reflections")
      .select("*")
      .eq("company_id", company.id)
      .eq("week_start", weekStartStr)
      .limit(1);

    if (reflections && reflections.length > 0) {
      const r = reflections[0];
      setExisting(r);
      setWentWell(r.went_well || "");
      setBlockers(r.blockers || "");
      setNextWeekFocus(r.next_week_focus || "");
      setSummary(r.auto_summary as unknown as AutoSummary || null);
      setLoading(false);
      return;
    }

    // Generate auto-summary from activity data
    const [expenses, docs, milestones, compliance] = await Promise.all([
      supabase.from("expenses").select("id, amount").eq("company_id", company.id).eq("is_deleted", false).gte("created_at", weekStartStr).lte("created_at", weekEndStr),
      supabase.from("documents").select("id").eq("company_id", company.id).gte("created_at", weekStartStr).lte("created_at", weekEndStr),
      supabase.from("milestones").select("title, completion_percent").eq("company_id", company.id).gte("updated_at", weekStartStr).lte("updated_at", weekEndStr),
      supabase.from("compliance_items").select("id").eq("company_id", company.id).eq("status", "pending").lt("due_date", weekEndStr),
    ]);

    const expTotal = (expenses.data ?? []).reduce((s, e) => s + Number(e.amount || 0), 0);
    const autoSummary: AutoSummary = {
      expenses_count: expenses.data?.length ?? 0,
      expenses_total: expTotal,
      documents_uploaded: docs.data?.length ?? 0,
      milestones_updated: (milestones.data ?? []).map(m => `${m.title} (${m.completion_percent}%)`),
      compliance_overdue: compliance.data?.length ?? 0,
      runway_months: null,
    };

    setSummary(autoSummary);
    setLoading(false);
  };

  const handleSave = async (share = false) => {
    if (!company || !user) return;
    setSaving(true);
    try {
      const payload = {
        company_id: company.id,
        created_by: user.id,
        week_start: format(weekStart, "yyyy-MM-dd"),
        week_end: format(weekEnd, "yyyy-MM-dd"),
        auto_summary: JSON.parse(JSON.stringify(summary)),
        went_well: wentWell.trim() || null,
        blockers: blockers.trim() || null,
        next_week_focus: nextWeekFocus.trim() || null,
        shared_with_incubator: share,
        shared_at: share ? new Date().toISOString() : null,
      };

      if (existing) {
        const { error } = await supabase.from("weekly_reflections").update(payload).eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("weekly_reflections").insert(payload);
        if (error) throw error;
      }

      toast({
        title: share ? "Reflection saved & shared" : "Reflection saved",
        description: share ? "Your incubator can now view this update." : "Your weekly journal is updated.",
      });
      setExisting({ ...existing, ...payload });
    } catch (e: any) {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) return null;

  return (
    <Card className="border-primary/20 overflow-hidden">
      <div className="h-1 bg-gradient-to-r from-primary to-chart-4" />
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <ClipboardList className="h-4 w-4 text-primary" />
          Your Week at a Glance
          <Badge variant="secondary" className="ml-auto text-[10px]">{weekLabel}</Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Auto-generated summary */}
        {summary && (
          <div className="space-y-1.5 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <IndianRupee className="h-3.5 w-3.5" />
              <span>Recorded <strong className="text-foreground">{summary.expenses_count}</strong> expenses totaling <strong className="text-foreground">{fmt(summary.expenses_total)}</strong></span>
            </div>
            {summary.milestones_updated.length > 0 && (
              <div className="flex items-start gap-2 text-muted-foreground">
                <Target className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                <span>Updated milestones: {summary.milestones_updated.join(", ")}</span>
              </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
              <FileText className="h-3.5 w-3.5" />
              <span>Uploaded <strong className="text-foreground">{summary.documents_uploaded}</strong> documents</span>
            </div>
            {summary.compliance_overdue > 0 && (
              <div className="flex items-center gap-2 text-destructive">
                <Shield className="h-3.5 w-3.5" />
                <span><strong>{summary.compliance_overdue}</strong> compliance item(s) still overdue</span>
              </div>
            )}
          </div>
        )}

        {/* Reflection fields */}
        <div className="space-y-3 pt-2 border-t">
          <div>
            <label className="text-xs font-medium text-muted-foreground">What went well this week?</label>
            <Textarea
              placeholder="Wins, progress, good news..."
              value={wentWell}
              onChange={e => setWentWell(e.target.value)}
              className="mt-1 min-h-[60px]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">What's blocking you?</label>
            <Textarea
              placeholder="Challenges, dependencies, delays..."
              value={blockers}
              onChange={e => setBlockers(e.target.value)}
              className="mt-1 min-h-[60px]"
            />
          </div>
          <div>
            <label className="text-xs font-medium text-muted-foreground">Focus for next week?</label>
            <Textarea
              placeholder="Top priorities and goals..."
              value={nextWeekFocus}
              onChange={e => setNextWeekFocus(e.target.value)}
              className="mt-1 min-h-[60px]"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-1">
          <Button onClick={() => handleSave(false)} disabled={saving} size="sm" variant="outline" className="flex-1 gap-1.5">
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
            Save
          </Button>
          <Button onClick={() => handleSave(true)} disabled={saving} size="sm" className="flex-1 gap-1.5">
            <Send className="h-3.5 w-3.5" /> Save & Share with Incubator
          </Button>
        </div>

        {existing?.shared_with_incubator && (
          <p className="text-[10px] text-muted-foreground text-center">
            ✓ Shared with incubator on {existing.shared_at ? format(new Date(existing.shared_at), "dd MMM, h:mm a") : "—"}
          </p>
        )}
      </CardContent>
    </Card>
  );
}
