import { useState, useEffect, useCallback, lazy, Suspense } from "react";
import { PageSkeleton } from "@/components/shared/PageSkeleton";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import { useAuth } from "@/lib/auth";
import { usePermissions } from "@/lib/permissions";
import PageHeader from "@/components/shared/PageHeader";
import MoneyStatCards from "@/components/money/MoneyStatCards";
import SmartAlerts from "@/components/money/SmartAlerts";
import ActivityFeed, { type FeedItem } from "@/components/money/ActivityFeed";
import RecordMoneyDialog, { type RecordFormData } from "@/components/money/RecordMoneyDialog";
import ScreenshotImport from "@/components/finance/ScreenshotImport";
import BankStatementUpload from "@/components/finance/BankStatementUpload";
import GrantUtilizationSummary from "@/components/money/GrantUtilizationSummary";
import RecurringExpenseScanner from "@/components/finance/RecurringExpenseScanner";
import BulkImportDialog from "@/components/shared/BulkImportDialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Settings2, ArrowLeft } from "lucide-react";
import { totalDepreciationForAssets } from "@/lib/depreciation";
import type { ContactSummary, ProjectSummary, BankAccountSummary, BankAccountDisplay, ExpenseWithJoins, InvoiceWithJoins } from "@/types/domain";

const Finance = lazy(() => import("./Finance"));
const Reconciliation = lazy(() => import("./Reconciliation"));
const TDSTracker = lazy(() => import("./TDSTracker"));
const Assets = lazy(() => import("./Assets"));
const Vendors = lazy(() => import("./Vendors"));
const Procurement = lazy(() => import("./Procurement"));
const Sales = lazy(() => import("./Sales"));

const Loading = () => <PageSkeleton />;

type AdvancedView = "banking" | "reconciliation" | "tds" | "assets" | "vendors" | "procurement" | "sales" | null;

const ADVANCED_VIEWS: { value: AdvancedView; label: string }[] = [
  { value: "sales", label: "Earn (Sales & Invoices)" },
  { value: "procurement", label: "Procurement & POs" },
  { value: "vendors", label: "Vendors" },
  { value: "banking", label: "Banking & Reconciliation" },
  { value: "tds", label: "TDS & Compliance" },
  { value: "assets", label: "Assets" },
];

interface PayslipRow {
  id: string;
  gross: number;
  net_pay: number;
  project_id: string | null;
}

interface AssetRow {
  id: string;
  purchase_value: number | null;
  purchase_date: string | null;
  useful_life_years: number | null;
  salvage_value: number | null;
}

