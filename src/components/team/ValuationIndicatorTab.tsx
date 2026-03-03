import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { TrendingUp, Calculator, AlertTriangle, IndianRupee, Info } from "lucide-react";

interface BerkusFactors {
  team: number;        // 0-5: Quality of management team
  idea: number;        // 0-5: Sound idea / business model
  prototype: number;   // 0-5: Working prototype / product
  relationships: number; // 0-5: Strategic relationships / board
  rollout: number;     // 0-5: Product rollout / sales traction
}

const BERKUS_LABELS: Record<keyof BerkusFactors, { label: string; description: string }> = {
  team: { label: "Quality of Management Team", description: "Experience, complementary skills, prior exits, domain expertise" },
  idea: { label: "Sound Business Idea", description: "Market size, differentiation, problem-solution fit" },
  prototype: { label: "Working Prototype / Product", description: "MVP readiness, technical feasibility, product maturity" },
  relationships: { label: "Strategic Relationships", description: "Advisors, board, partnerships, industry connections" },
  rollout: { label: "Product Rollout / Sales Traction", description: "Revenue, customers, growth rate, market adoption" },
};

const SCORE_LABELS = ["Not Started", "Early Stage", "Developing", "Good", "Strong", "Exceptional"];
const BERKUS_MAX_PER_FACTOR = 5_00_000; // ₹5L per factor at early stage, scale by stage

interface RevenueMultipleInputs {
  annual_revenue: string;
  growth_rate: string;
  industry: string;
}

const INDUSTRY_MULTIPLES: Record<string, { low: number; mid: number; high: number; label: string }> = {
  saas: { low: 6, mid: 10, high: 15, label: "SaaS / Software" },
  fintech: { low: 5, mid: 8, high: 12, label: "Fintech" },
  ecommerce: { low: 1.5, mid: 3, high: 5, label: "E-Commerce / D2C" },
  healthtech: { low: 4, mid: 7, high: 12, label: "HealthTech" },
  edtech: { low: 3, mid: 6, high: 10, label: "EdTech" },
  deeptech: { low: 8, mid: 15, high: 25, label: "DeepTech / AI" },
  cleantech: { low: 4, mid: 8, high: 14, label: "CleanTech / Climate" },
  marketplace: { low: 2, mid: 4, high: 8, label: "Marketplace" },
  agritech: { low: 2, mid: 5, high: 8, label: "AgriTech" },
  other: { low: 2, mid: 5, high: 8, label: "Other" },
};

function formatINR(value: number): string {
  if (value >= 1_00_00_000) return `₹${(value / 1_00_00_000).toFixed(1)} Cr`;
  if (value >= 1_00_000) return `₹${(value / 1_00_000).toFixed(1)} L`;
  return `₹${value.toLocaleString("en-IN")}`;
}

