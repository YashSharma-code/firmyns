import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import PageHeader from "@/components/shared/PageHeader";
import EmptyState from "@/components/shared/EmptyState";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Loader2, Radar, RefreshCw, Filter, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import GrantRadarCard from "@/components/grant-radar/GrantRadarCard";

export default function GrantRadar() {
  const navigate = useNavigate();
  const { company } = useCompany();
  const { toast } = useToast();
  const [matches, setMatches] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [scanning, setScanning] = useState(false);

  const [filterType, setFilterType] = useState("all");
  const [filterSector, setFilterSector] = useState("all");
  const [filterBurden, setFilterBurden] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const fetchMatches = useCallback(async () => {
    if (!company) return;
    setLoading(true);

    // Fetch matches + detailed scores + gap tasks
    const { data } = await supabase
      .from("company_grant_matches")
      .select("*, grant_schemes(*)")
      .eq("company_id", company.id)
      .order("fit_score", { ascending: false });

    const matchIds = (data ?? []).map((m: any) => m.id);
    
    // Fetch v2 scores and gap tasks in parallel
    const [scoresRes, gapsRes] = await Promise.all([
      matchIds.length > 0
        ? supabase.from("company_grant_match_scores").select("*").in("match_id", matchIds)
        : Promise.resolve({ data: [] }),
      matchIds.length > 0
        ? supabase.from("grant_gap_tasks").select("*").in("match_id", matchIds).order("priority")
        : Promise.resolve({ data: [] }),
    ]);

    const scoresMap = new Map((scoresRes.data ?? []).map((s: any) => [s.match_id, s]));
    const gapsMap = new Map<string, any[]>();
    for (const g of (gapsRes.data ?? [])) {
      if (!gapsMap.has(g.match_id)) gapsMap.set(g.match_id, []);
      gapsMap.get(g.match_id)!.push(g);
    }

    const mapped = (data ?? []).map((m: any) => {
      const v2 = scoresMap.get(m.id);
      return {
        ...m,
        match_reasons: m.match_reasons || [],
        scoring_breakdown: m.scoring_breakdown || {},
        eligibility_gaps: m.eligibility_gaps || [],
        scheme: m.grant_schemes,
        v2_scores: v2 ? {
          eligibility_confidence: v2.eligibility_confidence,
          narrative_fit: v2.narrative_fit,
          sector_theme_fit: v2.sector_theme_fit,
          stage_ticket_fit: v2.stage_ticket_fit,
          doc_readiness: v2.doc_readiness,
          registration_readiness: v2.registration_readiness,
          impact_alignment: v2.impact_alignment,
          tech_innovation: v2.tech_innovation,
          venture_profile_completeness: v2.venture_profile_completeness,
          effort_vs_reward: v2.effort_vs_reward,
          deadline_urgency: v2.deadline_urgency,
          effort_score: v2.effort_score,
          reward_score: v2.reward_score,
          expected_value_score: v2.expected_value_score,
          match_confidence: v2.match_confidence,
          ai_why_matched: v2.ai_why_matched || [],
          ai_why_not_higher: v2.ai_why_not_higher || [],
          penalties: v2.penalties || [],
        } : null,
        gaps_structured: gapsMap.get(m.id) || [],
      };
    });
    setMatches(mapped);
    setLoading(false);
  }, [company]);

  useEffect(() => { fetchMatches(); }, [fetchMatches]);
  useRefetchOnFocus(fetchMatches);

  const runScan = async () => {
    if (!company) return;
    setScanning(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      const res = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/grant-match`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({ company_id: company.id }),
      });
      if (!res.ok) throw new Error("Matching failed");
      toast({ title: "Grant Radar v2 scan complete", description: "AI-powered matches updated" });
      await fetchMatches();
    } catch (err: any) {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    }
    setScanning(false);
  };

  const saveGrant = async (matchId: string) => {
    await supabase.from("company_grant_matches").update({ status: "saved", saved_at: new Date().toISOString() }).eq("id", matchId);
    toast({ title: "Grant saved" });
    fetchMatches();
  };

  const trackOutcome = async (schemeId: string, eventType: string) => {
    if (!company) return;
    await supabase.from("match_outcomes").insert({
      match_id: matches.find(m => m.grant_scheme_id === schemeId)?.id,
      company_id: company.id,
      scheme_id: schemeId,
      event_type: eventType,
    }).then(() => {});
  };

  const filtered = matches.filter(m => {
    if (!m.scheme) return false;
    if (filterType !== "all" && m.scheme.central_or_state !== filterType) return false;
    if (filterSector !== "all" && !m.scheme.sector_tags?.includes(filterSector)) return false;
    if (filterBurden !== "all") {
      const b = m.scheme.reporting_intensity_score;
      if (filterBurden === "low" && b > 2) return false;
      if (filterBurden === "medium" && (b < 3 || b > 3)) return false;
      if (filterBurden === "high" && b < 4) return false;
    }
    if (searchQuery && !m.scheme.name.toLowerCase().includes(searchQuery.toLowerCase()) && !m.scheme.issuer.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const allSectors = [...new Set(matches.flatMap(m => m.scheme?.sector_tags || []))].sort();
  const hasNarrativeScores = matches.some(m => m.v2_scores?.narrative_fit > 0);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Grant Radar"
        description="AI-powered grant matching engine — ranked by fit, explainability, and actionability"
        actions={
          <div className="flex items-center gap-2">
            {hasNarrativeScores && (
              <Badge variant="outline" className="text-[10px]">
                <Sparkles className="h-3 w-3 mr-1" /> AI Narrative Active
              </Badge>
            )}
            <Button onClick={runScan} disabled={scanning} size="sm">
              {scanning ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <RefreshCw className="h-4 w-4 mr-1.5" />}
              {scanning ? "Scanning…" : "Run AI Scan"}
            </Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2 mb-6">
        <Input placeholder="Search grants…" className="w-48" value={searchQuery} onChange={e => setSearchQuery(e.target.value)} />
        <Select value={filterType} onValueChange={setFilterType}>
          <SelectTrigger className="w-36"><Filter className="h-3.5 w-3.5 mr-1.5" /><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Types</SelectItem>
            <SelectItem value="central">Central</SelectItem>
            <SelectItem value="state">State</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterSector} onValueChange={setFilterSector}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Sector" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Sectors</SelectItem>
            {allSectors.map(s => <SelectItem key={s} value={s}>{s.replace(/_/g, " ")}</SelectItem>)}
          </SelectContent>
        </Select>
        <Select value={filterBurden} onValueChange={setFilterBurden}>
          <SelectTrigger className="w-40"><SelectValue placeholder="Reporting" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Any Reporting</SelectItem>
            <SelectItem value="low">Low Burden</SelectItem>
            <SelectItem value="medium">Medium</SelectItem>
            <SelectItem value="high">High Burden</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16"><Loader2 className="h-6 w-6 animate-spin text-muted-foreground" /></div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Radar}
          title="No grant matches yet"
          description="Run an AI scan to find government and CSR grants matched to your company profile."
          actionLabel="Run AI Grant Scan"
          onAction={runScan}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((m, idx) => (
            <GrantRadarCard
              key={m.id}
              match={m}
              rank={idx + 1}
              onSave={saveGrant}
              onTrackOutcome={trackOutcome}
            />
          ))}
        </div>
      )}
    </div>
  );
}
