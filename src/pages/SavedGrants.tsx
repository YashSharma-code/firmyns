import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Bookmark, IndianRupee, Clock, ChevronRight, Trash2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

export default function SavedGrants() {
  const navigate = useNavigate();
  const { company } = useCompany();
  const { toast } = useToast();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetch = useCallback(async () => {
    if (!company) return;
    const { data } = await supabase
      .from("company_grant_matches")
      .select("*, grant_schemes(*)")
      .eq("company_id", company.id)
      .eq("status", "saved")
      .order("saved_at", { ascending: false });
    setMatches((data ?? []).map((m: any) => ({ ...m, scheme: m.grant_schemes })));
    setLoading(false);
  }, [company]);

  useEffect(() => { fetch(); }, [fetch]);
  useRefetchOnFocus(fetch);

  const unsave = async (id: string) => {
    await supabase.from("company_grant_matches").update({ status: "matched", saved_at: null }).eq("id", id);
    toast({ title: "Grant removed from saved" });
    fetch();
  };

  return (
    <div className="animate-fade-in">
      <PageHeader title="Saved Grants" description="Grants you're tracking or planning to apply for" />

      {loading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : matches.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved grants"
          description="Save grants from Grant Radar to track them here."
          actionLabel="Open Grant Radar"
          onAction={() => navigate("/reports?tab=grants")}
        />
      ) : (
        <div className="space-y-3">
          {matches.map((m: any) => (
            <Card key={m.id} className="hover:shadow-md transition-shadow cursor-pointer" onClick={() => navigate(`/reports/grants/${m.grant_scheme_id}`)}>
              <CardContent className="p-4 flex items-center gap-4">
                <Bookmark className="h-5 w-5 text-primary fill-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-sm truncate">{m.scheme?.name}</h3>
                  <p className="text-xs text-muted-foreground">{m.scheme?.issuer}</p>
                  <div className="flex gap-1.5 mt-1">
                    <Badge variant="outline" className="text-[10px]">{m.scheme?.max_ticket_size > 0 ? fmt(m.scheme.max_ticket_size) : "Varies"}</Badge>
                    <Badge variant="outline" className="text-[10px] capitalize">{m.scheme?.deadline_type}</Badge>
                    {m.eligibility_gaps?.length > 0 && (
                      <Badge variant="secondary" className="text-[10px]">{m.eligibility_gaps.length} gaps</Badge>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <Badge className={`${m.fit_score >= 70 ? "bg-[hsl(var(--success))]" : m.fit_score >= 40 ? "bg-[hsl(var(--warning))]" : "bg-destructive"} text-white`}>
                    {m.fit_score}
                  </Badge>
                  <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); unsave(m.id); }}>
                    <Trash2 className="h-4 w-4 text-muted-foreground" />
                  </Button>
                  <ChevronRight className="h-4 w-4 text-muted-foreground" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
