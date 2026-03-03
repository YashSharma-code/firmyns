import { useEffect, useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  AlertTriangle, CheckCircle2, Clock, Upload, ChevronDown,
  Sparkles, Loader2, FileText, Receipt, CalendarDays, Link2,
  HelpCircle, Zap, Shield, Download,
} from "lucide-react";
import EmptyState from "@/components/shared/EmptyState";

// ─── Types ────────────────────────────────────────────────

interface FilingObligation {
  return_type: string;
  description: string;
  frequency: string;
  due_rule: string;
  applicable: boolean;
  reason?: string;
}

interface ComplianceItem {
  id: string;
  name: string;
  category: string;
  due_date: string;
  status: string;
  frequency: string | null;
  gstin: string | null;
  location_name: string | null;
  notes: string | null;
}

// ─── GST Filing Determination Logic ──────────────────────

function determineGSTObligations(company: any, profile: any, locations: any[]): FilingObligation[] {
  const entityType = company?.entity_type || "";
  const isComposition = profile?.gstin_status === "composition";
  const hasGST = company?.gstin || company?.gst_registered || profile?.gstin_status === "registered" || isComposition;
  const turnover = profile?.revenue_band || "pre_revenue";
  const multiState = locations.length > 1;

  if (!hasGST) return [];

  const obligations: FilingObligation[] = [];

  if (isComposition) {
    // Composition scheme
    obligations.push({
      return_type: "CMP-08",
      description: "Quarterly statement-cum-challan for composition dealers",
      frequency: "quarterly",
      due_rule: "18th of month following quarter",
      applicable: true,
      reason: "Composition scheme registered",
    });
    obligations.push({
      return_type: "GSTR-4",
      description: "Annual return for composition taxpayers",
      frequency: "annual",
      due_rule: "30th April of following FY",
      applicable: true,
      reason: "Composition scheme annual filing",
    });
  } else {
    // Regular scheme
    const isQuarterlyEligible = ["pre_revenue", "0_10L", "10L_50L", "50L_1Cr", "1Cr_5Cr"].includes(turnover);
    const filingFrequency = isQuarterlyEligible ? "quarterly (QRMP)" : "monthly";

    obligations.push({
      return_type: "GSTR-1",
      description: `Outward supplies return — ${filingFrequency}`,
      frequency: isQuarterlyEligible ? "quarterly" : "monthly",
      due_rule: isQuarterlyEligible ? "13th of month following quarter" : "11th of following month",
      applicable: true,
      reason: isQuarterlyEligible ? "Turnover below ₹5Cr — eligible for QRMP" : "Turnover above ₹5Cr — monthly filing required",
    });

    if (isQuarterlyEligible) {
      obligations.push({
        return_type: "IFF",
        description: "Invoice Furnishing Facility (optional, first 2 months of quarter)",
        frequency: "monthly (optional)",
        due_rule: "13th of following month",
        applicable: true,
        reason: "Optional facility under QRMP for B2B invoices",
      });
    }

    obligations.push({
      return_type: "GSTR-3B",
      description: `Summary return with tax payment — ${filingFrequency}`,
      frequency: isQuarterlyEligible ? "quarterly" : "monthly",
      due_rule: isQuarterlyEligible ? "22nd/24th of month following quarter" : "20th of following month",
      applicable: true,
      reason: isQuarterlyEligible ? "QRMP quarterly filing" : "Regular monthly filing",
    });

    obligations.push({
      return_type: "GSTR-9",
      description: "Annual return summarizing all monthly/quarterly filings",
      frequency: "annual",
      due_rule: "31st December of following FY",
      applicable: true,
      reason: "Mandatory for all regular taxpayers",
    });

    // GSTR-9C for turnover > 5Cr
    const needsAudit = ["5Cr_10Cr", "10Cr_50Cr", "50Cr_plus"].includes(turnover);
    if (needsAudit) {
      obligations.push({
        return_type: "GSTR-9C",
        description: "Reconciliation statement (self-certified)",
        frequency: "annual",
        due_rule: "31st December of following FY",
        applicable: true,
        reason: "Turnover exceeds ₹5Cr — reconciliation required",
      });
    }
  }

  // TCS/TDS specific
  if (entityType.includes("E-commerce")) {
    obligations.push({
      return_type: "GSTR-8",
      description: "TCS return for e-commerce operators",
      frequency: "monthly",
      due_rule: "10th of following month",
      applicable: true,
      reason: "E-commerce operator TCS obligation",
    });
  }

  return obligations;
}

