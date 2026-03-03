import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, CheckCircle2, Clock, AlertTriangle } from "lucide-react";
import { format, isPast, isWithinInterval, addDays } from "date-fns";

interface Milestone {
  id: string;
  title: string;
  status: string;
  completion_percent: number;
  start_date: string | null;
  end_date: string | null;
  project_id: string;
  projectName?: string;
}

export default function MilestoneTimeline() {
  const { company } = useCompany();
  const navigate = useNavigate();
  const [milestones, setMilestones] = useState<Milestone[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const [{ data: ms }, { data: projects }] = await Promise.all([
        supabase.from("milestones").select("id, title, status, completion_percent, start_date, end_date, project_id").eq("company_id", company.id).order("end_date", { ascending: true }),
        supabase.from("projects").select("id, name").eq("company_id", company.id),
      ]);

      const projMap = Object.fromEntries((projects ?? []).map((p) => [p.id, p.name]));
      setMilestones(
        (ms ?? []).map((m) => ({ ...m, projectName: projMap[m.project_id] || "Unknown" }))
      );
      setLoading(false);
    };
    load();
  }, [company]);

  const statusInfo = (m: Milestone) => {
    if (m.status === "completed" || m.completion_percent >= 100)
      return { icon: CheckCircle2, color: "text-success", bg: "bg-success", label: "Completed" };
    if (m.end_date && isPast(new Date(m.end_date)))
      return { icon: AlertTriangle, color: "text-destructive", bg: "bg-destructive", label: "Overdue" };
    if (m.end_date && isWithinInterval(new Date(m.end_date), { start: new Date(), end: addDays(new Date(), 30) }))
      return { icon: Clock, color: "text-warning", bg: "bg-warning", label: "Upcoming" };
    return { icon: Clock, color: "text-primary", bg: "bg-primary", label: "On Track" };
  };

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          Milestone Timeline
        </CardTitle>
      </CardHeader>
      <CardContent>
        {loading ? (
          <div className="h-48 flex items-center justify-center text-sm text-muted-foreground">Loading…</div>
        ) : milestones.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-8">No milestones set up yet.</p>
        ) : (
          <div className="space-y-0 relative">
            {/* Vertical timeline line */}
            <div className="absolute left-[11px] top-2 bottom-2 w-0.5 bg-border" />
            {milestones.map((m) => {
              const info = statusInfo(m);
              const Icon = info.icon;
              return (
                <button
                  key={m.id}
                  onClick={() => navigate(`/projects/${m.project_id}`)}
                  className="relative flex items-start gap-3 w-full text-left hover:bg-accent/50 rounded-lg p-2 transition-colors"
                >
                  <div className={`relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-card ${info.bg}`}>
                    <Icon className="h-3 w-3 text-card" />
                  </div>
                  <div className="flex-1 min-w-0 pt-0.5">
                    <p className="text-xs font-medium text-foreground truncate">{m.title}</p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <span className="text-[10px] text-muted-foreground truncate">{m.projectName}</span>
                      {m.end_date && (
                        <span className={`text-[10px] ${info.color}`}>{format(new Date(m.end_date), "dd MMM yy")}</span>
                      )}
                      <Badge variant="outline" className="text-[9px] h-4 ml-auto">{m.completion_percent}%</Badge>
                    </div>
                    {/* Progress bar */}
                    <div className="relative h-1 bg-muted rounded-full overflow-hidden mt-1.5">
                      <div className={`absolute inset-y-0 left-0 rounded-full ${info.bg}`} style={{ width: `${m.completion_percent}%` }} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
