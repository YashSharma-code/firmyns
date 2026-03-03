import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  IndianRupee, Clock, Star, Bookmark, CheckCircle2,
  ChevronRight, ChevronDown, Sparkles, Shield, FileText,
  Target, TrendingUp, Zap, AlertTriangle,
} from "lucide-react";

interface GrantMatch {
  id: string;
  grant_scheme_id: string;
  fit_score: number;
  match_reasons: string[];
  hard_filter_passed: boolean;
  scoring_breakdown: Record<string, number>;
  eligibility_gaps: any[];
  status: string;
  saved_at: string | null;
  scheme: any;
  v2_scores?: any;
  gaps_structured?: any[];
}

interface Props {
  match: GrantMatch;
  rank: number;
  onSave: (id: string) => void;
  onTrackOutcome: (schemeId: string, event: string) => void;
}

const fmt = (n: number) => {
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(1)}Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(1)}L`;
  return `₹${n.toLocaleString("en-IN")}`;
};

const fitColor = (score: number) => {
  if (score >= 70) return "text-[hsl(var(--success))] bg-[hsl(var(--success))]/10 border-[hsl(var(--success))]/20";
  if (score >= 40) return "text-[hsl(var(--warning))] bg-[hsl(var(--warning))]/10 border-[hsl(var(--warning))]/20";
  return "text-destructive bg-destructive/10 border-destructive/20";
};

const confidenceBadge = (c: string) => {
  if (c === "high") return { label: "High Confidence", variant: "default" as const };
  if (c === "medium") return { label: "Medium Confidence", variant: "secondary" as const };
  return { label: "Low Confidence", variant: "outline" as const };
};

const difficultyColor = (d: string) => {
  if (d === "easy") return "text-[hsl(var(--success))]";
  if (d === "hard") return "text-destructive";
  return "text-[hsl(var(--warning))]";
};

export default function GrantRadarCard({ match, rank, onSave, onTrackOutcome }: Props) {
  const navigate = useNavigate();
  const [whyOpen, setWhyOpen] = useState(false);
  const [actionOpen, setActionOpen] = useState(false);

  const m = match;
  const scores = m.v2_scores || m.scoring_breakdown || {};
  const gaps = m.gaps_structured || m.eligibility_gaps || [];
  const confidence = scores.match_confidence || "low";
  const cb = confidenceBadge(confidence);
  const totalScoreLift = gaps.reduce((a: number, g: any) => a + (g.score_lift || 0), 0);

  const scoreDimensions = [
    { label: "Eligibility", value: scores.eligibility_confidence || 0, max: 15, icon: Shield },
    { label: "Narrative Fit", value: scores.narrative_fit || 0, max: 20, icon: Sparkles },
    { label: "Sector/Theme", value: scores.sector_theme_fit || 0, max: 10, icon: Target },
    { label: "Stage/Ticket", value: scores.stage_ticket_fit || 0, max: 10, icon: TrendingUp },
    { label: "Documents", value: scores.doc_readiness || 0, max: 10, icon: FileText },
    { label: "Impact", value: scores.impact_alignment || 0, max: 10, icon: Star },
  ];

  // Deadline urgency
  let deadlineBadge = null;
  if (m.scheme?.deadline_type === "fixed" && m.scheme?.deadline_date) {
    const daysLeft = Math.ceil((new Date(m.scheme.deadline_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
    if (daysLeft > 0 && daysLeft <= 30) {
      deadlineBadge = <Badge variant="destructive" className="text-[10px]">{daysLeft}d left</Badge>;
    } else if (daysLeft > 0 && daysLeft <= 90) {
      deadlineBadge = <Badge variant="secondary" className="text-[10px]">{daysLeft}d left</Badge>;
    }
  }

  const effortLabel = (scores.effort_score || 0) <= 3 ? "Low effort" : (scores.effort_score || 0) <= 6 ? "Medium effort" : "High effort";
  const effortColor = (scores.effort_score || 0) <= 3 ? "text-[hsl(var(--success))]" : (scores.effort_score || 0) <= 6 ? "text-[hsl(var(--warning))]" : "text-destructive";

  return (
    <Card className="hover:shadow-md transition-shadow group">
      <CardContent className="p-4">
        {/* Main row */}
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-sm font-bold text-muted-foreground">
            {rank}
          </div>

          <div className={`flex-shrink-0 w-14 h-14 rounded-lg border flex flex-col items-center justify-center ${fitColor(m.fit_score)}`}>
            <span className="text-lg font-bold leading-none">{m.fit_score}</span>
            <span className="text-[10px] uppercase tracking-wide">fit</span>
          </div>

          <div className="flex-1 min-w-0 cursor-pointer" onClick={() => { onTrackOutcome(m.grant_scheme_id, "viewed"); navigate(`/reports/grants/${m.grant_scheme_id}`); }}>
            <div className="flex items-center gap-2 mb-1">
              <h3 className="font-semibold text-sm truncate text-foreground">{m.scheme?.name}</h3>
              {m.status === "saved" && <Bookmark className="h-3.5 w-3.5 text-primary fill-primary" />}
              <Badge variant={cb.variant} className="text-[10px]">{cb.label}</Badge>
            </div>
            <p className="text-xs text-muted-foreground truncate">{m.scheme?.issuer}</p>
            <div className="flex flex-wrap gap-1.5 mt-1.5">
              <Badge variant="outline" className="text-[10px] capitalize">{m.scheme?.central_or_state}</Badge>
              <Badge variant="outline" className="text-[10px]">
                <IndianRupee className="h-2.5 w-2.5 mr-0.5" />
                {m.scheme?.max_ticket_size > 0 ? fmt(m.scheme.max_ticket_size) : "Varies"}
              </Badge>
              <Badge variant="outline" className="text-[10px]">
                <Clock className="h-2.5 w-2.5 mr-0.5" />
                {m.scheme?.deadline_type === "rolling" ? "Rolling" : m.scheme?.deadline_date || "TBD"}
              </Badge>
              {deadlineBadge}
              <span className={`text-[10px] font-medium ${effortColor}`}>
                <Zap className="h-2.5 w-2.5 inline mr-0.5" />{effortLabel}
              </span>
              {(scores.narrative_fit || 0) >= 12 && (
                <Badge className="text-[10px] bg-primary/10 text-primary border-primary/20" variant="outline">
                  <Sparkles className="h-2.5 w-2.5 mr-0.5" />AI: {scores.narrative_fit}/20
                </Badge>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            {gaps.length > 0 && (
              <Badge variant="secondary" className="text-[10px]">
                {gaps.length} gap{gaps.length > 1 ? "s" : ""}
              </Badge>
            )}
            {m.hard_filter_passed && gaps.length === 0 && (
              <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
            )}
            {m.status !== "saved" && (
              <Button variant="ghost" size="sm" onClick={(e) => { e.stopPropagation(); onSave(m.id); }}>
                <Bookmark className="h-4 w-4" />
              </Button>
            )}
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
          </div>
        </div>

        {/* Expandable: Why Matched */}
        <Collapsible open={whyOpen} onOpenChange={setWhyOpen}>
          <CollapsibleTrigger asChild>
            <Button variant="ghost" size="sm" className="mt-2 text-xs text-muted-foreground w-full justify-start">
              <ChevronDown className={`h-3.5 w-3.5 mr-1.5 transition-transform ${whyOpen ? "rotate-180" : ""}`} />
              Why this matched
            </Button>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-2 space-y-3 pl-2 border-l-2 border-primary/20 ml-4">
            {/* Score breakdown bars */}
            <div className="space-y-1.5">
              {scoreDimensions.map(d => (
                <div key={d.label} className="flex items-center gap-2">
                  <d.icon className="h-3 w-3 text-muted-foreground shrink-0" />
                  <span className="text-[11px] text-muted-foreground w-24">{d.label}</span>
                  <Progress value={(d.value / d.max) * 100} className="h-1.5 flex-1" />
                  <span className="text-[11px] font-mono text-foreground w-10 text-right">{d.value}/{d.max}</span>
                </div>
              ))}
            </div>

            {/* Why Matched reasons */}
            {(scores.ai_why_matched || m.match_reasons || []).length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-foreground mb-1 flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-[hsl(var(--success))]" /> Why This Matched
                </p>
                <ul className="space-y-0.5">
                  {(scores.ai_why_matched || m.match_reasons || []).slice(0, 3).map((r: string, i: number) => (
                    <li key={i} className="text-[11px] text-muted-foreground pl-4">• {r}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Why not higher */}
            {(scores.ai_why_not_higher || []).length > 0 && (
              <div>
                <p className="text-[11px] font-medium text-foreground mb-1 flex items-center gap-1">
                  <AlertTriangle className="h-3 w-3 text-[hsl(var(--warning))]" /> Why Score Is Not Higher
                </p>
                <ul className="space-y-0.5">
                  {(scores.ai_why_not_higher || []).slice(0, 3).map((r: string, i: number) => (
                    <li key={i} className="text-[11px] text-muted-foreground pl-4">• {r}</li>
                  ))}
                </ul>
              </div>
            )}
          </CollapsibleContent>
        </Collapsible>

        {/* Expandable: Action Plan */}
        {gaps.length > 0 && (
          <Collapsible open={actionOpen} onOpenChange={setActionOpen}>
            <CollapsibleTrigger asChild>
              <Button variant="ghost" size="sm" className="text-xs text-muted-foreground w-full justify-start">
                <ChevronDown className={`h-3.5 w-3.5 mr-1.5 transition-transform ${actionOpen ? "rotate-180" : ""}`} />
                Action Plan — {totalScoreLift > 0 ? `+${totalScoreLift} pts possible` : `${gaps.length} items`}
              </Button>
            </CollapsibleTrigger>
            <CollapsibleContent className="mt-2 pl-2 border-l-2 border-[hsl(var(--warning))]/30 ml-4">
              {totalScoreLift > 0 && (
                <p className="text-[11px] text-muted-foreground mb-2">
                  Complete these actions to increase from <strong>{m.fit_score}</strong> → <strong>{Math.min(100, m.fit_score + totalScoreLift)}</strong>
                </p>
              )}
              <div className="space-y-2">
                {gaps.map((g: any, i: number) => (
                  <div key={i} className="flex items-start gap-2 text-[11px]">
                    <div className={`mt-0.5 shrink-0 ${difficultyColor(g.difficulty || "medium")}`}>
                      {g.difficulty === "easy" ? "●" : g.difficulty === "hard" ? "▲" : "◆"}
                    </div>
                    <div className="flex-1">
                      <p className="font-medium text-foreground">{g.title}</p>
                      <p className="text-muted-foreground">{g.description}</p>
                      <div className="flex gap-2 mt-0.5">
                        {g.score_lift > 0 && <span className="text-[hsl(var(--success))] font-medium">+{g.score_lift} pts</span>}
                        <span className={difficultyColor(g.difficulty || "medium")}>{g.difficulty || "medium"}</span>
                        {g.time_estimate && <span className="text-muted-foreground">{g.time_estimate}</span>}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CollapsibleContent>
          </Collapsible>
        )}
      </CardContent>
    </Card>
  );
}
