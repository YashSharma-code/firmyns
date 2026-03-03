import type { Database } from "@/integrations/supabase/types";
import type { LucideIcon } from "lucide-react";

// ──── Base row types from Supabase ────
export type Company = Database["public"]["Tables"]["companies"]["Row"];
export type CompanyInsert = Database["public"]["Tables"]["companies"]["Insert"];
export type CompanyUpdate = Database["public"]["Tables"]["companies"]["Update"];

export type Employee = Database["public"]["Tables"]["employees"]["Row"];
export type EmployeeInsert = Database["public"]["Tables"]["employees"]["Insert"];
export type EmployeeUpdate = Database["public"]["Tables"]["employees"]["Update"];

export type Expense = Database["public"]["Tables"]["expenses"]["Row"];
export type Invoice = Database["public"]["Tables"]["invoices"]["Row"];
export type Contact = Database["public"]["Tables"]["contacts"]["Row"];
export type Project = Database["public"]["Tables"]["projects"]["Row"];
export type BankAccount = Database["public"]["Tables"]["bank_accounts"]["Row"];
export type BankTransaction = Database["public"]["Tables"]["bank_transactions"]["Row"];
export type ComplianceItem = Database["public"]["Tables"]["compliance_items"]["Row"];
export type CapTableEntry = Database["public"]["Tables"]["cap_table_entries"]["Row"];
export type Document = Database["public"]["Tables"]["documents"]["Row"];
export type BoardMeeting = Database["public"]["Tables"]["board_meetings"]["Row"];
export type CSRGrant = Database["public"]["Tables"]["csr_grants"]["Row"];
export type CSRTranche = Database["public"]["Tables"]["csr_tranches"]["Row"];
export type CSRBudgetHead = Database["public"]["Tables"]["csr_budget_heads"]["Row"];
export type Asset = Database["public"]["Tables"]["assets"]["Row"];
export type ContractRegister = Database["public"]["Tables"]["contracts_register"]["Row"];
export type ConvertibleInstrument = Database["public"]["Tables"]["convertible_instruments"]["Row"];
export type DecisionLog = Database["public"]["Tables"]["decision_log"]["Row"];
export type CompanyUser = Database["public"]["Tables"]["company_users"]["Row"];
export type EquityEvent = Database["public"]["Tables"]["equity_events"]["Row"];
export type CompanyProfile = Database["public"]["Tables"]["company_profiles"]["Row"];
export type ChartOfAccount = Database["public"]["Tables"]["chart_of_accounts"]["Row"];
export type AuditLogEntry = Database["public"]["Tables"]["audit_log"]["Row"];

// ──── Payroll types ────
export type PayrollRun = Database["public"]["Tables"]["payroll_runs"]["Row"];
export type Payslip = Database["public"]["Tables"]["payslips"]["Row"];

// ──── Payment types ────
export type ExpensePayment = Database["public"]["Tables"]["expense_payments"]["Row"];
export type InvoicePayment = Database["public"]["Tables"]["invoice_payments"]["Row"];

// ──── Join / enriched types used in pages ────
export interface ExpenseWithJoins extends Expense {
  project?: { name: string } | null;
  vendor?: { name: string } | null;
}

export interface InvoiceWithJoins extends Invoice {
  customer?: { name: string } | null;
}

export interface PayslipWithJoins extends Payslip {
  employee?: { name: string } | null;
  project?: { name: string } | null;
}

export interface AssetWithProject extends Asset {
  project?: { name: string } | null;
}

export interface SkillProgramParticipantWithJoins {
  id: string;
  program_id: string;
  employee_id: string;
  pre_assessment_score: number | null;
  post_assessment_score: number | null;
  completion_status: string;
  certificate_path: string | null;
  created_at: string;
  employee?: { name: string } | null;
}

export interface SkillProgramWithJoins {
  id: string;
  company_id: string;
  program_name: string;
  description: string | null;
  project_id: string | null;
  start_date: string | null;
  end_date: string | null;
  trainer_name: string | null;
  training_provider: string | null;
  budget_allocated: number;
  status: string;
  created_at: string;
  updated_at: string;
  participants?: SkillProgramParticipantWithJoins[];
}

// ──── Contact subset used in selectors ────
export interface ContactSummary {
  id: string;
  name: string;
  type: string;
}

// ──── Project subset used in selectors ────
export interface ProjectSummary {
  id: string;
  name: string;
}

// ──── Bank account subset ────
export interface BankAccountSummary {
  id: string;
  account_name: string;
  current_balance: number;
}

// ──── Bank account with display fields ────
export interface BankAccountDisplay {
  id: string;
  account_name: string;
  bank_name: string | null;
  account_number: string | null;
  current_balance?: number;
}

// ──── Reconciliation types ────
export interface ScoredPayment extends ExpensePayment {
  expense?: { description: string; amount: number; vendor_id: string | null } | null;
  _score: number;
}

export interface ScoredExpense {
  id: string;
  description: string | null;
  amount: number;
  paid_amount: number | null;
  expense_date: string;
  status: string;
  vendor_id: string | null;
  _score: number;
}

// ──── SuperAdmin types ────
export interface IncubationProgram {
  id: string;
  name: string;
  organization_name: string;
  program_type: string;
  status: string;
  description: string | null;
  created_at: string;
  managed_by_user_id: string | null;
}

export interface PolicyVersion {
  id: string;
  policy_type: string;
  version: string;
  title: string;
  content: string;
  is_current: boolean;
  created_at: string;
}

export interface PlatformSetting {
  key: string;
  value: string;
  description: string | null;
  updated_by: string | null;
  updated_at: string;
}

// ──── Payment acknowledgement ────
export interface PaymentAcknowledgement {
  id: string;
  company_id: string;
  vendor_id: string;
  invoice_number: string | null;
  invoice_date: string | null;
  po_reference: string | null;
  payment_amount: number;
  payment_date: string;
  payment_mode: string | null;
  bank_reference: string | null;
  status: string;
  confirmation_token: string | null;
  confirmation_deadline: string | null;
  confirmed_at: string | null;
  confirmed_by_name: string | null;
  alert_days: number | null;
  created_at: string;
}

// ──── Vendor summary for lookup ────
export interface VendorLookup {
  id: string;
  name: string;
  gstin: string | null;
}

// ──── Action panel ────
export interface PendingAction {
  label: string;
  count: number;
  href: string;
  icon: LucideIcon;
  severity: "error" | "warning" | "info";
  timeEstimate?: string;
  priority?: "high" | "medium" | "low";
}

// ──── Items (inventory) ────
export interface InventoryItem {
  id: string;
  company_id: string;
  name: string;
  sku: string | null;
  hsn_sac: string | null;
  uom: string | null;
  created_at: string;
}

// ──── Reimbursement ────
export interface Reimbursement {
  id: string;
  company_id: string;
  paid_by_name: string;
  paid_by_user_id: string | null;
  expense_date: string;
  amount: number;
  expense_type: string;
  description: string | null;
  project_id: string | null;
  status: string;
  reimbursed_date: string | null;
  created_at: string;
}

// ──── Grant detail types ────
export interface EligibilityGap {
  title: string;
  description: string;
  type: string;
  priority: string;
  action_label?: string;
  time_estimate?: string;
}

// ──── Generic error helper ────
export function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return "An unexpected error occurred";
}
