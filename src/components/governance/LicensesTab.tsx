import { useEffect, useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAIInsight } from "@/hooks/use-ai-insight";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import {
  Award, Plus, Sparkles, AlertTriangle, Clock, CheckCircle2, XCircle,
  Loader2, FileText, ChevronDown, Calendar, ExternalLink, Shield,
  HelpCircle, Target, Search, Zap, Link2, IndianRupee, BookOpen,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import type { Json } from "@/integrations/supabase/types";

// ─── Types ────────────────────────────────────────────────

interface KBLicense {
  id: string;
  license_name: string;
  short_name: string | null;
  category: string;
  applicable_states: string[];
  applicable_industry_tags: string[];
  issuing_authority: string | null;
  authority_url: string | null;
  required_documents: string[];
  processing_time_days: number | null;
  fee_range_min: number;
  fee_range_max: number;
  validity_years: number | null;
  renewal_rules: string | null;
  employee_threshold_min: number | null;
  employee_threshold_max: number | null;
  legal_basis: string | null;
  applicability_type: string;
  application_steps: string[];
  ca_cs_recommended: boolean;
}

interface RequiredDoc {
  name: string;
  description?: string;
  is_public?: boolean;
}

const STATUS_BADGE: Record<string, { cls: string; icon: typeof CheckCircle2 }> = {
  active: { cls: "bg-[hsl(var(--success))]/20 text-[hsl(var(--success))]", icon: CheckCircle2 },
  pending: { cls: "bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))]", icon: Clock },
  expired: { cls: "bg-destructive/20 text-destructive", icon: XCircle },
  not_applicable: { cls: "bg-muted text-muted-foreground", icon: XCircle },
};

const CATEGORIES = [
  "Environmental", "Factory & Labour", "Trade & Municipal", "Food Safety",
  "Fire & Safety", "Import/Export", "Industry Specific", "Certifications", "Other",
];

const APPLICABILITY_BADGE: Record<string, { label: string; variant: "default" | "secondary" | "outline" }> = {
  required: { label: "Required", variant: "default" },
  conditional: { label: "Conditional", variant: "secondary" },
  recommended: { label: "Recommended", variant: "outline" },
};

// ─── Main Component ──────────────────────────────────────

export default function LicensesTab() {
  const { company } = useCompany();
  const { toast } = useToast();
  const [licenses, setLicenses] = useState<any[]>([]);
  const [kbLicenses, setKbLicenses] = useState<KBLicense[]>([]);
  const [matchedKB, setMatchedKB] = useState<(KBLicense & { matchReason: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [companyDocs, setCompanyDocs] = useState<string[]>([]);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState<KBLicense | null>(null);
  const [subTab, setSubTab] = useState("discovered");
  const [enrichingIds, setEnrichingIds] = useState<Set<string>>(new Set());
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiAdvice, setAiAdvice] = useState<string>("");
  const [aiAdviceOpen, setAiAdviceOpen] = useState(false);

  const [form, setForm] = useState({
    license_name: "", license_category: "Environmental", issuing_authority: "",
    license_number: "", issue_date: "", expiry_date: "", status: "pending",
    is_mandatory: true, notes: "", estimated_timeline_days: "",
  });

  const { run: runAdvisor, loading: aiLoading, data: aiSuggestions } = useAIInsight<any[]>({ mode: "regulatory_alerts" });

  // ─── Data Fetching ──────────────────────────────────────

  const fetchData = async () => {
    if (!company) return;
    setLoading(true);

    const [licRes, kbRes, profileRes, docsRes] = await Promise.all([
      supabase.from("regulatory_licenses").select("*").eq("company_id", company.id).order("expiry_date"),
      supabase.from("license_knowledge_base").select("*").eq("is_active", true),
      supabase.from("company_profiles").select("*").eq("company_id", company.id).maybeSingle(),
      supabase.from("documents").select("category, file_name").eq("company_id", company.id),
    ]);

    setLicenses(licRes.data ?? []);
    setKbLicenses((kbRes.data ?? []) as KBLicense[]);
    setProfile(profileRes.data);
    setCompanyDocs((docsRes.data ?? []).map((d: any) => d.file_name || d.category).filter(Boolean));
    setLoading(false);
  };

  useEffect(() => { fetchData(); }, [company]);

  // ─── License Matching Logic ─────────────────────────────

  useEffect(() => {
    if (!company || kbLicenses.length === 0) return;

    const state = (profile?.registration_state || company.registration_state || company.gst_state || "").toLowerCase().replace(/\s+/g, "_");
    const industryType = (company.industry_type || "").toLowerCase();
    const entityType = (company.entity_type || "").toLowerCase();
    const employeeRange = company.employee_range || profile?.employee_band || "1-5";
    const employeeCount = parseEmployeeCount(employeeRange);
    const foodRelated = (company as any).food_related || false;
    const handlesChemicals = (company as any).handles_chemicals || false;
    const usesMachinery = (company as any).uses_machinery || false;
    const sectorTags = (profile?.sector_tags || []).map((t: string) => t.toLowerCase());

    const existingNames = new Set(licenses.map(l => l.license_name.toLowerCase()));
    const matched: (KBLicense & { matchReason: string })[] = [];

    for (const kb of kbLicenses) {
      if (existingNames.has(kb.license_name.toLowerCase())) continue;

      let matches = false;
      let reason = "";

      // Always-required licenses
      if (kb.applicability_type === "required" && kb.applicable_states.length === 0 && kb.applicable_industry_tags.length === 0) {
        matches = true;
        reason = "Required for all businesses in India";
      }

      // State-specific
      if (kb.applicable_states.length > 0 && state && kb.applicable_states.includes(state)) {
        matches = true;
        reason = `Required in ${state.replace(/_/g, " ")}`;
      }

      // Industry tags
      if (kb.applicable_industry_tags.length > 0) {
        const industryMatch = kb.applicable_industry_tags.some(tag =>
          industryType.includes(tag) || sectorTags.includes(tag) ||
          (tag === "food" && foodRelated) ||
          (tag === "manufacturing" && usesMachinery) ||
          (tag === "chemicals" && handlesChemicals)
        );
        if (industryMatch) {
          matches = true;
          reason = `Required for ${kb.applicable_industry_tags.filter(tag =>
            industryType.includes(tag) || sectorTags.includes(tag)
          ).join(", ")} businesses`;
        }
      }

      // Employee threshold
      if (kb.employee_threshold_min && employeeCount >= kb.employee_threshold_min) {
        matches = true;
        reason = `Required when employees ≥ ${kb.employee_threshold_min}`;
      }

      // Recommended for all startups
      if (kb.applicability_type === "recommended" && kb.applicable_industry_tags.some(t =>
        ["startup", "technology", "innovation"].includes(t)
      )) {
        if (sectorTags.some((t: string) => ["technology", "saas", "fintech", "edtech", "healthtech", "deeptech", "ai", "iot"].includes(t))) {
          matches = true;
          reason = "Recommended for tech startups";
        }
      }

      // GST conditional
      if (kb.short_name === "GST" && !company.gstin && !company.gst_registered) {
        matches = true;
        reason = "GST registration may be required based on turnover";
      }

      if (matches) {
        matched.push({ ...kb, matchReason: reason });
      }
    }

    // Sort: required first, then conditional, then recommended
    const order = { required: 0, conditional: 1, recommended: 2 };
    matched.sort((a, b) => (order[a.applicability_type as keyof typeof order] ?? 2) - (order[b.applicability_type as keyof typeof order] ?? 2));

    setMatchedKB(matched);
  }, [company, kbLicenses, licenses, profile]);

  // ─── Document Auto-Mapping ─────────────────────────────

  const docReadinessMap = useMemo(() => {
    const normalizedDocs = companyDocs.map(d => d.toLowerCase());
    const map: Record<string, { total: number; matched: number; matchedDocs: string[] }> = {};

    for (const kb of [...matchedKB, ...kbLicenses.filter(k => licenses.some(l => l.license_name.toLowerCase().includes(k.license_name.toLowerCase())))]) {
      const reqDocs = kb.required_documents || [];
      const matchedDocs = reqDocs.filter(doc =>
        normalizedDocs.some(uploaded =>
          uploaded.includes(doc.toLowerCase().replace(/\s+/g, "_")) ||
          doc.toLowerCase().split(" ").some(word => word.length > 3 && uploaded.includes(word.toLowerCase()))
        )
      );
      map[kb.id] = { total: reqDocs.length, matched: matchedDocs.length, matchedDocs };
    }
    return map;
  }, [matchedKB, kbLicenses, companyDocs, licenses]);

  // ─── Actions ────────────────────────────────────────────

  const addFromKB = async (kb: KBLicense, reason: string) => {
    if (!company) return;
    const requiredDocs: RequiredDoc[] = kb.required_documents.map(d => ({ name: d, is_public: false }));
    const { error } = await supabase.from("regulatory_licenses").insert({
      company_id: company.id,
      license_name: kb.license_name,
      license_category: kb.category,
      issuing_authority: kb.issuing_authority,
      status: "pending",
      is_mandatory: kb.applicability_type === "required",
      notes: reason,
      estimated_timeline_days: kb.processing_time_days,
      required_documents: requiredDocs as unknown as Json,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: `Added: ${kb.license_name}` });
    fetchData();
  };

  const createLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const { error } = await supabase.from("regulatory_licenses").insert({
      company_id: company.id,
      license_name: form.license_name,
      license_category: form.license_category,
      issuing_authority: form.issuing_authority || null,
      license_number: form.license_number || null,
      issue_date: form.issue_date || null,
      expiry_date: form.expiry_date || null,
      status: form.status,
      is_mandatory: form.is_mandatory,
      notes: form.notes || null,
      estimated_timeline_days: form.estimated_timeline_days ? parseInt(form.estimated_timeline_days) : null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "License added" });
    setForm({ license_name: "", license_category: "Environmental", issuing_authority: "", license_number: "", issue_date: "", expiry_date: "", status: "pending", is_mandatory: true, notes: "", estimated_timeline_days: "" });
    setOpen(false);
    fetchData();
  };

  const enrichLicense = async (license: any) => {
    if (!company) return;
    setEnrichingIds(prev => new Set(prev).add(license.id));
    try {
      const { data: result, error: fnError } = await supabase.functions.invoke("ai-insights", {
        body: { mode: "regulatory_alerts", company_id: company.id, context: { enrich_single: true, license_name: license.license_name, license_category: license.license_category } },
      });
      if (fnError) throw new Error(fnError.message);
      const match = Array.isArray(result?.data ?? result) ? (result?.data ?? result)[0] : (result?.data ?? result);
      if (match) {
        const updates: any = {};
        if (!license.issuing_authority && (match.authority || match.issuing_authority)) updates.issuing_authority = match.authority || match.issuing_authority;
        if (!license.estimated_timeline_days && (match.timeline_days || match.estimated_timeline_days)) updates.estimated_timeline_days = match.timeline_days || match.estimated_timeline_days;
        if ((!license.required_documents || (Array.isArray(license.required_documents) && license.required_documents.length === 0)) && (match.required_documents || match.documents)) {
          updates.required_documents = (match.required_documents || match.documents || []).map((d: any) => typeof d === "string" ? { name: d, is_public: false } : d);
        }
        if (!license.notes && (match.reason || match.notes)) updates.notes = match.reason || match.notes;
        if (Object.keys(updates).length > 0) {
          await supabase.from("regulatory_licenses").update(updates).eq("id", license.id);
          toast({ title: "License enriched with AI details" });
          fetchData();
        } else {
          toast({ title: "No additional details found" });
        }
      }
    } catch (err: any) {
      toast({ title: "AI Error", description: err.message, variant: "destructive" });
    } finally {
      setEnrichingIds(prev => { const n = new Set(prev); n.delete(license.id); return n; });
    }
  };

  const analyzeWithAI = async () => {
    if (!company) return;
    setAiAnalyzing(true);
    setAiAdviceOpen(true);
    setAiAdvice("");
    try {
      const { data, error } = await supabase.functions.invoke("ai-insights", {
        body: {
          mode: "regulatory_alerts",
          company_id: company.id,
          context: {
            analyze_gaps: true,
            existing_licenses: licenses.map(l => l.license_name),
            matched_from_kb: matchedKB.map(k => k.license_name),
            company_name: company.name,
            industry: company.industry_type,
            state: profile?.registration_state || company.registration_state,
            employee_count: company.employee_range,
          },
        },
      });
      if (error) throw new Error(error.message);
      const suggestions = data?.data ?? data;
      if (typeof suggestions === "string") {
        setAiAdvice(suggestions);
      } else if (Array.isArray(suggestions)) {
        setAiAdvice(suggestions.map((s: any) => `• **${s.name || s.license_name}** — ${s.reason || s.notes || "Recommended"}`).join("\n\n"));
      } else {
        setAiAdvice(JSON.stringify(suggestions, null, 2));
      }
    } catch (e: any) {
      setAiAdvice("Failed to analyze. Please try again.");
    }
    setAiAnalyzing(false);
  };

  // ─── Computed Values ────────────────────────────────────

  const expiringCount = licenses.filter(l => l.expiry_date && l.status === "active" && (new Date(l.expiry_date).getTime() - Date.now()) / 86400000 <= 60 && (new Date(l.expiry_date).getTime() - Date.now()) > 0).length;
  const expiredCount = licenses.filter(l => l.status === "expired" || (l.expiry_date && l.status === "active" && new Date(l.expiry_date) < new Date())).length;

  const getRequiredDocs = (l: any): RequiredDoc[] => {
    try { return Array.isArray(l.required_documents) ? l.required_documents : []; } catch { return []; }
  };
  const getUploadedDocs = (l: any): any[] => {
    try { return Array.isArray(l.documents_uploaded) ? l.documents_uploaded : []; } catch { return []; }
  };
  const getMissingDocs = (l: any) => {
    const required = getRequiredDocs(l);
    const uploaded = getUploadedDocs(l);
    const uploadedNames = new Set(uploaded.map((u: any) => u.name?.toLowerCase()));
    return required.filter(r => !uploadedNames.has(r.name?.toLowerCase()));
  };
  const totalMissingDocs = licenses.reduce((sum, l) => sum + getMissingDocs(l).length, 0);

  // Overall doc readiness
  const totalReqDocs = licenses.reduce((sum, l) => sum + getRequiredDocs(l).length, 0);
  const totalUploadedDocs = licenses.reduce((sum, l) => sum + getUploadedDocs(l).length, 0);
  const docReadinessPercent = totalReqDocs > 0 ? Math.round((totalUploadedDocs / totalReqDocs) * 100) : 0;

  // Documents reused across licenses
  const docFrequency = useMemo(() => {
    const freq: Record<string, number> = {};
    for (const kb of kbLicenses) {
      for (const doc of kb.required_documents) {
        freq[doc] = (freq[doc] || 0) + 1;
      }
    }
    return Object.entries(freq).sort((a, b) => b[1] - a[1]).slice(0, 10);
  }, [kbLicenses]);

  // Auto-run discovery when no licenses exist
  useEffect(() => {
    if (!loading && licenses.length === 0 && company && !aiLoading && !aiSuggestions) {
      runAdvisor({ company_name: company?.name, include_documents: true, include_timeline: true, include_authority: true });
    }
  }, [loading, licenses.length, company]);

  if (loading) return <div className="py-8 text-center text-muted-foreground text-sm">Loading…</div>;

  return (
    <div className="pt-4 space-y-4 animate-fade-in">
      {/* Disclaimer */}
      <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border text-xs text-muted-foreground">
        <AlertTriangle className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[hsl(var(--warning))]" />
        <span>
          <strong>Disclaimer:</strong> License recommendations are auto-determined from your business profile and knowledge base.
          Always verify with a qualified professional (CA/CS/legal advisor).
        </span>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold">{licenses.length}</p><p className="text-xs text-muted-foreground">Tracked</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-[hsl(var(--success))]">{licenses.filter(l => l.status === "active").length}</p><p className="text-xs text-muted-foreground">Active</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-primary">{matchedKB.length}</p><p className="text-xs text-muted-foreground">Discovered</p></CardContent></Card>
        <Card><CardContent className="pt-4 text-center"><p className="text-2xl font-bold text-destructive">{expiredCount + expiringCount}</p><p className="text-xs text-muted-foreground">Attention</p></CardContent></Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 mb-1">
              <p className="text-2xl font-bold">{docReadinessPercent}%</p>
              <p className="text-xs text-muted-foreground">Doc Ready</p>
            </div>
            <Progress value={docReadinessPercent} className="h-1.5" />
          </CardContent>
        </Card>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 justify-end">
        <Button variant="outline" size="sm" onClick={analyzeWithAI} disabled={aiAnalyzing}>
          {aiAnalyzing ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Sparkles className="mr-1.5 h-4 w-4" />}
          Analyze Missing Licenses
        </Button>
        <Button variant="outline" size="sm" onClick={() => runAdvisor({ company_name: company?.name, include_documents: true, include_timeline: true, include_authority: true })} disabled={aiLoading}>
          {aiLoading ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin" /> : <Search className="mr-1.5 h-4 w-4" />}
          AI Discovery
        </Button>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild><Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Manually</Button></DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>Add License / Certification</DialogTitle></DialogHeader>
            <form onSubmit={createLicense} className="space-y-4 pt-2">
              <div className="space-y-2"><Label>License Name *</Label><Input value={form.license_name} onChange={e => setForm(f => ({ ...f, license_name: e.target.value }))} required /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Category</Label>
                  <Select value={form.license_category} onValueChange={v => setForm(f => ({ ...f, license_category: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>{CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2"><Label>Status</Label>
                  <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="expired">Expired</SelectItem>
                      <SelectItem value="not_applicable">Not Applicable</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2"><Label>Issuing Authority</Label><Input value={form.issuing_authority} onChange={e => setForm(f => ({ ...f, issuing_authority: e.target.value }))} /></div>
                <div className="space-y-2"><Label>License Number</Label><Input value={form.license_number} onChange={e => setForm(f => ({ ...f, license_number: e.target.value }))} /></div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2"><Label>Issue Date</Label><Input type="date" value={form.issue_date} onChange={e => setForm(f => ({ ...f, issue_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Expiry Date</Label><Input type="date" value={form.expiry_date} onChange={e => setForm(f => ({ ...f, expiry_date: e.target.value }))} /></div>
                <div className="space-y-2"><Label>Timeline (days)</Label><Input type="number" placeholder="e.g. 30" value={form.estimated_timeline_days} onChange={e => setForm(f => ({ ...f, estimated_timeline_days: e.target.value }))} /></div>
              </div>
              <div className="space-y-2"><Label>Notes</Label><Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} /></div>
              <Button type="submit" className="w-full">Add License</Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Main Tabs */}
      <Tabs value={subTab} onValueChange={setSubTab}>
        <TabsList className="h-auto gap-1">
          <TabsTrigger value="discovered" className="gap-1.5 text-xs">
            <Target className="h-3 w-3" /> Discovered ({matchedKB.length})
          </TabsTrigger>
          <TabsTrigger value="tracked" className="gap-1.5 text-xs">
            <Shield className="h-3 w-3" /> Tracked ({licenses.length})
          </TabsTrigger>
          <TabsTrigger value="docs" className="gap-1.5 text-xs">
            <FileText className="h-3 w-3" /> Doc Readiness
          </TabsTrigger>
          <TabsTrigger value="knowledge" className="gap-1.5 text-xs">
            <BookOpen className="h-3 w-3" /> Knowledge Base ({kbLicenses.length})
          </TabsTrigger>
        </TabsList>

        {/* ─── Discovered Tab ────────────────────────── */}
        <TabsContent value="discovered" className="mt-4 space-y-3">
          {matchedKB.length === 0 ? (
            <EmptyState icon={Target} title="No new licenses discovered" description="All applicable licenses are already tracked, or complete your company profile for better matching." />
          ) : (
            matchedKB.map(kb => {
              const ab = APPLICABILITY_BADGE[kb.applicability_type] || APPLICABILITY_BADGE.recommended;
              const readiness = docReadinessMap[kb.id];
              return (
                <Card key={kb.id} className="hover:shadow-sm transition-shadow">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="text-sm font-semibold text-foreground">{kb.license_name}</h3>
                          <Badge variant={ab.variant} className="text-[10px]">{ab.label}</Badge>
                          {kb.ca_cs_recommended && <Badge variant="outline" className="text-[10px]">CA/CS Advised</Badge>}
                        </div>
                        <p className="text-xs text-primary/80 mb-1">{kb.matchReason}</p>
                        <div className="flex flex-wrap gap-2 text-[11px] text-muted-foreground">
                          {kb.issuing_authority && <span className="flex items-center gap-1"><Shield className="h-3 w-3" /> {kb.issuing_authority}</span>}
                          {kb.processing_time_days && <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> ~{kb.processing_time_days}d</span>}
                          {(kb.fee_range_max > 0) && <span className="flex items-center gap-1"><IndianRupee className="h-3 w-3" /> ₹{kb.fee_range_min.toLocaleString()}–₹{kb.fee_range_max.toLocaleString()}</span>}
                          {kb.validity_years && <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {kb.validity_years}yr validity</span>}
                          {kb.required_documents.length > 0 && <span className="flex items-center gap-1"><FileText className="h-3 w-3" /> {readiness ? `${readiness.matched}/${readiness.total} docs ready` : `${kb.required_documents.length} docs needed`}</span>}
                        </div>
                        {kb.legal_basis && <p className="text-[10px] text-muted-foreground mt-1 italic">{kb.legal_basis}</p>}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <Button size="sm" variant="outline" className="text-xs" onClick={() => setGuideOpen(kb)}>
                          <HelpCircle className="h-3 w-3 mr-1" /> Guide
                        </Button>
                        <Button size="sm" className="text-xs" onClick={() => addFromKB(kb, kb.matchReason)}>
                          <Plus className="h-3 w-3 mr-1" /> Track
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })
          )}

          {/* AI Suggestions */}
          {Array.isArray(aiSuggestions) && aiSuggestions.length > 0 && (
            <Card className="border-primary/20 bg-primary/5">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-1.5"><Sparkles className="h-4 w-4 text-primary" /> AI-Discovered Licenses</CardTitle>
                <CardDescription className="text-xs">Additional licenses found by AI analysis of your business.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                {aiSuggestions.map((s: any, i: number) => (
                  <div key={i} className="p-3 rounded-md bg-background border flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">{s.name || s.license_name}</p>
                      <p className="text-xs text-muted-foreground">{s.authority || s.issuing_authority} · {s.reason || s.notes}</p>
                    </div>
                    <Button size="icon" variant="ghost" className="shrink-0 h-7 w-7" onClick={() => {
                      if (!company) return;
                      const requiredDocs = (s.required_documents || s.documents || []).map((d: any) => typeof d === "string" ? { name: d, is_public: false } : d);
                      supabase.from("regulatory_licenses").insert({
                        company_id: company.id, license_name: s.name || s.license_name, license_category: s.category || "Other",
                        issuing_authority: s.authority || s.issuing_authority || null, status: "pending", is_mandatory: s.mandatory !== false,
                        notes: s.reason || s.notes || null, estimated_timeline_days: s.timeline_days || null,
                        required_documents: requiredDocs as unknown as Json,
                      }).then(() => { toast({ title: `Added: ${s.name || s.license_name}` }); fetchData(); });
                    }}><Plus className="h-3.5 w-3.5" /></Button>
                  </div>
                ))}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* ─── Tracked Tab ───────────────────────────── */}
        <TabsContent value="tracked" className="mt-4">
          {licenses.length === 0 ? (
            <EmptyState icon={Award} title="No licenses tracked" description="Add from Discovered tab or use AI Discovery." actionLabel="Go to Discovered" onAction={() => setSubTab("discovered")} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8"></TableHead>
                    <TableHead>License</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Authority</TableHead>
                    <TableHead>Timeline</TableHead>
                    <TableHead>Docs</TableHead>
                    <TableHead>Expiry</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {licenses.map(l => {
                    const isExpiring = l.expiry_date && l.status === "active" && (new Date(l.expiry_date).getTime() - Date.now()) / 86400000 <= 60 && (new Date(l.expiry_date).getTime() - Date.now()) > 0;
                    const badge = STATUS_BADGE[l.status] || STATUS_BADGE.pending;
                    const Icon = badge.icon;
                    const requiredDocs = getRequiredDocs(l);
                    const missingDocs = getMissingDocs(l);
                    const uploadedDocs = getUploadedDocs(l);
                    const isExpanded = expandedId === l.id;

                    return (
                      <LicenseRow key={l.id} l={l} isExpiring={!!isExpiring} badge={badge} Icon={Icon} requiredDocs={requiredDocs} missingDocs={missingDocs} uploadedDocs={uploadedDocs} isExpanded={isExpanded}
                        onToggle={() => setExpandedId(isExpanded ? null : l.id)}
                        onEnrich={() => enrichLicense(l)}
                        enriching={enrichingIds.has(l.id)}
                      />
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        {/* ─── Doc Readiness Tab ─────────────────────── */}
        <TabsContent value="docs" className="mt-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><FileText className="h-4 w-4 text-primary" /> Document Readiness</CardTitle>
              <CardDescription className="text-xs">Documents auto-mapped across all licenses</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1">
                  <Progress value={docReadinessPercent} className="h-2" />
                </div>
                <span className="text-lg font-bold text-foreground">{docReadinessPercent}%</span>
              </div>

              <h4 className="text-xs font-medium text-foreground mb-2">Most Reused Documents (upload once, apply to many licenses)</h4>
              <div className="space-y-1.5">
                {docFrequency.map(([docName, count]) => {
                  const isUploaded = companyDocs.some(d => d.toLowerCase().includes(docName.toLowerCase().split(" ")[0]));
                  return (
                    <div key={docName} className={`flex items-center gap-2 text-sm p-2 rounded ${isUploaded ? "bg-[hsl(var(--success))]/10" : "bg-muted/50"}`}>
                      {isUploaded ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))] shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />}
                      <span className="flex-1">{docName}</span>
                      <Badge variant="outline" className="text-[10px]">Used in {count} licenses</Badge>
                    </div>
                  );
                })}
              </div>

              {totalMissingDocs > 0 && (
                <div className="mt-4 p-3 rounded-lg bg-destructive/5 border border-destructive/20">
                  <p className="text-xs font-semibold text-destructive mb-1">⚠ {totalMissingDocs} document(s) still needed across {licenses.filter(l => getMissingDocs(l).length > 0).length} license(s)</p>
                  <p className="text-[11px] text-muted-foreground">Expand each license in the Tracked tab to see specific requirements.</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* ─── Knowledge Base Tab ────────────────────── */}
        <TabsContent value="knowledge" className="mt-4">
          <div className="space-y-2">
            {kbLicenses.map(kb => {
              const ab = APPLICABILITY_BADGE[kb.applicability_type] || APPLICABILITY_BADGE.recommended;
              return (
                <Collapsible key={kb.id}>
                  <CollapsibleTrigger asChild>
                    <div className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-muted/50 cursor-pointer transition-colors">
                      <div className="flex items-center gap-2">
                        <Award className="h-4 w-4 text-muted-foreground" />
                        <span className="text-sm font-medium">{kb.license_name}</span>
                        <Badge variant="outline" className="text-[10px]">{kb.category}</Badge>
                        <Badge variant={ab.variant} className="text-[10px]">{ab.label}</Badge>
                      </div>
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="p-3 border border-t-0 rounded-b-lg bg-muted/20 space-y-2">
                    <div className="grid md:grid-cols-2 gap-3 text-xs">
                      <div className="space-y-1.5">
                        <p><strong>Authority:</strong> {kb.issuing_authority || "—"}</p>
                        {kb.authority_url && <p><strong>URL:</strong> <a href={kb.authority_url} target="_blank" rel="noreferrer" className="text-primary underline">{kb.authority_url}</a></p>}
                        <p><strong>Processing:</strong> ~{kb.processing_time_days || "?"}d</p>
                        <p><strong>Fee:</strong> ₹{kb.fee_range_min.toLocaleString()}–₹{kb.fee_range_max.toLocaleString()}</p>
                        <p><strong>Validity:</strong> {kb.validity_years ? `${kb.validity_years} years` : "Perpetual"}</p>
                        <p><strong>Renewal:</strong> {kb.renewal_rules || "—"}</p>
                        <p><strong>Legal Basis:</strong> {kb.legal_basis || "—"}</p>
                        {kb.employee_threshold_min && <p><strong>Employee Threshold:</strong> ≥{kb.employee_threshold_min}</p>}
                        <p><strong>CA/CS Recommended:</strong> {kb.ca_cs_recommended ? "Yes" : "No"}</p>
                      </div>
                      <div className="space-y-1.5">
                        <p className="font-medium">Required Documents:</p>
                        <ul className="list-disc pl-4 space-y-0.5">
                          {kb.required_documents.map((d, i) => <li key={i}>{d}</li>)}
                        </ul>
                      </div>
                    </div>
                  </CollapsibleContent>
                </Collapsible>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* ─── Guided Application Dialog ─────────────── */}
      <Dialog open={!!guideOpen} onOpenChange={() => setGuideOpen(null)}>
        <DialogContent className="max-w-lg max-h-[80vh] overflow-y-auto">
          {guideOpen && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <BookOpen className="h-4 w-4 text-primary" />
                  {guideOpen.license_name} — Application Guide
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 text-sm">
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Issuing Authority</h4>
                  <p className="text-muted-foreground">{guideOpen.issuing_authority || "—"}</p>
                  {guideOpen.authority_url && (
                    <a href={guideOpen.authority_url} target="_blank" rel="noreferrer" className="text-primary text-xs underline flex items-center gap-1 mt-1">
                      <ExternalLink className="h-3 w-3" /> Apply Online
                    </a>
                  )}
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Step-by-Step Process</h4>
                  <ol className="list-decimal pl-5 space-y-1.5 text-muted-foreground">
                    {guideOpen.application_steps.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                </div>
                <div>
                  <h4 className="font-semibold text-foreground mb-1">Required Documents</h4>
                  <div className="space-y-1">
                    {guideOpen.required_documents.map((doc, i) => {
                      const isUploaded = companyDocs.some(d => d.toLowerCase().includes(doc.toLowerCase().split(" ")[0]));
                      return (
                        <div key={i} className={`flex items-center gap-2 p-1.5 rounded text-xs ${isUploaded ? "bg-[hsl(var(--success))]/10" : "bg-muted/50"}`}>
                          {isUploaded ? <CheckCircle2 className="h-3 w-3 text-[hsl(var(--success))]" /> : <XCircle className="h-3 w-3 text-muted-foreground" />}
                          <span>{doc}</span>
                          {isUploaded && <Badge variant="outline" className="text-[9px] ml-auto">Uploaded</Badge>}
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Timeline</h4>
                    <p className="text-muted-foreground">~{guideOpen.processing_time_days || "??"} days</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Government Fee</h4>
                    <p className="text-muted-foreground">₹{guideOpen.fee_range_min.toLocaleString()} – ₹{guideOpen.fee_range_max.toLocaleString()}</p>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Validity</h4>
                    <p className="text-muted-foreground">{guideOpen.validity_years ? `${guideOpen.validity_years} years` : "Perpetual"}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">CA/CS Recommended?</h4>
                    <p className="text-muted-foreground">{guideOpen.ca_cs_recommended ? "Yes — professional guidance advised" : "No — can self-apply"}</p>
                  </div>
                </div>
                {guideOpen.renewal_rules && (
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Renewal</h4>
                    <p className="text-muted-foreground">{guideOpen.renewal_rules}</p>
                  </div>
                )}
                {guideOpen.legal_basis && (
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Legal Basis</h4>
                    <p className="text-muted-foreground italic text-xs">{guideOpen.legal_basis}</p>
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button size="sm" onClick={() => { addFromKB(guideOpen, (guideOpen as any).matchReason || "Added from guide"); setGuideOpen(null); }}>
                  <Plus className="h-3 w-3 mr-1" /> Track This License
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ─── AI Advice Dialog ──────────────────────── */}
      <Dialog open={aiAdviceOpen} onOpenChange={setAiAdviceOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" /> AI License Analysis
            </DialogTitle>
          </DialogHeader>
          {aiAnalyzing ? (
            <div className="flex items-center gap-3 py-8 justify-center">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              <span className="text-sm text-muted-foreground">Analyzing your business for missing licenses…</span>
            </div>
          ) : (
            <div className="prose prose-sm max-w-none text-sm text-foreground whitespace-pre-line">
              {aiAdvice}
            </div>
          )}
          <DialogFooter>
            <p className="text-[10px] text-muted-foreground mr-auto">AI-generated. Verify with a professional.</p>
            <Button variant="outline" size="sm" onClick={() => setAiAdviceOpen(false)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ─── Sub-Components ──────────────────────────────────────

function LicenseRow({ l, isExpiring, badge, Icon, requiredDocs, missingDocs, uploadedDocs, isExpanded, onToggle, onEnrich, enriching }: any) {
  return (
    <>
      <TableRow className={`${isExpiring ? "bg-[hsl(var(--warning))]/5" : ""} cursor-pointer`} onClick={onToggle}>
        <TableCell><ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpanded ? "rotate-180" : ""}`} /></TableCell>
        <TableCell className="font-medium">
          {l.license_name}
          {l.is_mandatory && <Badge variant="outline" className="ml-2 text-[10px]">Mandatory</Badge>}
        </TableCell>
        <TableCell><Badge variant="outline">{l.license_category}</Badge></TableCell>
        <TableCell className="text-sm">{l.issuing_authority || "—"}</TableCell>
        <TableCell className="text-sm">{l.estimated_timeline_days ? <span className="flex items-center gap-1"><Clock className="h-3 w-3 text-muted-foreground" />~{l.estimated_timeline_days}d</span> : "—"}</TableCell>
        <TableCell>
          {requiredDocs.length > 0 ? (
            <div className="flex items-center gap-1">
              <span className="text-sm">{uploadedDocs.length}/{requiredDocs.length}</span>
              {missingDocs.length > 0 && <Badge variant="destructive" className="text-[10px] px-1">{missingDocs.length} missing</Badge>}
            </div>
          ) : <span className="text-sm text-muted-foreground">—</span>}
        </TableCell>
        <TableCell className="text-sm">
          {l.expiry_date || "—"}
          {isExpiring && <Badge className="ml-2 bg-[hsl(var(--warning))]/20 text-[hsl(var(--warning))] border-[hsl(var(--warning))]/30 text-[10px]">Expiring</Badge>}
        </TableCell>
        <TableCell>
          <Badge className={`${badge.cls} gap-1`} variant="outline"><Icon className="h-3 w-3" /> {l.status}</Badge>
        </TableCell>
      </TableRow>
      {isExpanded && (
        <TableRow>
          <TableCell colSpan={8} className="bg-muted/30 p-4">
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><FileText className="h-4 w-4" /> Required Documents</h4>
                {requiredDocs.length === 0 ? (
                  <div className="space-y-2">
                    <p className="text-xs text-muted-foreground">No document list available.</p>
                    <Button size="sm" variant="outline" className="text-xs h-7" onClick={(e) => { e.stopPropagation(); onEnrich(); }} disabled={enriching}>
                      {enriching ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Sparkles className="mr-1 h-3 w-3" />} Fetch details with AI
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {requiredDocs.map((doc: RequiredDoc, i: number) => {
                      const isUploaded = uploadedDocs.some((u: any) => u.name?.toLowerCase() === doc.name?.toLowerCase());
                      return (
                        <div key={i} className={`flex items-center gap-2 text-sm p-1.5 rounded ${isUploaded ? "bg-[hsl(var(--success))]/10" : "bg-destructive/5"}`}>
                          {isUploaded ? <CheckCircle2 className="h-3.5 w-3.5 text-[hsl(var(--success))] shrink-0" /> : <XCircle className="h-3.5 w-3.5 text-destructive shrink-0" />}
                          <span className={isUploaded ? "" : "text-destructive"}>{doc.name}</span>
                          {doc.is_public && <Badge variant="outline" className="text-[9px] px-1 py-0 ml-auto"><ExternalLink className="h-2.5 w-2.5 mr-0.5" /> Public</Badge>}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5"><Calendar className="h-4 w-4" /> Details</h4>
                  <div className="space-y-1.5 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">Authority</span><span className="font-medium">{l.issuing_authority || "—"}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Processing</span><span>{l.estimated_timeline_days ? `~${l.estimated_timeline_days} days` : "—"}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">License #</span><span className="font-mono">{l.license_number || "—"}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Issue</span><span>{l.issue_date || "—"}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">Expiry</span><span>{l.expiry_date || "—"}</span></div>
                  </div>
                  {(!l.issuing_authority || !l.estimated_timeline_days) && (
                    <Button size="sm" variant="outline" className="text-xs h-7 mt-2" onClick={(e) => { e.stopPropagation(); onEnrich(); }} disabled={enriching}>
                      {enriching ? <Loader2 className="mr-1 h-3 w-3 animate-spin" /> : <Sparkles className="mr-1 h-3 w-3" />} Fetch with AI
                    </Button>
                  )}
                </div>
                {l.notes && <div><p className="text-xs font-medium text-muted-foreground mb-1">Notes</p><p className="text-sm">{l.notes}</p></div>}
                {missingDocs.length > 0 && (
                  <div className="p-2 rounded bg-destructive/5 border border-destructive/20">
                    <p className="text-xs font-semibold text-destructive mb-1">⚠ {missingDocs.length} document(s) needed:</p>
                    <ul className="text-xs text-destructive space-y-0.5 list-disc pl-4">
                      {missingDocs.map((d: RequiredDoc, i: number) => <li key={i}>{d.name}{d.description ? ` — ${d.description}` : ""}</li>)}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          </TableCell>
        </TableRow>
      )}
    </>
  );
}

// ─── Helpers ─────────────────────────────────────────────

function parseEmployeeCount(band: string): number {
  const map: Record<string, number> = { "1-5": 3, "6-10": 8, "11-25": 18, "26-50": 38, "51-100": 75, "101-250": 175, "251-500": 375, "501+": 600 };
  return map[band] || 5;
}
