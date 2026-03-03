import { useState, useEffect, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, ArrowDownLeft, ArrowUpRight, UserPlus, Target } from "lucide-react";

const EXPENSE_CATEGORIES = [
  "Office Supplies", "Software & Tools", "Professional Services", "Travel",
  "Rent & Utilities", "Salaries & Wages", "Marketing", "Equipment",
  "Maintenance", "Insurance", "Other",
];

export interface RecordFormData {
  direction: "out" | "in";
  amount: string;
  party: string;
  contactId: string;
  date: string;
  description: string;
  category: string;
  projectId: string;
  entityId?: string;
  entityType?: "expense" | "invoice";
  referenceNumber?: string;
  totalCommitment?: string;
  paymentTranche?: string;
}

interface GrantMatch {
  grantId: string;
  grantName: string;
  currentTrancheId: string | null;
  trancheName: string | null;
}

interface Props {
  projects: { id: string; name: string }[];
  contacts: { id: string; name: string; type: string }[];
  onComplete: () => void;
  editData?: RecordFormData | null;
  onEditClear?: () => void;
  defaultProjectId?: string;
}

export default function RecordMoneyDialog({ projects, contacts, onComplete, editData, onEditClear, defaultProjectId }: Props) {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [direction, setDirection] = useState<"out" | "in">("out");
  const [submitting, setSubmitting] = useState(false);

  const [amount, setAmount] = useState("");
  const [party, setParty] = useState("");
  const [contactId, setContactId] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("Other");
  const [projectId, setProjectId] = useState(defaultProjectId || "");
  const [file, setFile] = useState<File | null>(null);
  const [useCustomParty, setUseCustomParty] = useState(false);
  const [referenceNumber, setReferenceNumber] = useState("");
  const [totalCommitment, setTotalCommitment] = useState("");
  const [paymentTranche, setPaymentTranche] = useState("");

  // Editing entity
  const [entityId, setEntityId] = useState<string | undefined>();
  const [entityType, setEntityType] = useState<"expense" | "invoice" | undefined>();

  // Grant auto-detection
  const [detectedGrant, setDetectedGrant] = useState<GrantMatch | null>(null);
  const [grantLinkMode, setGrantLinkMode] = useState<"auto" | "manual" | "none">("auto");

  // Recurring expense detection
  const [recurringMatch, setRecurringMatch] = useState<{ party: string; category: string; amount: number; lastDate: string } | null>(null);

  const isEditing = !!entityId;

  // Filter contacts by direction
  const relevantContacts = useMemo(() => {
    if (direction === "out") return contacts.filter(c => c.type === "vendor");
    return contacts.filter(c => c.type === "customer");
  }, [contacts, direction]);

  // Detect recurring expense when party changes
  useEffect(() => {
    if (!contactId || !company || direction !== "out") {
      setRecurringMatch(null);
      return;
    }
    const detect = async () => {
      const { data: recentExpenses } = await supabase
        .from("expenses")
        .select("amount, expense_date, purpose_note, description")
        .eq("company_id", company.id)
        .eq("vendor_id", contactId)
        .eq("is_deleted", false)
        .order("expense_date", { ascending: false })
        .limit(5);
      
      if (!recentExpenses || recentExpenses.length < 2) {
        setRecurringMatch(null);
        return;
      }
      
      // Check if amounts are similar (within 10%)
      const amounts = recentExpenses.map(e => Number(e.amount));
      const avgAmount = amounts.reduce((a, b) => a + b, 0) / amounts.length;
      const allSimilar = amounts.every(a => Math.abs(a - avgAmount) / avgAmount < 0.1);
      
      if (allSimilar) {
        const partyName = contacts.find(c => c.id === contactId)?.name || "";
        setRecurringMatch({
          party: partyName,
          category: recentExpenses[0].purpose_note || "Other",
          amount: Math.round(avgAmount),
          lastDate: recentExpenses[0].expense_date || "",
        });
      } else {
        setRecurringMatch(null);
      }
    };
    detect();
  }, [contactId, company, direction, contacts]);

  // Auto-detect grant when project changes
  useEffect(() => {
    if (!projectId || !company) {
      setDetectedGrant(null);
      return;
    }
    const detect = async () => {
      const { data: grants } = await supabase
        .from("grants")
        .select("id, grant_name, project_id")
        .eq("company_id", company.id)
        .eq("project_id", projectId)
        .limit(1);

      if (!grants || grants.length === 0) {
        setDetectedGrant(null);
        return;
      }

      const grant = grants[0];
      // Find current tranche
      const { data: tranches } = await supabase
        .from("grant_tranches")
        .select("id, tranche_name, tranche_number, title")
        .eq("grant_id", grant.id)
        .eq("company_id", company.id)
        .eq("status", "current")
        .limit(1);

      const tranche = tranches?.[0] || null;

      setDetectedGrant({
        grantId: grant.id,
        grantName: grant.grant_name,
        currentTrancheId: tranche?.id || null,
        trancheName: tranche ? `${tranche.title || tranche.tranche_name || 'Tranche'} #${tranche.tranche_number}` : null,
      });
    };
    detect();
  }, [projectId, company]);

  // Sync defaultProjectId
  useEffect(() => {
    if (defaultProjectId && !isEditing) setProjectId(defaultProjectId);
  }, [defaultProjectId, isEditing]);

  const resetForm = () => {
    setStep(1);
    setAmount("");
    setParty("");
    setContactId("");
    setDate(new Date().toISOString().split("T")[0]);
    setDescription("");
    setCategory("Other");
    setProjectId(defaultProjectId || "");
    setFile(null);
    setUseCustomParty(false);
    setEntityId(undefined);
    setEntityType(undefined);
    setDetectedGrant(null);
    setGrantLinkMode("auto");
    setReferenceNumber("");
    setTotalCommitment("");
    setPaymentTranche("");
  };

  // Respond to editData prop
  useEffect(() => {
    if (editData) {
      setDirection(editData.direction);
      setAmount(editData.amount);
      setParty(editData.party);
      setContactId(editData.contactId);
      setDate(editData.date);
      setDescription(editData.description);
      setCategory(editData.category);
      setProjectId(editData.projectId);
      setEntityId(editData.entityId);
      setEntityType(editData.entityType);
      setUseCustomParty(!editData.contactId);
      setReferenceNumber(editData.referenceNumber || "");
      setTotalCommitment(editData.totalCommitment || "");
      setPaymentTranche(editData.paymentTranche || "");
      setStep(2);
      setOpen(true);
    }
  }, [editData]);

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company || !user) return;
    setSubmitting(true);

    try {
      const numAmount = Number(amount);
      const numCommitment = totalCommitment ? Number(totalCommitment) : null;
      const isCostCenter = projectId.startsWith("__");
      const costCenterLabel = isCostCenter ? projectId.replace("__", "").replace(/_/g, " ") : "";
      const autoProjectId = isCostCenter ? null : (projectId || (projects.length === 1 ? projects[0].id : null));
      const resolvedParty = contactId
        ? contacts.find(c => c.id === contactId)?.name || party
        : party;
      const refSuffix = referenceNumber ? ` [Ref: ${referenceNumber}]` : "";
      const trancheSuffix = paymentTranche ? ` (Payment ${paymentTranche})` : "";
      const costCenterSuffix = isCostCenter ? ` [Cost Center: ${costCenterLabel}]` : "";
      const fullDescription = (description || `Payment to ${resolvedParty}`) + refSuffix + trancheSuffix + costCenterSuffix;

      if (isEditing) {
        if (entityType === "expense") {
          const { error } = await supabase.from("expenses").update({
            description: fullDescription,
            amount: numAmount,
            expense_date: date,
            project_id: autoProjectId || null,
            purpose_note: category,
            vendor_id: contactId || null,
          }).eq("id", entityId!);
          if (error) throw error;
        } else if (entityType === "invoice") {
          const { error } = await supabase.from("invoices").update({
            total_amount: numAmount,
            taxable_value: numAmount,
            invoice_date: date,
            due_date: date,
            customer_id: contactId || null,
          }).eq("id", entityId!);
          if (error) throw error;
        }
        toast({ title: "Transaction updated" });
      } else {
        if (direction === "out") {
          const { data: expenseData, error } = await supabase.from("expenses").insert({
            company_id: company.id,
            description: fullDescription,
            amount: numAmount,
            expense_date: date,
            status: "approved" as Database["public"]["Enums"]["expense_status"],
            project_id: autoProjectId || "",
            purpose_note: category,
            vendor_id: contactId || null,
            created_by: user.id,
          }).select("id").single();
          if (error) throw error;

          // Auto-link to grant tranche if detected and mode is auto
          if (detectedGrant?.currentTrancheId && grantLinkMode !== "none" && expenseData) {
            await supabase.from("tranche_expenditures").insert({
              tranche_id: detectedGrant.currentTrancheId,
              expense_id: expenseData.id,
              amount: numAmount,
              company_id: company.id,
            });
          }
        } else {
          const { error } = await supabase.from("invoices").insert({
            company_id: company.id,
            invoice_number: `REC-${Date.now().toString(36).toUpperCase()}`,
            total_amount: numAmount,
            taxable_value: numAmount,
            invoice_date: date,
            due_date: date,
            status: "paid",
            paid_amount: numAmount,
            customer_id: contactId || "",
            project_id: autoProjectId || "",
          });
          if (error) throw error;
        }

        if (file) {
          const path = `${company.id}/${Date.now()}-${file.name}`;
          await supabase.storage.from("receipts").upload(path, file, { contentType: file.type });
          await supabase.from("documents").insert({
            company_id: company.id,
            entity_type: (direction === "out" ? "expense" : "invoice") as Database["public"]["Enums"]["document_entity"],
            file_path: `receipts/${path}`,
            file_name: file.name,
            mime_type: file.type,
            uploaded_by: user.id,
            category: "financial",
            notes: `${direction === "out" ? "Expense" : "Income"}: ${description || resolvedParty}`,
          });
        }
        toast({ title: direction === "out" ? "Expense recorded" : "Income recorded" });
      }

      resetForm();
      setOpen(false);
      onEditClear?.();
      onComplete();
    } catch (err: unknown) {
      toast({ title: "Error", description: err instanceof Error ? err.message : "An error occurred", variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleClose = (o: boolean) => {
    setOpen(o);
    if (!o) {
      resetForm();
      onEditClear?.();
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      {!editData && (
        <DialogTrigger asChild>
          <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Record</Button>
        </DialogTrigger>
      )}
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Edit Transaction" : "Record Money"}</DialogTitle>
        </DialogHeader>
        {step === 1 ? (
          <div className="grid grid-cols-2 gap-4 pt-4">
            <button
              onClick={() => { setDirection("out"); setStep(2); }}
              className="flex flex-col items-center gap-3 rounded-lg border-2 border-border p-6 hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <ArrowUpRight className="h-8 w-8 text-destructive" />
              <span className="font-medium">Money Out</span>
              <span className="text-xs text-muted-foreground">Expense, payment, purchase</span>
            </button>
            <button
              onClick={() => { setDirection("in"); setStep(2); }}
              className="flex flex-col items-center gap-3 rounded-lg border-2 border-border p-6 hover:border-primary hover:bg-primary/5 transition-colors"
            >
              <ArrowDownLeft className="h-8 w-8 text-success" />
              <span className="font-medium">Money In</span>
              <span className="text-xs text-muted-foreground">Revenue, grant, refund</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleRecord} className="space-y-4 pt-2">
            <div className="flex items-center gap-2 mb-2">
              <Badge variant={direction === "out" ? "destructive" : "default"}>
                {direction === "out" ? "Money Out" : "Money In"}
              </Badge>
              {!isEditing && (
                <button type="button" className="text-xs text-primary underline" onClick={() => setStep(1)}>Change</button>
              )}
            </div>
            <div className="space-y-2">
              <Label>Amount (₹) *</Label>
              <Input type="number" value={amount} onChange={e => setAmount(e.target.value)} required min="1" placeholder="10,000" />
            </div>

            {/* Party — contact picker or free text */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{direction === "out" ? "Paid to" : "Received from"} *</Label>
                <button
                  type="button"
                  className="text-[11px] text-primary flex items-center gap-1"
                  onClick={() => { setUseCustomParty(!useCustomParty); setContactId(""); }}
                >
                  {useCustomParty ? (
                    <>Select from contacts</>
                  ) : (
                    <><UserPlus className="h-3 w-3" /> Type name</>
                  )}
                </button>
              </div>
              {useCustomParty || relevantContacts.length === 0 ? (
                <Input
                  value={party}
                  onChange={e => setParty(e.target.value)}
                  required={!contactId}
                  placeholder={direction === "out" ? "Vendor / Person" : "Customer / Source"}
                />
              ) : (
                <Select
                  value={contactId || "none"}
                  onValueChange={v => {
                    if (v === "none") { setContactId(""); setParty(""); }
                    else {
                      setContactId(v);
                      setParty(contacts.find(c => c.id === v)?.name || "");
                    }
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={`Select ${direction === "out" ? "vendor" : "customer"}`} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">— Select —</SelectItem>
                    {relevantContacts.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Date</Label>
                <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Category</Label>
                <Select value={category} onValueChange={setCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {EXPENSE_CATEGORIES.map(c => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label>Short description</Label>
              <Input value={description} onChange={e => setDescription(e.target.value)} placeholder="What was this for?" />
            </div>

            {/* Reference / PO / Invoice number + commitment tracking */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>{direction === "out" ? "PO / Bill No." : "Invoice No."}</Label>
                <Input
                  value={referenceNumber}
                  onChange={e => setReferenceNumber(e.target.value)}
                  placeholder={direction === "out" ? "PO-2026-001" : "INV-001"}
                />
              </div>
              <div className="space-y-2">
                <Label>Payment # (tranche)</Label>
                <Input
                  value={paymentTranche}
                  onChange={e => setPaymentTranche(e.target.value)}
                  placeholder="e.g. 2 of 4"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Total commitment (₹)</Label>
              <Input
                type="number"
                value={totalCommitment}
                onChange={e => setTotalCommitment(e.target.value)}
                placeholder="Full PO/contract value"
                min="0"
              />
              {totalCommitment && amount && (
                <p className="text-[11px] text-muted-foreground">
                  This payment: ₹{Number(amount).toLocaleString("en-IN")} of ₹{Number(totalCommitment).toLocaleString("en-IN")} total
                  ({((Number(amount) / Number(totalCommitment)) * 100).toFixed(0)}%)
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>Link to project / cost center</Label>
              <Select value={projectId || "none"} onValueChange={v => setProjectId(v === "none" ? "" : v)}>
                <SelectTrigger><SelectValue placeholder="None" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">None</SelectItem>
                  {projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                  <SelectItem value="__general_admin">General & Admin</SelectItem>
                  <SelectItem value="__overheads">Overheads</SelectItem>
                  <SelectItem value="__founder_salary">Founder Salary</SelectItem>
                  <SelectItem value="__corporate">Corporate / Entity-level</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Recurring expense detection */}
            {recurringMatch && direction === "out" && (
              <div className="rounded-lg border border-chart-4/20 bg-chart-4/5 p-3 space-y-1.5">
                <p className="text-xs font-medium flex items-center gap-1.5">
                  <span className="text-chart-4">↻</span> Recurring payment detected
                </p>
                <p className="text-[11px] text-muted-foreground">
                  You typically pay <strong>{recurringMatch.party}</strong> ~₹{recurringMatch.amount.toLocaleString("en-IN")} ({recurringMatch.category}).
                </p>
                {!amount && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 text-xs"
                    onClick={() => {
                      setAmount(String(recurringMatch.amount));
                      setCategory(recurringMatch.category);
                    }}
                  >
                    Auto-fill ₹{recurringMatch.amount.toLocaleString("en-IN")}
                  </Button>
                )}
              </div>
            )}

            {/* Grant auto-detection notice */}
            {detectedGrant && direction === "out" && (
              <div className="rounded-lg border border-primary/20 bg-primary/5 p-3 space-y-2">
                <div className="flex items-center gap-2">
                  <Target className="h-4 w-4 text-primary" />
                  <span className="text-xs font-medium">Grant Linked: {detectedGrant.grantName}</span>
                </div>
                {detectedGrant.trancheName && (
                  <p className="text-[11px] text-muted-foreground">
                    Active tranche: {detectedGrant.trancheName}
                  </p>
                )}
                <div className="flex items-center gap-2">
                  <Label className="text-[11px]">Link to tranche:</Label>
                  <Select value={grantLinkMode} onValueChange={v => setGrantLinkMode(v as "auto" | "none")}>
                    <SelectTrigger className="h-7 text-xs w-[120px]">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="auto">Auto (current)</SelectItem>
                      <SelectItem value="none">Don't link</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {!isEditing && (
              <div className="space-y-2">
                <Label>Attach receipt (optional)</Label>
                <Input type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
              </div>
            )}
            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Saving…" : isEditing ? "Update" : "Save"}
            </Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