export default function MoneyPage() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { role } = usePermissions();
  const [searchParams, setSearchParams] = useSearchParams();
  const viewParam = searchParams.get("view") as AdvancedView;
  const [advancedView, setAdvancedView] = useState<AdvancedView>(viewParam);

  // Project scope
  const [scopeProjectId, setScopeProjectId] = useState<string>("overall");

  // Data
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [contacts, setContacts] = useState<ContactSummary[]>([]);
  const [expenses, setExpenses] = useState<ExpenseWithJoins[]>([]);
  const [invoices, setInvoices] = useState<InvoiceWithJoins[]>([]);
  const [bankAccounts, setBankAccounts] = useState<BankAccountDisplay[]>([]);
  const [bankBalance, setBankBalance] = useState(0);
  const [payslips, setPayslips] = useState<PayslipRow[]>([]);
  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [editData, setEditData] = useState<RecordFormData | null>(null);

  const fetchAll = useCallback(async () => {
    if (!company) return;
    const [prj, con, exp, inv, ba, ps, ast] = await Promise.all([
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("contacts").select("id, name, type").eq("company_id", company.id),
      supabase.from("expenses").select("id, expense_date, description, amount, paid_amount, status, is_voided, is_deleted, purpose_note, project_id, vendor_id, project:projects(name), vendor:contacts(name)").eq("company_id", company.id).eq("is_deleted", false).eq("is_voided", false).order("expense_date", { ascending: false }).limit(200),
      supabase.from("invoices").select("id, invoice_date, invoice_number, total_amount, paid_amount, status, due_date, customer_id, customer:contacts(name)").eq("company_id", company.id).order("invoice_date", { ascending: false }).limit(200),
      supabase.from("bank_accounts").select("id, account_name, bank_name, account_number, current_balance").eq("company_id", company.id),
      supabase.from("payslips").select("id, gross, net_pay, project_id").eq("company_id", company.id),
      supabase.from("assets").select("id, purchase_value, purchase_date, useful_life_years, salvage_value").eq("company_id", company.id),
    ]);
    setProjects((prj.data ?? []) as ProjectSummary[]);
    setContacts((con.data ?? []) as ContactSummary[]);
    setExpenses((exp.data ?? []) as ExpenseWithJoins[]);
    setInvoices((inv.data ?? []) as InvoiceWithJoins[]);
    const accts = (ba.data ?? []) as BankAccountDisplay[];
    setBankAccounts(accts);
    setBankBalance(accts.reduce((s, a) => s + Number(a.current_balance || 0), 0));
    setPayslips((ps.data ?? []) as PayslipRow[]);
    setAssets((ast.data ?? []) as AssetRow[]);
    setLoading(false);
  }, [company]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // Sync URL param
  useEffect(() => {
    if (viewParam && viewParam !== advancedView) setAdvancedView(viewParam);
  }, [viewParam]);

  const openAdvanced = (v: AdvancedView) => {
    setAdvancedView(v);
    if (v) setSearchParams({ view: v });
    else setSearchParams({});
  };

  // Handle edit from activity feed
  const handleEdit = (item: FeedItem) => {
    setEditData({
      direction: item.direction,
      amount: String(item.amount),
      party: item.party || "",
      contactId: item.contactId || "",
      date: item.date,
      description: item.description,
      category: item.category || "Other",
      projectId: item.projectId || "",
      entityId: item.rawId,
      entityType: item.type as "expense" | "invoice",
    });
  };

  // Scope-filtered data
  const isScoped = scopeProjectId !== "overall";
  const scopedExpenses = isScoped
    ? expenses.filter(e => e.project_id === scopeProjectId)
    : expenses;
  const scopedInvoices = isScoped
    ? invoices.filter(i => "project_id" in i && i.project_id === scopeProjectId)
    : invoices;

  // Build feed items from scoped data
  const feedItems: FeedItem[] = [
    ...scopedExpenses.map((e): FeedItem => ({
      id: `exp-${e.id}`,
      rawId: e.id,
      date: e.expense_date || "",
      description: e.description || "",
      amount: Number(e.amount || 0),
      direction: "out",
      type: "expense",
      status: e.status || "draft",
      needsAction: e.status === "draft" || (e.status === "approved" && Number(e.paid_amount || 0) < Number(e.amount || 0)),
      party: e.vendor?.name,
      project: e.project?.name,
      projectId: e.project_id || "",
      contactId: e.vendor_id || "",
      category: e.purpose_note || "Other",
    })),
    ...scopedInvoices.map((i): FeedItem => ({
      id: `inv-${i.id}`,
      rawId: i.id,
      date: i.invoice_date || "",
      description: i.invoice_number || "Invoice",
      amount: Number(i.total_amount || 0),
      direction: "in",
      type: "invoice",
      status: i.status || "unpaid",
      needsAction: (i.status === "unpaid" || i.status === "partial") && !!i.due_date && i.due_date < new Date().toISOString().split("T")[0],
      party: i.customer?.name,
      contactId: i.customer_id || "",
      category: "Other",
    })),
  ].sort((a, b) => (b.date || "").localeCompare(a.date || ""));

  // Compute stats from scoped data
  const totalRevenue = scopedInvoices.reduce((s, i) => s + Number(i.total_amount || 0), 0);
  const totalExpensesAmt = scopedExpenses.reduce((s, e) => s + Number(e.amount || 0), 0);
  const scopedPayroll = isScoped
    ? payslips.filter(p => p.project_id === scopeProjectId)
    : payslips;
  const totalPayroll = scopedPayroll.reduce((s, p) => s + Number(p.gross || 0), 0);
  const totalDepreciation = totalDepreciationForAssets(assets);
  const totalCashIn = scopedInvoices.reduce((s, i) => s + Number(i.paid_amount || 0), 0);
  const totalCashOut = scopedExpenses.reduce((s, e) => s + Number(e.paid_amount || 0), 0) +
    scopedPayroll.reduce((s, p) => s + Number(p.net_pay || 0), 0);
  const pendingPayables = scopedExpenses.filter(e => Number(e.paid_amount || 0) < Number(e.amount || 0));
  const pendingAmount = pendingPayables.reduce((s, e) => s + (Number(e.amount || 0) - Number(e.paid_amount || 0)), 0);
  const missingReceipts = scopedExpenses.filter(e => e.status === "approved" && Number(e.amount || 0) > 5000).length;

  const isAdvanced = role === "admin" || role === "founder" || role === "finance";

  const scopeLabel = isScoped
    ? projects.find(p => p.id === scopeProjectId)?.name || "Project"
    : "Overall";

  if (advancedView) {
    return (
      <div className="animate-fade-in">
        <div className="flex items-center gap-2 mb-4">
          <Button variant="ghost" size="sm" onClick={() => openAdvanced(null)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Back to Money
          </Button>
          <span className="text-sm text-muted-foreground">
            {ADVANCED_VIEWS.find(v => v.value === advancedView)?.label}
          </span>
        </div>
        <Suspense fallback={<Loading />}>
          {advancedView === "procurement" && <Procurement />}
          {advancedView === "vendors" && <Vendors />}
          {advancedView === "banking" && <><Finance /><div className="mt-6"><Reconciliation /></div></>}
          {advancedView === "tds" && <TDSTracker />}
          {advancedView === "assets" && <Assets />}
          {advancedView === "sales" && <Sales />}
        </Suspense>
      </div>
    );
  }

  return (
    <div className="animate-fade-in space-y-6">
      <PageHeader
        title="Money"
        description={isScoped ? `Viewing: ${scopeLabel}` : "Everything about your finances in one place"}
        actions={
          <div className="flex flex-wrap gap-2 items-center">
            {projects.length > 0 && (
              <Select value={scopeProjectId} onValueChange={setScopeProjectId}>
                <SelectTrigger className="w-[180px] h-9 text-xs">
                  <SelectValue placeholder="Overall" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="overall">Overall</SelectItem>
                  {projects.map(p => (
                    <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            <BankStatementUpload bankAccounts={bankAccounts} onComplete={fetchAll} />
            <ScreenshotImport onComplete={fetchAll} />
            <BulkImportDialog type="expenses" onComplete={fetchAll} />
            <RecordMoneyDialog
              projects={projects}
              contacts={contacts}
              onComplete={fetchAll}
              editData={editData}
              onEditClear={() => setEditData(null)}
              defaultProjectId={isScoped ? scopeProjectId : undefined}
            />
            {isAdvanced && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Settings2 className="h-4 w-4 mr-1.5" /> Advanced
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  {ADVANCED_VIEWS.map((v) => (
                    <DropdownMenuItem key={v.value} onClick={() => openAdvanced(v.value)}>
                      {v.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        }
      />

      <MoneyStatCards
        cashBalance={isScoped ? 0 : bankBalance}
        netPnl={totalRevenue - totalExpensesAmt - totalPayroll - totalDepreciation}
        netCashflowIn={totalCashIn}
        netCashflowOut={totalCashOut}
        pendingAmount={pendingAmount}
        pendingCount={pendingPayables.length}
      />

      {company && (
        <GrantUtilizationSummary
          companyId={company.id}
          projectId={isScoped ? scopeProjectId : undefined}
        />
      )}

      <SmartAlerts
        bankConnected={bankAccounts.length > 0}
        missingReceiptsCount={missingReceipts}
        overdueComplianceCount={0}
        pendingTdsCount={0}
      />

      <RecurringExpenseScanner />

      <div>
        <h3 className="text-xs font-semibold tracking-wider uppercase text-muted-foreground mb-3">
          Activity
        </h3>
        <ActivityFeed items={feedItems} loading={loading} onEdit={handleEdit} />
      </div>
    </div>
  );
}