function estimateLateFee(returnType: string, daysOverdue: number): string {
  if (daysOverdue <= 0) return "—";
  if (returnType === "GSTR-3B" || returnType === "GSTR-1") {
    // ₹50/day (₹25 CGST + ₹25 SGST), nil return ₹20/day
    const fee = Math.min(daysOverdue * 50, 10000);
    return `₹${fee.toLocaleString("en-IN")} (max ₹10,000)`;
  }
  if (returnType === "GSTR-9") {
    const fee = Math.min(daysOverdue * 200, 500000);
    return `₹${fee.toLocaleString("en-IN")} (max ₹0.5L)`;
  }
  return `~₹${(daysOverdue * 50).toLocaleString("en-IN")}`;
}

// ─── Main Component ──────────────────────────────────────

export default function GSTComplianceEngine() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [items, setItems] = useState<ComplianceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [obligations, setObligations] = useState<FilingObligation[]>([]);
  const [aiExplainOpen, setAiExplainOpen] = useState(false);
  const [aiExplainTarget, setAiExplainTarget] = useState("");
  const [aiExplaining, setAiExplaining] = useState(false);
  const [aiExplanation, setAiExplanation] = useState("");
  const [connectDialogOpen, setConnectDialogOpen] = useState(false);
  const [gstinInput, setGstinInput] = useState("");
  const [uploadingAck, setUploadingAck] = useState(false);
  const [subTab, setSubTab] = useState("overview");

  const fetchData = useCallback(async () => {
    if (!company) return;
    setLoading(true);

    const [itemsRes, profileRes, locRes] = await Promise.all([
      supabase.from("compliance_items").select("*").eq("company_id", company.id).eq("category", "GST").order("due_date"),
      supabase.from("company_profiles").select("*").eq("company_id", company.id).maybeSingle(),
      supabase.from("business_locations").select("*").eq("company_id", company.id).eq("is_active", true),
    ]);

    setItems(itemsRes.data ?? []);
    setProfile(profileRes.data);
    setLocations(locRes.data ?? []);

    const obs = determineGSTObligations(company, profileRes.data, locRes.data ?? []);
    setObligations(obs);

    setLoading(false);
  }, [company]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const markFiled = async (id: string) => {
    await supabase.from("compliance_items").update({ status: "completed" }).eq("id", id);
    await supabase.from("compliance_completions").insert({ company_id: company!.id, compliance_item_id: id });
    toast({ title: "Marked as filed" });
    fetchData();
  };

  const explainFiling = async (returnType: string) => {
    setAiExplainTarget(returnType);
    setAiExplainOpen(true);
    setAiExplaining(true);
    setAiExplanation("");

    try {
      const res = await supabase.functions.invoke("ai-insights", {
        body: {
          mode: "gst_explain",
          company_id: company?.id,
          context: { return_type: returnType },
        },
      });

      if (res.error) throw new Error(res.error.message);
      setAiExplanation(res.data?.explanation || res.data?.insights?.[0]?.insight || "Unable to generate explanation. Please try again.");
    } catch (e: any) {
      setAiExplanation("Failed to generate explanation. Please try again later.");
      console.error(e);
    }
    setAiExplaining(false);
  };

  const handleGSTINConnect = async () => {
    if (!gstinInput || gstinInput.length !== 15) {
      toast({ title: "Invalid GSTIN", description: "Please enter a valid 15-character GSTIN", variant: "destructive" });
      return;
    }
    // Save GSTIN to company
    await supabase.from("companies").update({ gstin: gstinInput }).eq("id", company!.id);
    toast({ title: "GSTIN saved", description: "Filing obligations have been updated." });
    setConnectDialogOpen(false);
    fetchData();
  };

  const handleAckUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAck(true);

    try {
      // Upload to compliance-filings bucket
      const path = `${company!.id}/gst/${Date.now()}_${file.name}`;
      const { error: uploadError } = await supabase.storage.from("compliance-filings").upload(path, file);
      if (uploadError) throw uploadError;

      toast({ title: "Acknowledgement uploaded", description: "File saved to compliance records." });
    } catch (e: any) {
      toast({ title: "Upload failed", description: e.message, variant: "destructive" });
    }
    setUploadingAck(false);
  };

  const today = new Date().toISOString().split("T")[0];
  const overdue = items.filter(i => i.due_date < today && i.status !== "completed");
  const dueSoon = items.filter(i => {
    const diff = Math.ceil((new Date(i.due_date).getTime() - Date.now()) / 86400000);
    return diff >= 0 && diff <= 7 && i.status !== "completed";
  });
  const upcoming = items.filter(i => {
    const diff = Math.ceil((new Date(i.due_date).getTime() - Date.now()) / 86400000);
    return diff > 7 && i.status !== "completed";
  });
  const completed = items.filter(i => i.status === "completed");

  const hasGST = company?.gstin || company?.gst_registered || profile?.gstin_status === "registered";

  if (loading) return <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>;

  if (!hasGST && obligations.length === 0) {
    return (
      <div className="space-y-4">
        <EmptyState
          icon={Receipt}
          title="GST not configured"
          description="Add your GSTIN to auto-generate filing obligations and compliance calendar."
          actionLabel="Connect GSTIN"
          onAction={() => setConnectDialogOpen(true)}
        />
        <GSTINConnectDialog open={connectDialogOpen} onOpenChange={setConnectDialogOpen} gstin={gstinInput} onGSTINChange={setGstinInput} onConnect={handleGSTINConnect} />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Status Dashboard Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatusCard count={overdue.length} label="Overdue" color="destructive" icon={AlertTriangle} />
        <StatusCard count={dueSoon.length} label="Due in 7 days" color="warning" icon={Clock} />
        <StatusCard count={upcoming.length} label="Upcoming" color="muted-foreground" icon={CalendarDays} />
        <StatusCard count={completed.length} label="Completed" color="success" icon={CheckCircle2} />
      </div>

      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList className="h-auto gap-1">
          <TabsTrigger value="overview" className="gap-1.5 text-xs"><Zap className="h-3 w-3" /> Obligations</TabsTrigger>
          <TabsTrigger value="timeline" className="gap-1.5 text-xs"><CalendarDays className="h-3 w-3" /> Timeline</TabsTrigger>
          <TabsTrigger value="connect" className="gap-1.5 text-xs"><Link2 className="h-3 w-3" /> Portal</TabsTrigger>
        </TabsList>

        {/* ─── Obligations Tab ─────────────────────── */}
        <TabsContent value="overview" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Shield className="h-4 w-4 text-primary" />
                Your GST Filing Obligations
              </CardTitle>
              <p className="text-xs text-muted-foreground">Auto-determined based on your company profile</p>
            </CardHeader>
            <CardContent>
              {obligations.length === 0 ? (
                <p className="text-sm text-muted-foreground">No GST obligations detected. Connect your GSTIN to get started.</p>
              ) : (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3 p-2 rounded bg-muted">
                    Based on your profile, you must file:
                  </p>
                  {obligations.filter(o => o.applicable).map((o, i) => (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="font-mono text-xs">{o.return_type}</Badge>
                          <span className="text-sm font-medium text-foreground">{o.description}</span>
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-muted-foreground capitalize">{o.frequency}</span>
                          <span className="text-xs text-muted-foreground">Due: {o.due_rule}</span>
                        </div>
                        {o.reason && <p className="text-[11px] text-primary/70 mt-0.5">{o.reason}</p>}
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs gap-1"
                        onClick={() => explainFiling(o.return_type)}
                      >
                        <HelpCircle className="h-3.5 w-3.5" /> Explain
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Timeline Tab ─────────────────────────── */}
        <TabsContent value="timeline" className="space-y-4 mt-4">
          {/* Overdue section */}
          {overdue.length > 0 && (
            <FilingSection
              title="Overdue"
              items={overdue}
              variant="destructive"
              onMark={markFiled}
              onExplain={explainFiling}
              onUploadAck={handleAckUpload}
              uploadingAck={uploadingAck}
              today={today}
            />
          )}

          {/* Due Soon */}
          {dueSoon.length > 0 && (
            <FilingSection
              title="Due in 7 Days"
              items={dueSoon}
              variant="warning"
              onMark={markFiled}
              onExplain={explainFiling}
              onUploadAck={handleAckUpload}
              uploadingAck={uploadingAck}
              today={today}
            />
          )}

          {/* Upcoming */}
          {upcoming.length > 0 && (
            <FilingSection
              title="Upcoming"
              items={upcoming}
              variant="default"
              onMark={markFiled}
              onExplain={explainFiling}
              onUploadAck={handleAckUpload}
              uploadingAck={uploadingAck}
              today={today}
            />
          )}

          {/* Completed */}
          {completed.length > 0 && (
            <Collapsible>
              <CollapsibleTrigger asChild>
                <Button variant="ghost" className="w-full justify-start text-xs text-muted-foreground">
                  <ChevronDown className="h-3.5 w-3.5 mr-1.5" />
                  Completed ({completed.length})
                </Button>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <Table>
                  <TableBody>
                    {completed.map(item => (
                      <TableRow key={item.id} className="opacity-60">
                        <TableCell className="text-sm">{item.name}</TableCell>
                        <TableCell><Badge variant="outline" className="text-[10px]">{item.frequency || "—"}</Badge></TableCell>
                        <TableCell className="text-sm">{item.due_date}</TableCell>
                        <TableCell><Badge variant="default" className="text-[10px]">✓ Filed</Badge></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CollapsibleContent>
            </Collapsible>
          )}

          {items.length === 0 && (
            <EmptyState
              icon={CalendarDays}
              title="No GST filings yet"
              description="Filing calendar will populate once your compliance profile is set up."
            />
          )}
        </TabsContent>

        {/* ─── Portal Connection Tab ───────────────── */}
        <TabsContent value="connect" className="space-y-4 mt-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Link2 className="h-4 w-4 text-primary" /> GST Portal Connection
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="p-3 rounded-lg bg-muted/50 border text-xs text-muted-foreground space-y-2">
                <p className="font-medium text-foreground text-sm">Current Status</p>
                {company?.gstin ? (
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-[hsl(var(--success))]" />
                    <span className="font-mono">{company.gstin}</span>
                    <Badge variant="default" className="text-[10px]">Connected</Badge>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-[hsl(var(--warning))]" />
                    <span>GSTIN not configured</span>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <Label className="text-xs font-medium">Enter GSTIN</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="22AAAAA0000A1Z5"
                    value={gstinInput}
                    onChange={e => setGstinInput(e.target.value.toUpperCase())}
                    maxLength={15}
                    className="font-mono"
                  />
                  <Button size="sm" onClick={handleGSTINConnect}>Save</Button>
                </div>
              </div>

              <div className="border-t pt-3 space-y-2">
                <p className="text-xs font-medium text-foreground">Upload Filing Acknowledgement</p>
                <p className="text-[11px] text-muted-foreground">
                  Upload GST filing acknowledgement PDFs or JSON exports to auto-update compliance status.
                </p>
                <div className="flex gap-2">
                  <label className="flex items-center gap-1.5 cursor-pointer px-3 py-2 text-xs rounded-md border bg-card hover:bg-muted transition-colors">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingAck ? "Uploading…" : "Upload Acknowledgement"}
                    <input type="file" className="hidden" accept=".pdf,.json" onChange={handleAckUpload} disabled={uploadingAck} />
                  </label>
                </div>
              </div>

              <div className="border-t pt-3">
                <p className="text-xs font-medium text-foreground mb-1">GSP / API Integration</p>
                <p className="text-[11px] text-muted-foreground">
                  Direct GST portal API integration via a licensed GSP (GST Suvidha Provider) is planned.
                  This will enable automatic filing status checks, mismatch alerts, and return pre-fill.
                </p>
                <Badge variant="secondary" className="mt-2 text-[10px]">Coming Soon</Badge>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* AI Explanation Dialog */}
      <Dialog open={aiExplainOpen} onOpenChange={setAiExplainOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" />
              {aiExplainTarget} — Explained
            </DialogTitle>
          </DialogHeader>
          {aiExplaining ? (
            <div className="flex items-center gap-3 py-8 justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Generating explanation…</span>
            </div>
          ) : (
            <div className="prose prose-sm max-w-none text-sm text-foreground whitespace-pre-line">
              {aiExplanation}
            </div>
          )}
          <DialogFooter>
            <p className="text-[10px] text-muted-foreground mr-auto">AI-generated. Verify with a CA/CS.</p>
            <Button variant="outline" size="sm" onClick={() => setAiExplainOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* GSTIN Connect Dialog */}
      <GSTINConnectDialog
        open={connectDialogOpen}
        onOpenChange={setConnectDialogOpen}
        gstin={gstinInput}
        onGSTINChange={setGstinInput}
        onConnect={handleGSTINConnect}
      />
    </div>
  );
}

// ─── Sub-Components ──────────────────────────────────────

function StatusCard({ count, label, color, icon: Icon }: { count: number; label: string; color: string; icon: any }) {
  const colorMap: Record<string, string> = {
    destructive: "text-destructive",
    warning: "text-[hsl(var(--warning))]",
    success: "text-[hsl(var(--success))]",
    "muted-foreground": "text-muted-foreground",
  };
  return (
    <Card>
      <CardContent className="pt-4 pb-3 flex items-center gap-3">
        <Icon className={`h-5 w-5 ${colorMap[color] || "text-muted-foreground"}`} />
        <div>
          <p className={`text-2xl font-bold ${colorMap[color] || "text-foreground"}`}>{count}</p>
          <p className="text-[11px] text-muted-foreground">{label}</p>
        </div>
      </CardContent>
    </Card>
  );
}

function FilingSection({
  title, items, variant, onMark, onExplain, onUploadAck, uploadingAck, today,
}: {
  title: string;
  items: ComplianceItem[];
  variant: string;
  onMark: (id: string) => void;
  onExplain: (type: string) => void;
  onUploadAck: (e: React.ChangeEvent<HTMLInputElement>) => void;
  uploadingAck: boolean;
  today: string;
}) {
  const borderColor = variant === "destructive" ? "border-l-destructive" : variant === "warning" ? "border-l-[hsl(var(--warning))]" : "border-l-border";

  return (
    <div className={`border-l-4 ${borderColor} pl-3 space-y-2`}>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      {items.map(item => {
        const daysOverdue = Math.ceil((Date.now() - new Date(item.due_date).getTime()) / 86400000);
        const returnType = item.name.match(/GSTR-\w+|CMP-\d+/)?.[0] || "";
        const lateFee = variant === "destructive" ? estimateLateFee(returnType, daysOverdue) : null;

        return (
          <div key={item.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-foreground">{item.name}</span>
                {item.location_name && <Badge variant="outline" className="text-[10px]">{item.location_name}</Badge>}
              </div>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs text-muted-foreground">Due: {item.due_date}</span>
                {lateFee && lateFee !== "—" && (
                  <span className="text-[11px] text-destructive font-medium">
                    <AlertTriangle className="h-3 w-3 inline mr-0.5" />
                    Est. late fee: {lateFee}
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              {returnType && (
                <Button variant="ghost" size="sm" className="text-[11px] gap-1" onClick={() => onExplain(returnType)}>
                  <HelpCircle className="h-3 w-3" />
                </Button>
              )}
              <label className="cursor-pointer">
                <Button variant="ghost" size="sm" className="text-[11px] gap-1" asChild>
                  <span><Upload className="h-3 w-3" /> Ack</span>
                </Button>
                <input type="file" className="hidden" accept=".pdf,.json" onChange={onUploadAck} disabled={uploadingAck} />
              </label>
              <Button size="sm" variant="outline" className="text-[11px] gap-1" onClick={() => onMark(item.id)}>
                <CheckCircle2 className="h-3 w-3" /> Mark Filed
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function GSTINConnectDialog({
  open, onOpenChange, gstin, onGSTINChange, onConnect,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  gstin: string;
  onGSTINChange: (v: string) => void;
  onConnect: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Link2 className="h-4 w-4 text-primary" /> Connect GSTIN
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <Label className="text-xs">Enter your 15-character GSTIN</Label>
          <Input
            placeholder="22AAAAA0000A1Z5"
            value={gstin}
            onChange={e => onGSTINChange(e.target.value.toUpperCase())}
            maxLength={15}
            className="font-mono"
          />
          <p className="text-[11px] text-muted-foreground">
            This will auto-determine your filing obligations and create compliance calendar entries.
          </p>
        </div>
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button size="sm" onClick={onConnect}>Connect & Determine</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
