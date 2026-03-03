import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface LogEntry {
  id: string;
  action: string;
  entity_type: string;
  entity_label: string | null;
  created_at: string;
}

const FILTERS = ["all", "expense", "document", "compliance", "project", "payment"] as const;
type Filter = typeof FILTERS[number];

const filterLabels: Record<Filter, string> = {
  all: "All",
  expense: "Expenses",
  document: "Documents",
  compliance: "Compliance",
  project: "Projects",
  payment: "Payments",
};

export default function ActivityFeed() {
  const { company } = useCompany();
  const [entries, setEntries] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<Filter>("all");

  useEffect(() => {
    if (!company) return;
    const load = async () => {
      const { data } = await supabase
        .from("activity_log")
        .select("id, action, entity_type, entity_label, created_at")
        .eq("company_id", company.id)
        .order("created_at", { ascending: false })
        .limit(20);
      setEntries((data ?? []) as LogEntry[]);
      setLoading(false);
    };
    load();
  }, [company]);

  const filtered = filter === "all"
    ? entries
    : entries.filter((e) => e.entity_type === filter);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-sm font-semibold">
          <Activity className="h-4 w-4 text-muted-foreground" />
          Recent Activity
        </CardTitle>
      </CardHeader>
      <CardContent>
        {/* Filter tabs */}
        <div className="flex flex-wrap gap-1.5 mb-3">
          {FILTERS.map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "ghost"}
              size="sm"
              className="h-7 text-xs px-2.5"
              onClick={() => setFilter(f)}
            >
              {filterLabels[f]}
            </Button>
          ))}
        </div>

        {loading ? (
          <p className="text-sm text-muted-foreground py-4">Loading…</p>
        ) : filtered.length === 0 ? (
          <p className="text-sm text-muted-foreground py-4 text-center">No activity for this filter.</p>
        ) : (
          <div className="space-y-2">
            {filtered.slice(0, 10).map((e) => (
              <div key={e.id} className="flex items-center gap-3 text-xs rounded-md p-2 hover:bg-accent/50 transition-colors">
                <div className="h-2 w-2 rounded-full bg-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <span className="text-foreground">{e.action}</span>
                  {e.entity_label && <span className="text-muted-foreground"> – {e.entity_label}</span>}
                </div>
                <Badge variant="outline" className="text-[9px] shrink-0 capitalize">{e.entity_type}</Badge>
                <span className="text-[10px] text-muted-foreground shrink-0">
                  {formatDistanceToNow(new Date(e.created_at), { addSuffix: true })}
                </span>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
