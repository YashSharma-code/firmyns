import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCompany } from "@/lib/company-context";
import type { Employee, PayrollRun, PayslipWithJoins, ProjectSummary, SkillProgramWithJoins } from "@/types/domain";
import { useRefetchOnFocus } from "@/hooks/use-refetch-on-focus";
import { useAuth } from "@/lib/auth";
import PageHeader from "@/components/shared/PageHeader";
import ActionPageHint from "@/components/shared/ActionPageHint";
import RequiredFieldLabel from "@/components/shared/RequiredFieldLabel";
import StatCard from "@/components/shared/StatCard";
import EmptyState from "@/components/shared/EmptyState";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Users, Plus, IndianRupee, Calculator, FileText, Play, Download, Pencil, Wallet, AlertTriangle, GraduationCap, UserCheck, UserX, Building2, Trash2, TrendingUp, Shield, UserCog } from "lucide-react";
import { useSearchParams } from "react-router-dom";
import { lazy, Suspense } from "react";
import { useToast } from "@/hooks/use-toast";
import { generatePayslipPDF } from "@/lib/pdf-generator";
import { calculateMonthlyDeductions } from "@/lib/indian-tax-engine";
import { downloadECR, generateESIChallanPDF, generatePFChallanPDF } from "@/lib/statutory-challans";
import ReimbursementsInline from "@/components/payroll/ReimbursementsInline";
import SkillDevelopmentTab from "@/components/payroll/SkillDevelopmentTab";
import SalaryRevisionTab from "@/components/payroll/SalaryRevisionTab";
import PayrollPrepBanner from "@/components/payroll/PayrollPrepBanner";
import { Textarea } from "@/components/ui/textarea";

const OrgStructureTab = lazy(() => import("@/components/team/OrgStructureTab"));
const FounderProfileForm = lazy(() => import("@/components/team/FounderProfileForm"));
const TAB_FALLBACK = <div className="py-8 text-center text-muted-foreground">Loading...</div>;

