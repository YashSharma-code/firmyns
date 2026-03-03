import { useState, useEffect, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, Circle, Rocket, ChevronDown, ChevronUp, ArrowRight, Sparkles, Lightbulb } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface CheckItem {
  key: string;
  label: string;
  done: boolean;
  href: string;
  tip: string;
}

export default function StartHereChecklist() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [checks, setChecks] = useState<CheckItem[]>([]);
  const [open, setOpen] = useState(true);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    if (!company) return;
    const [profile, bank, expenses, projects, compliance, docs, teamMembers] = await Promise.all([
      supabase.from("companies").select("pan, cin, gstin").eq("id", company.id).single(),
      supabase.from("bank_accounts").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("expenses").select("id", { count: "exact", head: true }).eq("company_id", company.id).eq("is_deleted", false),
      supabase.from("projects").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("compliance_items").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("documents").select("id", { count: "exact", head: true }).eq("company_id", company.id),
      supabase.from("company_users").select("id", { count: "exact", head: true }).eq("company_id", company.id),
    ]);

    const hasProfile = !!(profile.data?.pan || profile.data?.cin || profile.data?.gstin);

    setChecks([
      { key: "profile", label: "Add company profile (PAN/CIN/GST)", done: hasProfile, href: "/settings", tip: "This unlocks compliance auto-detection and grant matching." },
      { key: "bank", label: "Add a bank account", done: (bank.count ?? 0) > 0, href: "/money?view=banking", tip: "Upload a bank statement to auto-reconcile transactions." },
      { key: "bill", label: "Record your first expense", done: (expenses.count ?? 0) > 0, href: "/money", tip: "Start tracking burn rate and cash flow from day one." },
      { key: "project", label: "Create a project or cost center", done: (projects.count ?? 0) > 0, href: "/projects", tip: "Tag expenses to projects for grant utilization tracking." },
      { key: "compliance", label: "Set up compliance calendar", done: (compliance.count ?? 0) > 0, href: "/governance?tab=compliance", tip: "Auto-generate GST, MCA, TDS deadlines based on your entity type." },
      { key: "document", label: "Upload your first document", done: (docs.count ?? 0) > 0, href: "/documents", tip: "Keep invoices, agreements, and receipts in your secure vault." },
      { key: "team", label: "Invite a team member", done: (teamMembers.count ?? 0) > 1, href: "/settings?tab=team", tip: "Add your CA, co-founder, or finance head with role-based access." },
    ]);
    setLoaded(true);
  }, [company]);

  useEffect(() => { load(); }, [load]);

  if (!loaded) return null;

  const doneCount = checks.filter(c => c.done).length;
  const pct = Math.round((doneCount / checks.length) * 100);

  if (pct === 100) return null;

  const nextAction = checks.find(c => !c.done);

  return (
    <Card className="mb-6 border-primary/20 overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <Rocket className="h-4 w-4 text-primary" />
            Get Started with Firmyn
            <Badge variant="secondary" className="text-xs">{doneCount}/{checks.length} done</Badge>
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => setOpen(!open)} className="h-7 w-7 p-0">
            {open ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </Button>
        </div>
        <Progress value={pct} className="h-2 mt-2" />
        {!open && nextAction && (
          <button
            onClick={() => navigate(nextAction.href)}
            className="mt-2 flex items-center gap-2 text-xs text-primary hover:underline"
          >
            <Sparkles className="h-3 w-3" /> Next: {nextAction.label}
            <ArrowRight className="h-3 w-3" />
          </button>
        )}
      </CardHeader>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <CardContent className="space-y-1 pt-0 pb-4">
              {checks.map(c => (
                <button
                  key={c.key}
                  onClick={() => !c.done && navigate(c.href)}
                  className={`w-full flex items-start gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors text-left ${
                    c.done
                      ? "text-muted-foreground"
                      : "hover:bg-accent/10 text-foreground cursor-pointer"
                  }`}
                  disabled={c.done}
                >
                  {c.done ? (
                    <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))] shrink-0 mt-0.5" />
                  ) : (
                    <Circle className="h-4 w-4 text-muted-foreground/40 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <span className={c.done ? "line-through" : "font-medium"}>{c.label}</span>
                    {!c.done && (
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-start gap-1">
                        <Lightbulb className="h-3 w-3 shrink-0 mt-0.5 text-warning" />
                        {c.tip}
                      </p>
                    )}
                  </div>
                  {!c.done && <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />}
                </button>
              ))}
            </CardContent>
          </motion.div>
        )}
      </AnimatePresence>
    </Card>
  );
}
