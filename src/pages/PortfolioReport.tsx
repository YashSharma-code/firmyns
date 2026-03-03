import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { fetchPortfolioReportData, type PortfolioReportData } from "@/lib/portfolio-report-data";
import { generatePortfolioReportPDF } from "@/lib/pdf-generator-portfolio";
import PageHeader from "@/components/shared/PageHeader";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Building2, FileText, Download, AlertTriangle, CheckCircle,
  TrendingUp, Users, Loader2, BarChart3, Shield,
} from "lucide-react";
import { toast } from "sonner";

const PERIOD_OPTIONS = [
  { value: "monthly", label: "Monthly Report" },
  { value: "quarterly", label: "Quarterly Report" },
];

function getDefaultPeriodLabel(type: string): string {
  const now = new Date();
  const month = now.toLocaleString("en-IN", { month: "long", year: "numeric" });
  if (type === "monthly") return month;
  const q = Math.ceil((now.getMonth() + 1) / 3);
  return `Q${q} ${now.getFullYear()}`;
}

export default function PortfolioReport() {
  const { company } = useCompany();
  const [companies, setCompanies] = useState<{ id: string; name: string }[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [periodType, setPeriodType] = useState("monthly");
  const [reportData, setReportData] = useState<PortfolioReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingCompanies, setLoadingCompanies] = useState(true);

  // Load companies accessible to this user
  const loadCompanies = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data } = await supabase
      .from("company_users")
      .select("company_id, companies(id, name)")
      .eq("user_id", user.id)
      .eq("is_active", true);
    const list = (data ?? [])
      .map((cu: any) => cu.companies)
      .filter(Boolean)
      .sort((a: any, b: any) => a.name.localeCompare(b.name));
    setCompanies(list);
    // Pre-select all
    setSelectedIds(list.map((c: any) => c.id));
    setLoadingCompanies(false);
  }, []);

  useEffect(() => { loadCompanies(); }, [loadCompanies]);

  const toggleCompany = (id: string) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const selectAll = () => setSelectedIds(companies.map(c => c.id));
  const deselectAll = () => setSelectedIds([]);

  const generateReport = async () => {
    if (selectedIds.length === 0) {
      toast.error("Select at least one startup");
      return;
    }
    setLoading(true);
    try {
      const label = getDefaultPeriodLabel(periodType);
      const data = await fetchPortfolioReportData(selectedIds, label);
      setReportData(data);
      toast.success(`Report generated for ${data.startups.length} startup(s)`);
    } catch (err) {
      toast.error("Failed to generate report");
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const downloadPDF = () => {
    if (!reportData) return;
    generatePortfolioReportPDF(reportData);
  };

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Portfolio Auto-Report"
        description="Generate comprehensive incubator portfolio reports from existing platform data"
      />

      {/* Configuration */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Startup Selection */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-4 w-4 text-primary" />
              Select Startups
            </CardTitle>
            <CardDescription>Choose which startups to include in the portfolio report</CardDescription>
          </CardHeader>
          <CardContent>
            {loadingCompanies ? (
              <div className="flex items-center justify-center py-8 text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" />Loading...
              </div>
            ) : companies.length === 0 ? (
              <EmptyState icon={Building2} title="No startups found" description="No companies are associated with your account." />
            ) : (
              <>
                <div className="flex gap-2 mb-3">
                  <Button variant="outline" size="sm" onClick={selectAll}>Select All</Button>
                  <Button variant="outline" size="sm" onClick={deselectAll}>Deselect All</Button>
                  <Badge variant="secondary" className="ml-auto">{selectedIds.length} of {companies.length} selected</Badge>
                </div>
                <ScrollArea className="h-48 border rounded-md p-3">
                  <div className="space-y-2">
                    {companies.map(c => (
                      <label key={c.id} className="flex items-center gap-3 py-1.5 px-2 rounded-md hover:bg-accent cursor-pointer">
                        <Checkbox
                          checked={selectedIds.includes(c.id)}
                          onCheckedChange={() => toggleCompany(c.id)}
                        />
                        <span className="text-sm font-medium">{c.name}</span>
                      </label>
                    ))}
                  </div>
                </ScrollArea>
              </>
            )}
          </CardContent>
        </Card>

        {/* Report Config */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <FileText className="h-4 w-4 text-primary" />
              Report Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Report Period</label>
              <Select value={periodType} onValueChange={setPeriodType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {PERIOD_OPTIONS.map(o => (
                    <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground mt-1">{getDefaultPeriodLabel(periodType)}</p>
            </div>

            <Alert>
              <AlertDescription className="text-xs">
                All data is pulled automatically from existing startup records. No manual entry required.
              </AlertDescription>
            </Alert>

            <Button onClick={generateReport} disabled={loading || selectedIds.length === 0} className="w-full">
              {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Generating...</> : <><BarChart3 className="h-4 w-4 mr-2" />Generate Report</>}
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Report Preview */}
      {reportData && (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <StatCard title="Total Startups" value={String(reportData.summary.totalStartups)} subtitle={`${reportData.summary.activeStartups} active`} icon={Building2} />
            <StatCard title="Funds Utilized" value={new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact" }).format(reportData.summary.totalFundsUtilized)} subtitle={`of ${new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact" }).format(reportData.summary.totalFundsReceived)}`} icon={TrendingUp} />
            <StatCard title="Milestone Completion" value={`${reportData.summary.overallMilestoneCompletion}%`} icon={CheckCircle} />
            <StatCard title="Compliance Rate" value={`${reportData.summary.overallComplianceRate}%`} icon={Shield} />
          </div>

          {/* Risk Alerts */}
          {reportData.summary.upcomingRisks.length > 0 && (
            <Card className="border-destructive/30">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2 text-destructive">
                  <AlertTriangle className="h-4 w-4" />
                  Portfolio Risk Flags ({reportData.summary.upcomingRisks.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-1">
                  {reportData.summary.upcomingRisks.map((r, i) => (
                    <p key={i} className="text-xs text-destructive">• {r}</p>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* Per-Startup Cards */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-foreground">Startup Details</h2>
              <Button onClick={downloadPDF} variant="outline">
                <Download className="h-4 w-4 mr-2" />Download PDF Report
              </Button>
            </div>

            {reportData.startups.map((s, idx) => (
              <Card key={s.company.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm">{idx + 1}. {s.company.name}</CardTitle>
                    <div className="flex gap-2">
                      {s.riskFlags.length > 0 ? (
                        <Badge variant="destructive">{s.riskFlags.length} Risk(s)</Badge>
                      ) : (
                        <Badge className="bg-success text-success-foreground">Healthy</Badge>
                      )}
                    </div>
                  </div>
                  <CardDescription>
                    {s.founders.length > 0 && <span>Founders: {s.founders.map(f => `${f.name}${f.designation ? ` (${f.designation})` : ""}`).join(", ")}</span>}
                    {s.profile?.stage && <span className="ml-2">· {s.profile.stage}</span>}
                    {s.profile?.sector && <span className="ml-2">· {s.profile.sector}</span>}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                    <div>
                      <p className="text-muted-foreground">Funding</p>
                      <p className="font-semibold font-mono">{new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", notation: "compact" }).format(s.funding.totalReceived)}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Milestones</p>
                      <p className="font-semibold">{s.milestones.completed}/{s.milestones.total}</p>
                      <Progress value={s.milestones.total > 0 ? (s.milestones.completed / s.milestones.total) * 100 : 0} className="h-1.5 mt-1" />
                    </div>
                    <div>
                      <p className="text-muted-foreground">Compliance</p>
                      <p className="font-semibold">{s.compliance.completed}/{s.compliance.total}</p>
                      <Progress value={s.compliance.total > 0 ? (s.compliance.completed / s.compliance.total) * 100 : 0} className="h-1.5 mt-1" />
                    </div>
                    <div>
                      <p className="text-muted-foreground">Team</p>
                      <p className="font-semibold flex items-center gap-1"><Users className="h-3 w-3" />{s.team.activeEmployees} active</p>
                    </div>
                  </div>
                  {s.riskFlags.length > 0 && (
                    <div className="mt-3 p-2 rounded bg-destructive/5 border border-destructive/20">
                      {s.riskFlags.map((r, i) => (
                        <p key={i} className="text-xs text-destructive">⚠ {r}</p>
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