export default function Payroll() {
  const { company } = useCompany();
  const { user } = useAuth();
  const { toast } = useToast();
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [payrollRuns, setPayrollRuns] = useState<PayrollRun[]>([]);
  const [payslips, setPayslips] = useState<PayslipWithJoins[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [empOpen, setEmpOpen] = useState(false);
  const [runOpen, setRunOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);
  const [skillPrograms, setSkillPrograms] = useState<SkillProgramWithJoins[]>([]);
  const [skillOpen, setSkillOpen] = useState(false);
  const [skillForm, setSkillForm] = useState({ program_name: "", description: "", project_id: "", start_date: "", end_date: "", trainer_name: "", training_provider: "", budget_allocated: "", status: "planned" });
  const [participantOpen, setParticipantOpen] = useState<string | null>(null);
  const [participantForm, setParticipantForm] = useState({ employee_id: "", pre_assessment_score: "", post_assessment_score: "" });

  const emptyForm = {
    name: "", email: "", employee_code: "", designation: "", department: "",
    monthly_salary: "", basic_salary: "", hra: "", special_allowance: "",
    pan: "", phone: "", join_date: "", primary_project_id: "",
    pf_enabled: false, esi_enabled: false, professional_tax: "", tds_rate: "",
    employment_type: "full_time", employment_category: "direct",
    bank_account: "", ifsc: "", account_holder_name: "", bank_name: "", bank_branch: "", upi_id: "",
  };
  const [form, setForm] = useState(emptyForm);
  const [runMonth, setRunMonth] = useState("");

  const fetchAll = async () => {
    if (!company) return;
    const [emp, pr, ps, prj, sk] = await Promise.all([
      supabase.from("employees").select("*").eq("company_id", company.id).order("name"),
      supabase.from("payroll_runs").select("*").eq("company_id", company.id).order("payroll_month", { ascending: false }),
      supabase.from("payslips").select("*, employee:employees(name), project:projects(name)").eq("company_id", company.id).order("created_at", { ascending: false }),
      supabase.from("projects").select("id, name").eq("company_id", company.id),
      supabase.from("skill_development_programs").select("*, participants:skill_program_participants(*, employee:employees(name))").eq("company_id", company.id).order("created_at", { ascending: false }),
    ]);
    setEmployees((emp.data ?? []) as Employee[]);
    setPayrollRuns((pr.data ?? []) as PayrollRun[]);
    setPayslips((ps.data ?? []) as PayslipWithJoins[]);
    setProjects((prj.data ?? []) as ProjectSummary[]);
    setSkillPrograms((sk.data ?? []) as SkillProgramWithJoins[]);
  };

  useEffect(() => { fetchAll(); }, [company]);
  useRefetchOnFocus(fetchAll);

  const handleCreateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!company) return;
    const monthly = Number(form.monthly_salary) || 0;
    const basic = Number(form.basic_salary) || Math.round(monthly * 0.5);
    const hra = Number(form.hra) || Math.round(monthly * 0.2);
    const special = Number(form.special_allowance) || monthly - basic - hra;

    const { error } = await supabase.from("employees").insert({
      company_id: company.id,
      name: form.name,
      email: form.email || null,
      employee_code: form.employee_code || null,
      designation: form.designation || null,
      department: form.department || null,
      monthly_salary: monthly,
      basic_salary: basic,
      hra: hra,
      special_allowance: special,
      pan: form.pan || null,
      phone: form.phone || null,
      join_date: form.join_date || null,
      primary_project_id: form.primary_project_id || null,
      pf_enabled: form.pf_enabled,
      esi_enabled: form.esi_enabled,
      professional_tax: Number(form.professional_tax) || 0,
      tds_rate: Number(form.tds_rate) || 0,
      employment_type: form.employment_type,
      employment_category: form.employment_category,
      bank_account: form.bank_account || null,
      ifsc: form.ifsc || null,
      account_holder_name: form.account_holder_name || null,
      bank_name: form.bank_name || null,
      bank_branch: form.bank_branch || null,
      upi_id: form.upi_id || null,
    });
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Employee added" });
    setForm(emptyForm);
    setEmpOpen(false);
    fetchAll();
  };

  const openEdit = (emp: any) => {
    setEditingEmployee(emp);
    setForm({
      name: emp.name || "", email: emp.email || "", employee_code: emp.employee_code || "",
      designation: emp.designation || "", department: emp.department || "",
      monthly_salary: String(emp.monthly_salary || ""), basic_salary: String(emp.basic_salary || ""),
      hra: String(emp.hra || ""), special_allowance: String(emp.special_allowance || ""),
      pan: emp.pan || "", phone: emp.phone || "", join_date: emp.join_date || "",
      primary_project_id: emp.primary_project_id || "",
      pf_enabled: emp.pf_enabled || false, esi_enabled: emp.esi_enabled || false,
      professional_tax: String(emp.professional_tax || ""), tds_rate: String(emp.tds_rate || ""),
      employment_type: emp.employment_type || "full_time",
      employment_category: emp.employment_category || "direct",
      bank_account: emp.bank_account || "", ifsc: emp.ifsc || "",
      account_holder_name: emp.account_holder_name || "", bank_name: emp.bank_name || "",
      bank_branch: emp.bank_branch || "", upi_id: emp.upi_id || "",
    });
    setEditOpen(true);
  };

  const handleUpdateEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEmployee) return;
    const monthly = Number(form.monthly_salary) || 0;
    const basic = Number(form.basic_salary) || Math.round(monthly * 0.5);
    const hra = Number(form.hra) || Math.round(monthly * 0.2);
    const special = Number(form.special_allowance) || monthly - basic - hra;

    const { error } = await supabase.from("employees").update({
      name: form.name,
      email: form.email || null,
      employee_code: form.employee_code || null,
      designation: form.designation || null,
      department: form.department || null,
      monthly_salary: monthly,
      basic_salary: basic,
      hra: hra,
      special_allowance: special,
      pan: form.pan || null,
      phone: form.phone || null,
      join_date: form.join_date || null,
      primary_project_id: form.primary_project_id || null,
      pf_enabled: form.pf_enabled,
      esi_enabled: form.esi_enabled,
      professional_tax: Number(form.professional_tax) || 0,
      tds_rate: Number(form.tds_rate) || 0,
      employment_type: form.employment_type,
      employment_category: form.employment_category,
      bank_account: form.bank_account || null,
      ifsc: form.ifsc || null,
      account_holder_name: form.account_holder_name || null,
      bank_name: form.bank_name || null,
      bank_branch: form.bank_branch || null,
      upi_id: form.upi_id || null,
    }).eq("id", editingEmployee.id);
    if (error) { toast({ title: "Error", description: error.message, variant: "destructive" }); return; }
    toast({ title: "Employee updated" });
    setForm(emptyForm);
    setEditOpen(false);
    setEditingEmployee(null);
    fetchAll();
  };

  const handleRunPayroll = async () => {
    if (!company || !user || !runMonth) return;
    // Create payroll run
    const { data: run, error: runErr } = await supabase.from("payroll_runs").insert({
      company_id: company.id,
      payroll_month: runMonth + "-01",
      created_by: user.id,
      status: "draft",
    }).select().single();
    if (runErr || !run) { toast({ title: "Error", description: runErr?.message, variant: "destructive" }); return; }

    // Generate payslips for active employees
    const activeEmps = employees.filter(e => e.status === "active");
    const slips = activeEmps.map(emp => {
      const gross = Number(emp.monthly_salary) || 0;
      const basic = Number(emp.basic_salary) || Math.round(gross * 0.5);
      const hra = Number(emp.hra) || Math.round(gross * 0.2);
      const deductions = calculateMonthlyDeductions({
        monthlyGross: gross,
        basicMonthly: basic,
        hraMonthly: hra,
        pfEnabled: !!emp.pf_enabled,
        esiEnabled: !!emp.esi_enabled,
        state: company?.registration_state || undefined,
        manualTdsRate: Number(emp.tds_rate) > 0 ? Number(emp.tds_rate) : undefined,
      });
      return {
        company_id: company.id,
        payroll_run_id: run.id,
        employee_id: emp.id,
        project_id: emp.primary_project_id || projects[0]?.id,
        gross,
        deductions: deductions.totalEmployeeDeductions,
        net_pay: deductions.netPay,
      };
    }).filter(s => s.project_id);

    if (slips.length > 0) {
      const { error: slipErr } = await supabase.from("payslips").insert(slips);
      if (slipErr) { toast({ title: "Error creating payslips", description: slipErr.message, variant: "destructive" }); return; }
    }

    toast({ title: `Payroll run created with ${slips.length} payslips` });
    setRunMonth("");
    setRunOpen(false);
    fetchAll();
  };

  const finalizeRun = async (id: string) => {
    const run = payrollRuns.find(r => r.id === id);
    await supabase.from("payroll_runs").update({ status: "finalized", finalized_at: new Date().toISOString(), finalized_by: user?.id }).eq("id", id);

    // Auto-seed compliance reminders for PF/ESI deposit
    if (company && run) {
      const monthDate = new Date(run.payroll_month);
      const nextMonth15 = new Date(monthDate.getFullYear(), monthDate.getMonth() + 1, 15);
      const monthLabel = monthDate.toLocaleString("en-IN", { month: "short", year: "numeric" });

      const hasPfEmps = employees.some(e => e.status === "active" && e.pf_enabled);
      const hasEsiEmps = employees.some(e => e.status === "active" && e.esi_enabled && Number(e.monthly_salary) <= 21000);

      const complianceItems = [];
      if (hasPfEmps) {
        complianceItems.push({
          company_id: company.id,
          category: "payroll",
          name: `PF Deposit - ${monthLabel}`,
          due_date: nextMonth15.toISOString().split("T")[0],
          status: "pending",
          frequency: "monthly",
          notes: "Upload ECR on EPFO portal and make challan payment",
          penalty_note: "Late deposit: 5-25% p.a. damages under Section 14B of EPF Act",
        });
      }
      if (hasEsiEmps) {
        complianceItems.push({
          company_id: company.id,
          category: "payroll",
          name: `ESI Deposit - ${monthLabel}`,
          due_date: nextMonth15.toISOString().split("T")[0],
          status: "pending",
          frequency: "monthly",
          notes: "Pay ESI contribution through ESIC portal",
          penalty_note: "Late payment: 12% p.a. interest + damages under Section 85(B)",
        });
      }
      if (complianceItems.length > 0) {
        await supabase.from("compliance_items").insert(complianceItems);
      }
    }

    toast({ title: "Payroll finalized", description: "PF/ESI deposit reminders added to compliance calendar." });
    fetchAll();
  };

  const fmt = (n: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);
  const totalMonthlyCost = employees.filter(e => e.status === "active").reduce((s, e) => s + Number(e.monthly_salary || 0), 0);
  const totalNetPaid = payslips.reduce((s, p) => s + Number(p.net_pay || 0), 0);

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Payroll & HR"
        description="Employee master, salary structure, payroll runs, PF/ESI/TDS"
        pageType="action"
        actions={
          <div className="flex gap-2">
            <Dialog open={runOpen} onOpenChange={setRunOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline"><Play className="mr-1.5 h-4 w-4" /> Run Payroll</Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>Run Payroll</DialogTitle></DialogHeader>
                <div className="space-y-4 pt-2">
                  <div className="space-y-2">
                    <Label>Payroll Month</Label>
                    <Input type="month" value={runMonth} onChange={e => setRunMonth(e.target.value)} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    This will generate payslips for {employees.filter(e => e.status === "active").length} active employees with automatic PF, ESI, PT, and TDS deductions.
                  </p>
                  {/* Preview before confirming */}
                  {runMonth && employees.filter(e => e.status === "active").length > 0 && (
                    <Card>
                      <CardHeader className="pb-2"><CardTitle className="text-sm">Payroll Preview</CardTitle></CardHeader>
                      <CardContent>
                        <Table>
                          <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Project</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">Deductions</TableHead><TableHead className="text-right">Net</TableHead><TableHead className="text-right">Regime</TableHead></TableRow></TableHeader>
                          <TableBody>
                            {employees.filter(e => e.status === "active").map(emp => {
                              const gross = Number(emp.monthly_salary) || 0;
                              const basic = Number(emp.basic_salary) || Math.round(gross * 0.5);
                              const hra = Number(emp.hra) || Math.round(gross * 0.2);
                              const ded = calculateMonthlyDeductions({
                                monthlyGross: gross,
                                basicMonthly: basic,
                                hraMonthly: hra,
                                pfEnabled: !!emp.pf_enabled,
                                esiEnabled: !!emp.esi_enabled,
                                state: company?.registration_state || undefined,
                                manualTdsRate: Number(emp.tds_rate) > 0 ? Number(emp.tds_rate) : undefined,
                              });
                              const proj = projects.find(p => p.id === emp.primary_project_id);
                              return (
                                <TableRow key={emp.id}>
                                  <TableCell className="text-sm font-medium">{emp.name}</TableCell>
                                  <TableCell className="text-xs text-muted-foreground">{proj?.name || "—"}</TableCell>
                                  <TableCell className="text-right font-mono text-xs">{fmt(gross)}</TableCell>
                                  <TableCell className="text-right font-mono text-xs text-destructive">{fmt(ded.totalEmployeeDeductions)}</TableCell>
                                  <TableCell className="text-right font-mono text-xs font-semibold">{fmt(ded.netPay)}</TableCell>
                                  <TableCell className="text-right text-[10px] text-muted-foreground">
                                    {ded.taxResult.recommendedRegime === "old" ? "Old regime" : "New regime"}
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                            <TableRow className="bg-muted/30">
                              <TableCell colSpan={2} className="font-semibold text-sm">Total</TableCell>
                              <TableCell className="text-right font-mono font-semibold">{fmt(employees.filter(e => e.status === "active").reduce((s, e) => s + (Number(e.monthly_salary) || 0), 0))}</TableCell>
                              <TableCell />
                              <TableCell />
                            </TableRow>
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>
                  )}
                  <Button onClick={handleRunPayroll} className="w-full" disabled={!runMonth}>Confirm & Generate Payslips</Button>
                </div>
              </DialogContent>
            </Dialog>
            <Dialog open={empOpen} onOpenChange={setEmpOpen}>
              <DialogTrigger asChild>
                <Button size="sm"><Plus className="mr-1.5 h-4 w-4" /> Add Employee</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>Add Employee</DialogTitle></DialogHeader>
                <form onSubmit={handleCreateEmployee} className="space-y-4 pt-2">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
                    <div className="space-y-2"><Label>Code</Label><Input value={form.employee_code} onChange={e => setForm(f => ({ ...f, employee_code: e.target.value }))} placeholder="EMP-001" /></div>
                    <div className="space-y-2"><Label>Join Date</Label><Input type="date" value={form.join_date} onChange={e => setForm(f => ({ ...f, join_date: e.target.value }))} /></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>PAN</Label><Input value={form.pan} onChange={e => setForm(f => ({ ...f, pan: e.target.value }))} placeholder="ABCDE1234F" /></div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>Designation</Label><Input value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} /></div>
                    <div className="space-y-2"><Label>Department</Label><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
                    <div className="space-y-2">
                      <Label>Employment Type</Label>
                      <Select value={form.employment_type} onValueChange={v => setForm(f => ({ ...f, employment_type: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="full_time">Full-Time</SelectItem>
                          <SelectItem value="part_time">Part-Time</SelectItem>
                          <SelectItem value="consultant">Consultant</SelectItem>
                          <SelectItem value="temporary">Temporary</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <Label>Project</Label>
                      <Select value={form.primary_project_id} onValueChange={v => setForm(f => ({ ...f, primary_project_id: v }))}>
                        <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                        <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Employment Category</Label>
                      <Select value={form.employment_category} onValueChange={v => setForm(f => ({ ...f, employment_category: v }))}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="direct">Direct</SelectItem>
                          <SelectItem value="contractor">Contractor / Consultant</SelectItem>
                          <SelectItem value="outsourced">Outsourced / Agency</SelectItem>
                          <SelectItem value="intern">Intern</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Salary Structure</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="space-y-2"><Label>CTC / Month (₹)</Label><Input type="number" value={form.monthly_salary} onChange={e => setForm(f => ({ ...f, monthly_salary: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>Basic (₹)</Label><Input type="number" value={form.basic_salary} onChange={e => setForm(f => ({ ...f, basic_salary: e.target.value }))} placeholder="50% of CTC" /></div>
                        <div className="space-y-2"><Label>HRA (₹)</Label><Input type="number" value={form.hra} onChange={e => setForm(f => ({ ...f, hra: e.target.value }))} placeholder="20% of CTC" /></div>
                        <div className="space-y-2"><Label>Special Allow. (₹)</Label><Input type="number" value={form.special_allowance} onChange={e => setForm(f => ({ ...f, special_allowance: e.target.value }))} placeholder="Remaining" /></div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Compliance & Deductions</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={form.pf_enabled} onChange={e => setForm(f => ({ ...f, pf_enabled: e.target.checked }))} className="h-4 w-4" />
                          <Label>PF Enabled</Label>
                        </div>
                        <div className="flex items-center gap-2">
                          <input type="checkbox" checked={form.esi_enabled} onChange={e => setForm(f => ({ ...f, esi_enabled: e.target.checked }))} className="h-4 w-4" />
                          <Label>ESI Enabled</Label>
                        </div>
                        <div className="space-y-2"><Label>Prof. Tax (₹/mo)</Label><Input type="number" value={form.professional_tax} onChange={e => setForm(f => ({ ...f, professional_tax: e.target.value }))} placeholder="200" /></div>
                        <div className="space-y-2"><Label>TDS Rate (%)</Label><Input type="number" step="0.1" value={form.tds_rate} onChange={e => setForm(f => ({ ...f, tds_rate: e.target.value }))} placeholder="10" /></div>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader className="pb-2"><CardTitle className="text-sm">Bank Account Details</CardTitle></CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="space-y-2"><Label>Account Holder Name</Label><Input value={form.account_holder_name} onChange={e => setForm(f => ({ ...f, account_holder_name: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>Account Number</Label><Input value={form.bank_account} onChange={e => setForm(f => ({ ...f, bank_account: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>IFSC Code</Label><Input value={form.ifsc} onChange={e => setForm(f => ({ ...f, ifsc: e.target.value }))} placeholder="SBIN0001234" /></div>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                        <div className="space-y-2"><Label>Bank Name</Label><Input value={form.bank_name} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>Branch</Label><Input value={form.bank_branch} onChange={e => setForm(f => ({ ...f, bank_branch: e.target.value }))} /></div>
                        <div className="space-y-2"><Label>UPI ID</Label><Input value={form.upi_id} onChange={e => setForm(f => ({ ...f, upi_id: e.target.value }))} placeholder="name@upi" /></div>
                      </div>
                    </CardContent>
                  </Card>
                  <Button type="submit" className="w-full">Add Employee</Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        }
      />

      <ActionPageHint />

      <PayrollPrepBanner employees={employees} onRunPayroll={() => setRunOpen(true)} />

      {/* KPI */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 mb-6">
        <StatCard title="Active Employees" value={String(employees.filter(e => e.status === "active").length)} icon={Users} />
        <StatCard title="Direct" value={String(employees.filter(e => e.status === "active" && (e.employment_category === "direct" || !e.employment_category)).length)} icon={UserCheck} subtitle="On payroll" />
        <StatCard title="Indirect" value={String(employees.filter(e => e.status === "active" && e.employment_category && e.employment_category !== "direct").length)} icon={UserX} subtitle="Contractor / Outsourced / Intern" />
        <StatCard title="Monthly Payroll Cost" value={fmt(totalMonthlyCost)} icon={IndianRupee} />
        <StatCard title="Total Net Paid" value={fmt(totalNetPaid)} subtitle={`${payslips.length} payslips`} icon={Calculator} />
      </div>

      {/* Project-wise employment breakdown */}
      {projects.length > 0 && employees.filter(e => e.status === "active" && e.primary_project_id).length > 0 && (
        <Card className="mb-6">
          <CardHeader className="pb-2"><CardTitle className="text-sm flex items-center gap-2"><Building2 className="h-4 w-4" /> Project-wise Employment</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
              {projects.map(p => {
                const projEmps = employees.filter(e => e.status === "active" && e.primary_project_id === p.id);
                if (projEmps.length === 0) return null;
                const direct = projEmps.filter(e => e.employment_category === "direct" || !e.employment_category).length;
                const indirect = projEmps.length - direct;
                return (
                  <div key={p.id} className="rounded-md border bg-muted/30 p-3">
                    <p className="text-sm font-medium text-foreground truncate">{p.name}</p>
                    <div className="flex gap-3 mt-1">
                      <span className="text-xs text-muted-foreground">Direct: <span className="font-semibold text-foreground">{direct}</span></span>
                      <span className="text-xs text-muted-foreground">Indirect: <span className="font-semibold text-foreground">{indirect}</span></span>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="employees">
        <TabsList className="flex flex-wrap h-auto gap-1 overflow-x-auto">
          <TabsTrigger value="employees">Employees ({employees.length})</TabsTrigger>
          <TabsTrigger value="payroll">Payroll Runs ({payrollRuns.length})</TabsTrigger>
          <TabsTrigger value="payslips">Payslips ({payslips.length})</TabsTrigger>
          <TabsTrigger value="increments" className="gap-1"><TrendingUp className="h-3.5 w-3.5" /> Increments</TabsTrigger>
          <TabsTrigger value="reimbursements" className="gap-1"><Wallet className="h-3.5 w-3.5" /> Reimbursements</TabsTrigger>
          <TabsTrigger value="skill_dev" className="gap-1"><GraduationCap className="h-3.5 w-3.5" /> Skill Development</TabsTrigger>
          <TabsTrigger value="org" className="gap-1"><Building2 className="h-3.5 w-3.5" /> Org Structure</TabsTrigger>
          <TabsTrigger value="profiles" className="gap-1"><UserCog className="h-3.5 w-3.5" /> Profiles</TabsTrigger>
        </TabsList>

        <TabsContent value="employees" className="mt-4">
          {employees.length === 0 ? (
            <EmptyState icon={Users} title="No employees" description="Add your first employee." actionLabel="Add Employee" onAction={() => setEmpOpen(true)} />
          ) : (
            <div className="space-y-4">
              {/* Onboarding Checklist per Employee */}
              {employees.filter(e => e.status === "active").some(e => !e.pan || !e.bank_account || !e.email || !e.phone) && (
                <Card className="border-warning/30 bg-warning/5">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-warning" />
                      Onboarding Incomplete
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {employees.filter(e => e.status === "active").map(emp => {
                        const checks = [
                          { label: "PAN", ok: !!emp.pan },
                          { label: "Bank Details", ok: !!emp.bank_account },
                          { label: "Email", ok: !!emp.email },
                          { label: "Phone", ok: !!emp.phone },
                          { label: "Offer Letter", ok: !!emp.offer_letter_path },
                        ];
                        const missing = checks.filter(c => !c.ok);
                        if (missing.length === 0) return null;
                        return (
                          <div key={emp.id} className="flex items-center gap-3 text-sm">
                            <span className="font-medium min-w-[120px]">{emp.name}</span>
                            <div className="flex flex-wrap gap-1.5">
                              {checks.map(c => (
                                <Badge key={c.label} variant={c.ok ? "default" : "secondary"} className="text-[10px]">
                                  {c.ok ? "✓" : "✗"} {c.label}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              )}
            <div className="data-table-wrapper overflow-x-auto">
              <Table>
                <TableHeader><TableRow><TableHead>Code</TableHead><TableHead>Name</TableHead><TableHead className="hidden sm:table-cell">Type</TableHead><TableHead className="hidden sm:table-cell">Category</TableHead><TableHead className="hidden md:table-cell">Designation</TableHead><TableHead className="text-right">CTC</TableHead><TableHead className="hidden lg:table-cell">PF</TableHead><TableHead className="hidden lg:table-cell">ESI</TableHead><TableHead>Status</TableHead><TableHead></TableHead></TableRow></TableHeader>
                <TableBody>
                  {employees.map(e => (
                    <TableRow key={e.id}>
                      <TableCell className="font-mono text-xs">{e.employee_code || "—"}</TableCell>
                      <TableCell className="font-medium">{e.name}</TableCell>
                      <TableCell className="hidden sm:table-cell"><Badge variant="outline" className="text-xs capitalize">{(e.employment_type || "full_time").replace("_", "-")}</Badge></TableCell>
                      <TableCell className="hidden sm:table-cell"><Badge variant={e.employment_category === "direct" || !e.employment_category ? "default" : "secondary"} className="text-xs capitalize">{(e.employment_category || "direct").replace("_", " ")}</Badge></TableCell>
                      <TableCell className="hidden md:table-cell text-sm">{e.designation || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(e.monthly_salary))}</TableCell>
                      <TableCell className="hidden lg:table-cell">{e.pf_enabled ? <Badge variant="default" className="text-xs">Yes</Badge> : <Badge variant="secondary" className="text-xs">No</Badge>}</TableCell>
                      <TableCell className="hidden lg:table-cell">{e.esi_enabled ? <Badge variant="default" className="text-xs">Yes</Badge> : <Badge variant="secondary" className="text-xs">No</Badge>}</TableCell>
                      <TableCell><Badge variant={e.status === "active" ? "default" : "secondary"} className="capitalize">{e.status}</Badge></TableCell>
                      <TableCell><Button variant="ghost" size="sm" onClick={() => openEdit(e)}><Pencil className="h-3.5 w-3.5" /></Button></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
             </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="payroll" className="mt-4">
          {payrollRuns.length === 0 ? (
            <EmptyState icon={FileText} title="No payroll runs" description="Run your first payroll to generate payslips." actionLabel="Run Payroll" onAction={() => setRunOpen(true)} />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Month</TableHead><TableHead>Status</TableHead><TableHead>Created</TableHead><TableHead>Finalized</TableHead><TableHead>Challans</TableHead><TableHead>Action</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payrollRuns.map(pr => (
                    <TableRow key={pr.id}>
                      <TableCell className="font-medium">{pr.payroll_month}</TableCell>
                      <TableCell>
                        <Badge variant={pr.status === "finalized" ? "default" : "secondary"} className="capitalize">{pr.status}</Badge>
                        {(pr as any).auto_prepared && <Badge variant="outline" className="ml-1 text-[10px]">Auto</Badge>}
                      </TableCell>
                      <TableCell className="text-sm">{new Date(pr.created_at).toLocaleDateString()}</TableCell>
                      <TableCell className="text-sm">{pr.finalized_at ? new Date(pr.finalized_at).toLocaleDateString() : "—"}</TableCell>
                      <TableCell>
                        {pr.status === "finalized" && (
                          <div className="flex gap-1">
                            {employees.some(e => e.pf_enabled && e.status === "active") && (
                              <>
                                <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => downloadECR(employees, pr.payroll_month)}>
                                  <Download className="h-3 w-3 mr-1" /> ECR
                                </Button>
                                <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => generatePFChallanPDF(company?.name || "", employees, pr.payroll_month)}>
                                  PF
                                </Button>
                              </>
                            )}
                            {employees.some(e => e.esi_enabled && e.status === "active" && Number(e.monthly_salary) <= 21000) && (
                              <Button variant="ghost" size="sm" className="text-xs h-7" onClick={() => generateESIChallanPDF(company?.name || "", employees, pr.payroll_month)}>
                                ESI
                              </Button>
                            )}
                          </div>
                        )}
                      </TableCell>
                      <TableCell>
                        {pr.status === "draft" && (
                          <Button variant="ghost" size="sm" onClick={() => finalizeRun(pr.id)}>Finalize</Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>

        <TabsContent value="payslips" className="mt-4">
          {payslips.length === 0 ? (
            <EmptyState icon={FileText} title="No payslips" description="Generate payslips by running payroll." />
          ) : (
            <div className="data-table-wrapper">
              <Table>
                <TableHeader><TableRow><TableHead>Employee</TableHead><TableHead>Project</TableHead><TableHead className="text-right">Gross</TableHead><TableHead className="text-right">Deductions</TableHead><TableHead className="text-right">Net Pay</TableHead><TableHead>PDF</TableHead></TableRow></TableHeader>
                <TableBody>
                  {payslips.map(ps => (
                    <TableRow key={ps.id}>
                      <TableCell className="font-medium">{ps.employee?.name || "—"}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{ps.project?.name || "—"}</TableCell>
                      <TableCell className="text-right font-mono">{fmt(Number(ps.gross))}</TableCell>
                      <TableCell className="text-right font-mono text-destructive">{fmt(Number(ps.deductions))}</TableCell>
                      <TableCell className="text-right font-mono font-semibold">{fmt(Number(ps.net_pay))}</TableCell>
                      <TableCell>
                        <Button variant="ghost" size="sm" onClick={() => {
                          const emp = employees.find(e => e.id === ps.employee_id);
                          const run = payrollRuns.find(r => r.id === ps.payroll_run_id);
                          if (!emp) return;
                          const gross = Number(ps.gross);
                          const basic = Number(emp.basic_salary) || Math.round(gross * 0.5);
                          const hra = Number(emp.hra) || Math.round(gross * 0.2);
                          const special = gross - basic - hra;
                          const pf = emp.pf_enabled ? Math.round(Math.min(basic, 15000) * 0.12) : 0;
                          const esi = emp.esi_enabled && gross <= 21000 ? Math.round(gross * 0.0075) : 0;
                          const pt = Number(emp.professional_tax) || 0;
                          const tds = Number(emp.tds_rate) > 0 ? Math.round(gross * Number(emp.tds_rate) / 100) : 0;
                          generatePayslipPDF({
                            companyName: company?.name || "",
                            employeeName: emp.name,
                            employeeCode: emp.employee_code,
                            designation: emp.designation,
                            department: emp.department,
                            pan: emp.pan,
                            month: run?.payroll_month || "",
                            basic, hra, specialAllowance: special, gross,
                            pfDeduction: pf, esiDeduction: esi, professionalTax: pt, tds,
                            totalDeductions: Number(ps.deductions), netPay: Number(ps.net_pay),
                          });
                        }}><Download className="h-3.5 w-3.5" /></Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </TabsContent>
        <TabsContent value="increments" className="mt-4">
          <SalaryRevisionTab employees={employees} onRefresh={fetchAll} />
        </TabsContent>
        <TabsContent value="reimbursements" className="mt-4">
          <ReimbursementsInline companyId={company?.id} userId={user?.id} employees={employees} projects={projects} onRefresh={fetchAll} />
        </TabsContent>
        <TabsContent value="skill_dev" className="mt-4">
          <SkillDevelopmentTab companyId={company?.id} employees={employees} projects={projects} />
        </TabsContent>
        <TabsContent value="org" className="mt-4">
          <Suspense fallback={TAB_FALLBACK}><OrgStructureTab /></Suspense>
        </TabsContent>
        <TabsContent value="profiles" className="mt-4">
          <Suspense fallback={TAB_FALLBACK}><FounderProfileForm /></Suspense>
        </TabsContent>
      </Tabs>

      {/* Edit Employee Dialog */}
      <Dialog open={editOpen} onOpenChange={(open) => { setEditOpen(open); if (!open) { setEditingEmployee(null); setForm(emptyForm); } }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader><DialogTitle>Edit Employee</DialogTitle></DialogHeader>
          <form onSubmit={handleUpdateEmployee} className="space-y-4 pt-2">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Name *</Label><Input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required /></div>
              <div className="space-y-2"><Label>Code</Label><Input value={form.employee_code} onChange={e => setForm(f => ({ ...f, employee_code: e.target.value }))} placeholder="EMP-001" /></div>
              <div className="space-y-2"><Label>Join Date</Label><Input type="date" value={form.join_date} onChange={e => setForm(f => ({ ...f, join_date: e.target.value }))} /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Email</Label><Input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Phone</Label><Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
              <div className="space-y-2"><Label>PAN</Label><Input value={form.pan} onChange={e => setForm(f => ({ ...f, pan: e.target.value }))} placeholder="ABCDE1234F" /></div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2"><Label>Designation</Label><Input value={form.designation} onChange={e => setForm(f => ({ ...f, designation: e.target.value }))} /></div>
              <div className="space-y-2"><Label>Department</Label><Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} /></div>
              <div className="space-y-2">
                <Label>Employment Type</Label>
                <Select value={form.employment_type} onValueChange={v => setForm(f => ({ ...f, employment_type: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="full_time">Full-Time</SelectItem>
                    <SelectItem value="part_time">Part-Time</SelectItem>
                    <SelectItem value="consultant">Consultant</SelectItem>
                    <SelectItem value="temporary">Temporary</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-2">
                <Label>Project</Label>
                <Select value={form.primary_project_id} onValueChange={v => setForm(f => ({ ...f, primary_project_id: v }))}>
                  <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                  <SelectContent>{projects.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Employment Category</Label>
                <Select value={form.employment_category} onValueChange={v => setForm(f => ({ ...f, employment_category: v }))}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="direct">Direct</SelectItem>
                    <SelectItem value="contractor">Contractor / Consultant</SelectItem>
                    <SelectItem value="outsourced">Outsourced / Agency</SelectItem>
                    <SelectItem value="intern">Intern</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Salary Structure</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="space-y-2"><Label>CTC / Month (₹)</Label><Input type="number" value={form.monthly_salary} onChange={e => setForm(f => ({ ...f, monthly_salary: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Basic (₹)</Label><Input type="number" value={form.basic_salary} onChange={e => setForm(f => ({ ...f, basic_salary: e.target.value }))} placeholder="50% of CTC" /></div>
                  <div className="space-y-2"><Label>HRA (₹)</Label><Input type="number" value={form.hra} onChange={e => setForm(f => ({ ...f, hra: e.target.value }))} placeholder="20% of CTC" /></div>
                  <div className="space-y-2"><Label>Special Allow. (₹)</Label><Input type="number" value={form.special_allowance} onChange={e => setForm(f => ({ ...f, special_allowance: e.target.value }))} placeholder="Remaining" /></div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Compliance & Deductions</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={form.pf_enabled} onChange={e => setForm(f => ({ ...f, pf_enabled: e.target.checked }))} className="h-4 w-4" />
                    <Label>PF Enabled</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <input type="checkbox" checked={form.esi_enabled} onChange={e => setForm(f => ({ ...f, esi_enabled: e.target.checked }))} className="h-4 w-4" />
                    <Label>ESI Enabled</Label>
                  </div>
                  <div className="space-y-2"><Label>Prof. Tax (₹/mo)</Label><Input type="number" value={form.professional_tax} onChange={e => setForm(f => ({ ...f, professional_tax: e.target.value }))} placeholder="200" /></div>
                  <div className="space-y-2"><Label>TDS Rate (%)</Label><Input type="number" step="0.1" value={form.tds_rate} onChange={e => setForm(f => ({ ...f, tds_rate: e.target.value }))} placeholder="10" /></div>
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2"><CardTitle className="text-sm">Bank Account Details</CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="space-y-2"><Label>Account Holder Name</Label><Input value={form.account_holder_name} onChange={e => setForm(f => ({ ...f, account_holder_name: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Account Number</Label><Input value={form.bank_account} onChange={e => setForm(f => ({ ...f, bank_account: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>IFSC Code</Label><Input value={form.ifsc} onChange={e => setForm(f => ({ ...f, ifsc: e.target.value }))} placeholder="SBIN0001234" /></div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-3">
                  <div className="space-y-2"><Label>Bank Name</Label><Input value={form.bank_name} onChange={e => setForm(f => ({ ...f, bank_name: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>Branch</Label><Input value={form.bank_branch} onChange={e => setForm(f => ({ ...f, bank_branch: e.target.value }))} /></div>
                  <div className="space-y-2"><Label>UPI ID</Label><Input value={form.upi_id} onChange={e => setForm(f => ({ ...f, upi_id: e.target.value }))} placeholder="name@upi" /></div>
                </div>
              </CardContent>
            </Card>
            <Button type="submit" className="w-full">Update Employee</Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
