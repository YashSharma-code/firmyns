import { useState, useEffect, useCallback } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Bell, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { cn } from "@/lib/utils";

interface Notification {
  id: string;
  title: string;
  severity: "error" | "warning" | "info";
  href: string;
}

export function useNotifications() {
  const { company } = useCompany();
  const [notifications, setNotifications] = useState<Notification[]>([]);

  const load = useCallback(async () => {
    if (!company) return;
    const today = new Date().toISOString().split("T")[0];
    const items: Notification[] = [];

    const [compliance, expenses, milestones, tasks] = await Promise.all([
      supabase.from("compliance_items").select("id, name, due_date, status").eq("company_id", company.id).neq("status", "completed"),
      supabase.from("expenses").select("id, description, amount, paid_amount, due_date").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false),
      supabase.from("milestones").select("id, title, due_date, status").eq("company_id", company.id).eq("status", "active"),
      supabase.from("tasks").select("id, title, source_event, due_date").eq("company_id", company.id).eq("status", "pending").in("source_event", ["payroll_prep_reminder", "payment_due", "increment_check"]).limit(5),
    ]);

    // Overdue compliance
    (compliance.data ?? []).filter(c => c.due_date < today).forEach(c => {
      items.push({ id: `comp-${c.id}`, title: `${c.name} overdue`, severity: "error", href: "/reports" });
    });

    // Due this week compliance
    const weekAhead = new Date(Date.now() + 7 * 86400000).toISOString().split("T")[0];
    (compliance.data ?? []).filter(c => c.due_date >= today && c.due_date <= weekAhead).forEach(c => {
      items.push({ id: `comp-soon-${c.id}`, title: `${c.name} due soon`, severity: "warning", href: "/reports" });
    });

    // Unpaid expenses
    const unpaid = (expenses.data ?? []).filter(e => Number(e.amount) - Number(e.paid_amount || 0) > 0);
    if (unpaid.length > 0) {
      items.push({ id: "unpaid-expenses", title: `${unpaid.length} payment(s) pending`, severity: "warning", href: "/money" });
    }

    // Overdue milestones
    (milestones.data ?? []).filter(m => m.due_date && m.due_date < today).forEach(m => {
      items.push({ id: `ms-${m.id}`, title: `${m.title} milestone overdue`, severity: "error", href: "/projects" });
    });

    // Payroll auto-task notifications
    (tasks.data ?? []).forEach((t: any) => {
      items.push({ id: `task-${t.id}`, title: t.title, severity: "warning", href: "/payroll" });
    });

    setNotifications(items.slice(0, 15));
  }, [company]);

  useEffect(() => { load(); }, [load]);

  return { notifications, count: notifications.length, reload: load };
}

interface NotificationBellProps {
  className?: string;
}

export default function NotificationBell({ className }: NotificationBellProps) {
  const { notifications, count } = useNotifications();
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  const severityStyles = {
    error: "border-l-destructive bg-destructive/5",
    warning: "border-l-warning bg-warning/5",
    info: "border-l-primary bg-primary/5",
  };

  return (
    <div className={cn("relative", className)}>
      <button
        onClick={() => setOpen(!open)}
        className="relative flex h-9 w-9 items-center justify-center rounded-lg hover:bg-accent transition-colors"
      >
        <Bell className="h-4.5 w-4.5 text-muted-foreground" />
        {count > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground">
            {count > 9 ? "9+" : count}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 top-full mt-2 z-50 w-80 rounded-xl border bg-card shadow-xl animate-in fade-in slide-in-from-top-2 duration-200">
            <div className="flex items-center justify-between px-4 py-3 border-b">
              <h3 className="text-sm font-semibold text-foreground">Notifications</h3>
              <button onClick={() => setOpen(false)} className="text-muted-foreground hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <p className="px-4 py-6 text-center text-sm text-muted-foreground">All clear! No pending notifications.</p>
              ) : (
                notifications.map(n => (
                  <button
                    key={n.id}
                    onClick={() => { navigate(n.href); setOpen(false); }}
                    className={cn(
                      "w-full text-left px-4 py-3 border-l-2 hover:bg-accent/50 transition-colors text-sm",
                      severityStyles[n.severity]
                    )}
                  >
                    {n.title}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
