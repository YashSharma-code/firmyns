import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import ModuleCompletionBar from "./ModuleCompletionBar";
import {
  ClipboardList, FileWarning, AlertTriangle, ChevronRight, Timer,
} from "lucide-react";
import type { PendingAction } from "@/types/domain";

export default function MyActionsPanel() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [entries, setEntries] = useState<PendingAction[]>([]);
  const [modules, setModules] = useState<{ label: string; completed: number; total: number }[]>([]);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!company) return;
    const today = new Date().toISOString().split("T")[0];

    const [expenses, documents, compliance, projects, employees, bankAccounts, capTable] = await Promise.all([
      supabase.from("expenses").select("id, amount, paid_amount, status").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("documents").select("entity_id").eq("company_id", company.id).eq("entity_type", "expense"),
      supabase.from("compliance_items").select("id, due_date, status").eq("company_id", company.id),
      supabase.from("projects").select("id").eq("company_id", company.id),
      supabase.from("employees").select("id").eq("company_id", company.id).eq("status", "active"),
      supabase.from("bank_accounts").select("id").eq("company_id", company.id),
      supabase.from("cap_table_entries").select("id").eq("company_id", company.id),
    ]);

    const expData = expenses.data ?? [];
    const docIds = new Set((documents.data ?? []).map(d => d.entity_id));
    const compData = compliance.data ?? [];
    const pending: PendingAction[] = [];

    const draftExpenses = expData.filter(e => e.status === "draft").length;
    if (draftExpenses > 0) {
      pending.push({ label: `${draftExpenses} draft expense(s)`, count: draftExpenses, href: "/procurement", icon: ClipboardList, severity: "info", timeEstimate: "~1 min each", priority: "low" });
    }

    const missingDocs = expData.filter(e => !docIds.has(e.id) && Number(e.amount) > 0).length;
    if (missingDocs > 0) {
      pending.push({ label: `${missingDocs} expense(s) missing receipts`, count: missingDocs, href: "/upload", icon: FileWarning, severity: "warning", timeEstimate: "~1 min each", priority: "medium" });
    }

    const overdue = compData.filter(c => c.due_date < today && c.status !== "completed").length;
    if (overdue > 0) {
      pending.push({ label: `${overdue} overdue compliance filing(s)`, count: overdue, href: "/compliance", icon: AlertTriangle, severity: "error", timeEstimate: "~15 min each", priority: "high" });
    }

    const financeChecks = [expData.length > 0, (bankAccounts.data ?? []).length > 0];
    const complianceChecks = [compData.length > 0, overdue === 0];
    const teamChecks = [(employees.data ?? []).length > 0];
    const projectChecks = [(projects.data ?? []).length > 0, (capTable.data ?? []).length > 0];

    setModules([
      { label: "Finance", completed: financeChecks.filter(Boolean).length, total: financeChecks.length },
      { label: "Compliance", completed: complianceChecks.filter(Boolean).length, total: complianceChecks.length },
      { label: "Team", completed: teamChecks.filter(Boolean).length, total: teamChecks.length },
      { label: "Projects", completed: projectChecks.filter(Boolean).length, total: projectChecks.length },
    ]);

    const severityOrder: Record<string, number> = { error: 0, warning: 1, info: 2 };
    pending.sort((a, b) => (severityOrder[a.severity] ?? 3) - (severityOrder[b.severity] ?? 3));
    setEntries(pending);
    setLoaded(true);
  }, [company]);

  useEffect(() => { load(); }, [load]);

  if (!loaded) return null;

  const severityColor = (s: string) => {
    switch (s) {
      case "error": return "border-destructive/20 bg-destructive/5";
      case "warning": return "border-[hsl(var(--warning))]/20 bg-[hsl(var(--warning))]/5";
      default: return "border-primary/20 bg-primary/5";
    }
  };
  const iconColor = (s: string) => {
    switch (s) {
      case "error": return "text-destructive";
      case "warning": return "text-[hsl(var(--warning))]";
      default: return "text-primary";
    }
  };

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <ClipboardList className="h-4 w-4 text-primary" />
          My Actions
          {entries.length > 0 && <Badge variant="secondary" className="ml-auto">{entries.length}</Badge>}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {entries.length > 0 ? (
          <div className="space-y-2">
            {entries.map(e => {
              const Icon = e.icon;
              return (
                <button
                  key={e.label}
                  onClick={() => navigate(e.href)}
                  className={`w-full flex items-center gap-3 rounded-lg border p-3 text-left transition-colors hover:bg-accent ${severityColor(e.severity)}`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${iconColor(e.severity)}`} />
                  <div className="flex-1 min-w-0">
                    <span className="text-sm text-foreground">{e.label}</span>
                    <div className="flex items-center gap-2 mt-0.5">
                      {e.priority && (
                        <Badge
                          variant={e.priority === "high" ? "destructive" : e.priority === "medium" ? "secondary" : "outline"}
                          className="text-[9px] h-4"
                        >
                          {e.priority}
                        </Badge>
                      )}
                      {e.timeEstimate && (
                        <span className="text-[10px] text-muted-foreground flex items-center gap-0.5">
                          <Timer className="h-2.5 w-2.5" /> {e.timeEstimate}
                        </span>
                      )}
                    </div>
                  </div>
                  <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              );
            })}
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">No pending actions — you're all caught up!</p>
        )}

        <div className="space-y-2 pt-2 border-t">
          <p className="text-xs font-medium text-muted-foreground mb-2">Module Completion</p>
          {modules.map(m => (
            <ModuleCompletionBar key={m.label} label={m.label} completed={m.completed} total={m.total} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
