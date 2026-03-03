/**
 * PF ECR File Generator & ESI Challan PDF Generator
 * For monthly statutory deposit compliance
 */

import type { Employee } from "@/types/domain";
import { calculatePF, calculateESI } from "./indian-tax-engine";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

// ─── PF ECR (Electronic Challan cum Return) ───
// Format: pipe-delimited text file for EPFO portal upload

interface ECRRow {
  uan: string;
  name: string;
  grossWages: number;
  epfWages: number;
  epsWages: number;
  edliWages: number;
  epfContribution: number;
  epsContribution: number;
  epfEpsDiff: number;
  ncp: number;
  refundOfAdvance: number;
}

export function generateECRFile(employees: Employee[], month: string): string {
  const rows: string[] = [];
  // Header: #~#EMPLOYEE PROVIDENT FUND
  rows.push("#~#EMPLOYEE PROVIDENT FUND");
  rows.push(`#~#ECR FOR THE MONTH: ${month}`);
  rows.push("#~#UAN#~#NAME#~#GROSS WAGES#~#EPF WAGES#~#EPS WAGES#~#EDLI WAGES#~#EPF CONTRIBUTION#~#EPS CONTRIBUTION#~#EPF-EPS DIFF#~#NCP DAYS#~#REFUND");
  
  let totalEpf = 0, totalEps = 0, totalEdli = 0;

  for (const emp of employees) {
    if (!emp.pf_enabled || emp.status !== "active") continue;
    const basic = Number(emp.basic_salary) || Math.round(Number(emp.monthly_salary) * 0.5);
    const pf = calculatePF(basic);
    const cappedBasic = Math.min(basic, 15000);

    const row = [
      emp.uan || emp.employee_code || "",
      emp.name,
      Number(emp.monthly_salary),
      cappedBasic,
      cappedBasic,
      cappedBasic,
      pf.employeeContribution,
      pf.epsContribution,
      pf.epfContribution,
      0, // NCP days
      0, // Refund
    ].join("#~#");

    rows.push(row);
    totalEpf += pf.employeeContribution;
    totalEps += pf.epsContribution;
    totalEdli += pf.edliCharges;
  }

  rows.push("");
  rows.push(`#~#TOTAL EPF: ${totalEpf}`);
  rows.push(`#~#TOTAL EPS: ${totalEps}`);
  rows.push(`#~#TOTAL EDLI: ${totalEdli}`);

  return rows.join("\n");
}