export default function ValuationIndicatorTab() {
  const { company } = useCompany();

  // Berkus
  const [berkus, setBerkus] = useState<BerkusFactors>({ team: 2, idea: 2, prototype: 2, relationships: 1, rollout: 1 });
  const [stage, setStage] = useState("seed"); // seed, pre_series_a, series_a

  // Revenue Multiple
  const [revenue, setRevenue] = useState<RevenueMultipleInputs>({ annual_revenue: "", growth_rate: "", industry: "saas" });

  const stageMultiplier = stage === "seed" ? 1 : stage === "pre_series_a" ? 3 : 6;
  const berkusTotal = Object.values(berkus).reduce((s, v) => s + v, 0);
  const berkusMax = 25;
  const berkusValuation = berkusTotal * BERKUS_MAX_PER_FACTOR * stageMultiplier;
  const berkusPercent = Math.round((berkusTotal / berkusMax) * 100);

  const annualRev = Number(revenue.annual_revenue) || 0;
  const growthRate = Number(revenue.growth_rate) || 0;
  const industryData = INDUSTRY_MULTIPLES[revenue.industry] || INDUSTRY_MULTIPLES.other;

  // Adjust multiple by growth rate
  const growthBonus = growthRate > 100 ? 1.5 : growthRate > 50 ? 1.2 : growthRate > 20 ? 1 : 0.8;
  const revLow = annualRev * industryData.low * growthBonus;
  const revMid = annualRev * industryData.mid * growthBonus;
  const revHigh = annualRev * industryData.high * growthBonus;

  const hasInsufficientData = berkusTotal === 0 && annualRev === 0;

  return (
    <div className="space-y-6">
      {/* Disclaimer */}
      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/20 dark:border-amber-800 p-4">
        <div className="flex gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-medium text-amber-800 dark:text-amber-200">Indicative Valuation Only</p>
            <p className="text-xs text-amber-700 dark:text-amber-300 mt-1">
              These calculations provide an indicative range for internal planning only. They are NOT a certified valuation, 
              fair market value assessment, or investment recommendation. Actual valuations depend on market conditions, 
              negotiation, and professional assessment.
            </p>
          </div>
        </div>
      </div>

      {hasInsufficientData && (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <AlertTriangle className="h-8 w-8 mx-auto text-muted-foreground opacity-40" />
            <p className="text-sm font-medium text-muted-foreground">Insufficient Data</p>
            <p className="text-xs text-muted-foreground max-w-md mx-auto">
              Please rate at least one Berkus factor or enter your annual revenue below to generate a valuation estimate. Without inputs, no valuation can be calculated.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* BERKUS METHOD */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Calculator className="h-5 w-5 text-primary" />
              Berkus Method
              <Badge variant="outline" className="text-xs ml-auto">Pre-Revenue Friendly</Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground">Rate your startup across 5 qualitative factors. Best for pre-revenue or early-revenue startups.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-sm">Stage</Label>
              <Select value={stage} onValueChange={setStage}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="seed">Seed / Pre-Seed</SelectItem>
                  <SelectItem value="pre_series_a">Pre-Series A</SelectItem>
                  <SelectItem value="series_a">Series A</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {(Object.keys(berkus) as Array<keyof BerkusFactors>).map(key => (
              <div key={key} className="space-y-2">
                <div className="flex justify-between items-start">
                  <div>
                    <Label className="text-sm">{BERKUS_LABELS[key].label}</Label>
                    <p className="text-xs text-muted-foreground">{BERKUS_LABELS[key].description}</p>
                  </div>
                  <Badge variant="secondary" className="text-xs shrink-0 ml-2">
                    {berkus[key]}/5 — {SCORE_LABELS[berkus[key]]}
                  </Badge>
                </div>
                <Slider
                  value={[berkus[key]]}
                  onValueChange={([v]) => setBerkus(prev => ({ ...prev, [key]: v }))}
                  min={0}
                  max={5}
                  step={1}
                  className="py-1"
                />
              </div>
            ))}

            <Separator />

            {berkusTotal > 0 ? (
              <div className="text-center space-y-2">
                <p className="text-sm text-muted-foreground">Berkus Indicative Valuation</p>
                <p className="text-3xl font-bold text-primary">{formatINR(berkusValuation)}</p>
                <Progress value={berkusPercent} className="h-2" />
                <p className="text-xs text-muted-foreground">Score: {berkusTotal}/{berkusMax} ({berkusPercent}%)</p>
              </div>
            ) : (
              <p className="text-sm text-center text-muted-foreground py-4">Rate at least one factor to see valuation</p>
            )}
          </CardContent>
        </Card>

        {/* REVENUE MULTIPLE */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              Revenue Multiple Method
              <Badge variant="outline" className="text-xs ml-auto">Revenue Required</Badge>
            </CardTitle>
            <p className="text-xs text-muted-foreground">Based on industry-standard revenue multiples adjusted for growth rate.</p>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label className="text-sm">Industry Sector</Label>
              <Select value={revenue.industry} onValueChange={v => setRevenue(r => ({ ...r, industry: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(INDUSTRY_MULTIPLES).map(([k, v]) => (
                    <SelectItem key={k} value={k}>{v.label} ({v.low}x–{v.high}x)</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Annual Revenue / ARR (₹)</Label>
              <Input
                type="number"
                value={revenue.annual_revenue}
                onChange={e => setRevenue(r => ({ ...r, annual_revenue: e.target.value }))}
                placeholder="e.g. 5000000"
              />
              {annualRev > 0 && <p className="text-xs text-muted-foreground">{formatINR(annualRev)}</p>}
            </div>

            <div className="space-y-2">
              <Label className="text-sm">YoY Growth Rate (%)</Label>
              <Input
                type="number"
                value={revenue.growth_rate}
                onChange={e => setRevenue(r => ({ ...r, growth_rate: e.target.value }))}
                placeholder="e.g. 80"
              />
              {growthRate > 0 && (
                <p className="text-xs text-muted-foreground">
                  Growth bonus: {growthBonus}x multiplier applied
                </p>
              )}
            </div>

            <Separator />

            {annualRev > 0 ? (
              <div className="space-y-4">
                <p className="text-sm text-muted-foreground text-center">Revenue Multiple Valuation Range</p>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <p className="text-xs text-muted-foreground">Conservative</p>
                    <p className="text-lg font-semibold">{formatINR(revLow)}</p>
                    <p className="text-xs text-muted-foreground">{industryData.low}x</p>
                  </div>
                  <div className="border-x">
                    <p className="text-xs text-muted-foreground">Mid</p>
                    <p className="text-2xl font-bold text-primary">{formatINR(revMid)}</p>
                    <p className="text-xs text-muted-foreground">{industryData.mid}x</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Optimistic</p>
                    <p className="text-lg font-semibold">{formatINR(revHigh)}</p>
                    <p className="text-xs text-muted-foreground">{industryData.high}x</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center py-6 text-muted-foreground">
                <IndianRupee className="h-8 w-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">Enter your annual revenue to see valuation range</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Methodology Note */}
      <Card className="bg-muted/30">
        <CardContent className="pt-4">
          <div className="flex gap-2">
            <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
            <div className="text-xs text-muted-foreground space-y-1">
              <p><strong>Berkus Method:</strong> Developed by Dave Berkus, this assigns a monetary value (scaled by stage) to each of 5 risk-reducing milestones. It's widely used for pre-revenue startups.</p>
              <p><strong>Revenue Multiple:</strong> Applies industry-standard multiples to annual revenue, adjusted for growth. Multiples are based on 2024 Indian startup market data and may vary by deal context.</p>
              <p><strong>Neither method accounts for:</strong> Competitive dynamics, market timing, team reputation in investor circles, or proprietary technology moats. For certified valuations, consult a registered valuer under the Companies Act, 2013.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