export function downloadECR(employees: Employee[], month: string) {
  const content = generateECRFile(employees, month);
  const blob = new Blob([content], { type: "text/plain" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `ECR-${month}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

// ─── ESI Challan PDF ───

interface ESIChallanData {
  companyName: string;
  esiCode?: string;
  month: string;
  employees: { name: string; gross: number; employeeContribution: number; employerContribution: number }[];
  totalEmployee: number;
  totalEmployer: number;
  totalContribution: number;
}

export function generateESIChallanPDF(companyName: string, employees: Employee[], month: string, esiCode?: string) {
  const esiEmps = employees.filter(e => e.esi_enabled && e.status === "active" && Number(e.monthly_salary) <= 21000);

  if (esiEmps.length === 0) {
    alert("No ESI-applicable employees found (gross ≤ ₹21,000/month).");
    return;
  }

  let totalEmp = 0, totalEr = 0;

  const rows = esiEmps.map(emp => {
    const gross = Number(emp.monthly_salary);
    const esi = calculateESI(gross);
    totalEmp += esi.employeeContribution;
    totalEr += esi.employerContribution;
    return `<tr>
      <td>${emp.employee_code || "—"}</td>
      <td>${emp.name}</td>
      <td class="text-right mono">${fmt(gross)}</td>
      <td class="text-right mono">${fmt(esi.employeeContribution)}</td>
      <td class="text-right mono">${fmt(esi.employerContribution)}</td>
      <td class="text-right mono">${fmt(esi.totalContribution)}</td>
    </tr>`;
  }).join("");

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>ESI CONTRIBUTION CHALLAN</h1>
        <p><strong>${companyName}</strong></p>
        ${esiCode ? `<p>ESI Code: ${esiCode}</p>` : ""}
      </div>
      <div class="header-right">
        <p>Contribution Period: <strong>${month}</strong></p>
        <p>Due Date: <strong>15th of next month</strong></p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>Code</th>
          <th>Employee</th>
          <th class="text-right">Gross Wages</th>
          <th class="text-right">Employee (0.75%)</th>
          <th class="text-right">Employer (3.25%)</th>
          <th class="text-right">Total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr style="font-weight:bold;background:#f5f5f5">
          <td colspan="3">Total (${esiEmps.length} employees)</td>
          <td class="text-right mono">${fmt(totalEmp)}</td>
          <td class="text-right mono">${fmt(totalEr)}</td>
          <td class="text-right mono">${fmt(totalEmp + totalEr)}</td>
        </tr>
      </tfoot>
    </table>
    <div class="summary-box" style="margin-top:20px">
      <div class="summary-row"><span>Employee Contribution (0.75%)</span><span class="mono">${fmt(totalEmp)}</span></div>
      <div class="summary-row"><span>Employer Contribution (3.25%)</span><span class="mono">${fmt(totalEr)}</span></div>
      <div class="summary-row total-row"><span>Total ESI Payable</span><span class="mono">${fmt(totalEmp + totalEr)}</span></div>
    </div>
    <p style="margin-top:16px;font-size:11px;color:#666">
      Note: ESI contributions must be deposited by the 15th of the following month. 
      Late payment attracts 12% p.a. interest and damages under Section 85(B) of the ESI Act.
    </p>
  `;

  const baseStyles = `
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #1a1a1a; font-size: 13px; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; font-size: 12px; }
    th { background: #f5f5f5; font-weight: 600; }
    .text-right { text-align: right; }
    .mono { font-family: 'Courier New', monospace; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .header-left h1 { margin: 0; }
    .header-left p { color: #666; margin: 2px 0; }
    .header-right { text-align: right; color: #666; }
    .summary-box { background: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 12px 16px; }
    .summary-row { display: flex; justify-content: space-between; margin: 4px 0; }
    .total-row { font-weight: bold; border-top: 1px solid #ccc; padding-top: 6px; margin-top: 6px; }
    @media print { body { margin: 20px; } }
  `;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>ESI Challan - ${month}</title><style>${baseStyles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 500);
}

// ─── PF Challan PDF ───

export function generatePFChallanPDF(companyName: string, employees: Employee[], month: string, pfCode?: string) {
  const pfEmps = employees.filter(e => e.pf_enabled && e.status === "active");

  if (pfEmps.length === 0) {
    alert("No PF-enabled employees found.");
    return;
  }

  let totalEe = 0, totalEr = 0, totalEps = 0, totalAdmin = 0, totalEdli = 0;

  const rows = pfEmps.map(emp => {
    const basic = Number(emp.basic_salary) || Math.round(Number(emp.monthly_salary) * 0.5);
    const pf = calculatePF(basic);
    totalEe += pf.employeeContribution;
    totalEr += pf.employerContribution;
    totalEps += pf.epsContribution;
    totalAdmin += pf.adminCharges;
    totalEdli += pf.edliCharges;
    return `<tr>
      <td>${emp.uan || emp.employee_code || "—"}</td>
      <td>${emp.name}</td>
      <td class="text-right mono">${fmt(basic)}</td>
      <td class="text-right mono">${fmt(pf.employeeContribution)}</td>
      <td class="text-right mono">${fmt(pf.epfContribution)}</td>
      <td class="text-right mono">${fmt(pf.epsContribution)}</td>
    </tr>`;
  }).join("");

  const totalDeposit = totalEe + totalEr + totalAdmin + totalEdli;

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>PF CONTRIBUTION CHALLAN</h1>
        <p><strong>${companyName}</strong></p>
        ${pfCode ? `<p>PF Code: ${pfCode}</p>` : ""}
      </div>
      <div class="header-right">
        <p>Wage Month: <strong>${month}</strong></p>
        <p>Due Date: <strong>15th of next month</strong></p>
      </div>
    </div>
    <table>
      <thead>
        <tr>
          <th>UAN/Code</th>
          <th>Employee</th>
          <th class="text-right">Basic</th>
          <th class="text-right">EE (12%)</th>
          <th class="text-right">ER EPF (3.67%)</th>
          <th class="text-right">ER EPS (8.33%)</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
      <tfoot>
        <tr style="font-weight:bold;background:#f5f5f5">
          <td colspan="3">Total (${pfEmps.length} members)</td>
          <td class="text-right mono">${fmt(totalEe)}</td>
          <td class="text-right mono">${fmt(totalEr - totalEps)}</td>
          <td class="text-right mono">${fmt(totalEps)}</td>
        </tr>
      </tfoot>
    </table>
    <div class="summary-box" style="margin-top:20px">
      <div class="summary-row"><span>Employee EPF (12%)</span><span class="mono">${fmt(totalEe)}</span></div>
      <div class="summary-row"><span>Employer EPF (3.67%)</span><span class="mono">${fmt(totalEr - totalEps)}</span></div>
      <div class="summary-row"><span>Employer EPS (8.33%)</span><span class="mono">${fmt(totalEps)}</span></div>
      <div class="summary-row"><span>Admin Charges (0.5%)</span><span class="mono">${fmt(totalAdmin)}</span></div>
      <div class="summary-row"><span>EDLI Charges (0.5%)</span><span class="mono">${fmt(totalEdli)}</span></div>
      <div class="summary-row total-row"><span>Total PF Deposit</span><span class="mono">${fmt(totalDeposit)}</span></div>
    </div>
    <p style="margin-top:16px;font-size:11px;color:#666">
      Note: PF contributions must be deposited by the 15th of the following month.
      Late deposit attracts damages under Section 14B of the EPF Act (5% to 25% p.a. based on delay).
    </p>
  `;

  const baseStyles = `
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #1a1a1a; font-size: 13px; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    table { width: 100%; border-collapse: collapse; margin-top: 8px; }
    th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; font-size: 12px; }
    th { background: #f5f5f5; font-weight: 600; }
    .text-right { text-align: right; }
    .mono { font-family: 'Courier New', monospace; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .header-left h1 { margin: 0; }
    .header-left p { color: #666; margin: 2px 0; }
    .header-right { text-align: right; color: #666; }
    .summary-box { background: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 12px 16px; }
    .summary-row { display: flex; justify-content: space-between; margin: 4px 0; }
    .total-row { font-weight: bold; border-top: 1px solid #ccc; padding-top: 6px; margin-top: 6px; }
    @media print { body { margin: 20px; } }
  `;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>PF Challan - ${month}</title><style>${baseStyles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 500);
}
