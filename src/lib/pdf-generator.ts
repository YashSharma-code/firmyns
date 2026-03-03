/**
 * Lightweight HTML-to-PDF generator using browser print.
 * Opens a new window with formatted HTML and triggers print dialog (Save as PDF).
 */

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const baseStyles = `
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #1a1a1a; font-size: 13px; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  h2 { font-size: 15px; color: #555; margin-top: 24px; margin-bottom: 8px; border-bottom: 1px solid #ddd; padding-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 8px; }
  th, td { border: 1px solid #ddd; padding: 6px 10px; text-align: left; font-size: 12px; }
  th { background: #f5f5f5; font-weight: 600; }
  .text-right { text-align: right; }
  .mono { font-family: 'Courier New', monospace; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
  .header-left h1 { margin: 0; }
  .header-left p { color: #666; margin: 2px 0; }
  .header-right { text-align: right; color: #666; }
  .summary-box { background: #f8f9fa; border: 1px solid #e0e0e0; border-radius: 4px; padding: 12px 16px; margin: 12px 0; }
  .summary-row { display: flex; justify-content: space-between; margin: 4px 0; }
  .total-row { font-weight: bold; border-top: 1px solid #ccc; padding-top: 6px; margin-top: 6px; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 11px; font-weight: 500; }
  .badge-paid { background: #dcfce7; color: #166534; }
  .badge-pending { background: #fef9c3; color: #854d0e; }
  @media print { body { margin: 20px; } }
`;

function openPrintWindow(html: string, title: string) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${baseStyles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 500);
}

export interface InvoicePDFData {
  companyName: string;
  companyGstin?: string;
  companyAddress?: string;
  customerName: string;
  customerGstin?: string;
  invoiceNumber: string;
  invoiceDate: string;
  dueDate?: string;
  placeOfSupply?: string;
  gstType: string;
  items: { description: string; hsnSac?: string; qty: number; rate: number; gstRate: number; taxableValue: number; gstAmount: number; lineTotal: number }[];
  taxableValue: number;
  gstAmount: number;
  totalAmount: number;
}

export function generateInvoicePDF(data: InvoicePDFData) {
  const isIntra = data.gstType === "intra";
  const itemsRows = data.items.map((item, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${item.description}</td>
      <td>${item.hsnSac || "—"}</td>
      <td class="text-right">${item.qty}</td>
      <td class="text-right mono">${fmt(item.rate)}</td>
      <td class="text-right mono">${fmt(item.taxableValue)}</td>
      <td class="text-right">${item.gstRate}%</td>
      ${isIntra ? `<td class="text-right mono">${fmt(item.gstAmount / 2)}</td><td class="text-right mono">${fmt(item.gstAmount / 2)}</td>` : `<td class="text-right mono">${fmt(item.gstAmount)}</td>`}
      <td class="text-right mono">${fmt(item.lineTotal)}</td>
    </tr>
  `).join("");

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>TAX INVOICE</h1>
        <p><strong>${data.companyName}</strong></p>
        ${data.companyGstin ? `<p>GSTIN: ${data.companyGstin}</p>` : ""}
        ${data.companyAddress ? `<p>${data.companyAddress}</p>` : ""}
      </div>
      <div class="header-right">
        <p><strong>${data.invoiceNumber}</strong></p>
        <p>Date: ${data.invoiceDate}</p>
        ${data.dueDate ? `<p>Due: ${data.dueDate}</p>` : ""}
        ${data.placeOfSupply ? `<p>Place of Supply: ${data.placeOfSupply}</p>` : ""}
      </div>
    </div>
    <div style="margin-bottom:16px">
      <p style="color:#666;margin:0">Bill To:</p>
      <p style="margin:2px 0"><strong>${data.customerName}</strong></p>
      ${data.customerGstin ? `<p style="margin:0">GSTIN: ${data.customerGstin}</p>` : ""}
    </div>
    <table>
      <thead><tr><th>#</th><th>Description</th><th>HSN/SAC</th><th class="text-right">Qty</th><th class="text-right">Rate</th><th class="text-right">Taxable</th><th>GST%</th>${isIntra ? '<th class="text-right">CGST</th><th class="text-right">SGST</th>' : '<th class="text-right">IGST</th>'}<th class="text-right">Total</th></tr></thead>
      <tbody>${itemsRows}</tbody>
    </table>
    <div class="summary-box" style="max-width:300px;margin-left:auto">
      <div class="summary-row"><span>Taxable Value</span><span class="mono">${fmt(data.taxableValue)}</span></div>
      ${isIntra ? `<div class="summary-row"><span>CGST</span><span class="mono">${fmt(data.gstAmount / 2)}</span></div><div class="summary-row"><span>SGST</span><span class="mono">${fmt(data.gstAmount / 2)}</span></div>` : `<div class="summary-row"><span>IGST</span><span class="mono">${fmt(data.gstAmount)}</span></div>`}
      <div class="summary-row total-row"><span>Total</span><span class="mono">${fmt(data.totalAmount)}</span></div>
    </div>
  `;
  openPrintWindow(html, `Invoice-${data.invoiceNumber}`);
}

export interface PayslipPDFData {
  companyName: string;
  employeeName: string;
  employeeCode?: string;
  designation?: string;
  department?: string;
  pan?: string;
  month: string;
  basic: number;
  hra: number;
  specialAllowance: number;
  gross: number;
  pfDeduction: number;
  esiDeduction: number;
  professionalTax: number;
  tds: number;
  totalDeductions: number;
  netPay: number;
}

export function generatePayslipPDF(data: PayslipPDFData) {
  const deductionRows = [
    { label: "PF (Employee)", value: data.pfDeduction },
    { label: "ESI", value: data.esiDeduction },
    { label: "Professional Tax", value: data.professionalTax },
    { label: "TDS", value: data.tds },
  ].filter(d => d.value > 0);

  const deductionsHtml = deductionRows.length > 0
    ? `<h2>Deductions</h2>
       <table>
         ${deductionRows.map(d => `<tr><td>${d.label}</td><td class="text-right mono">${fmt(d.value)}</td></tr>`).join("")}
         <tr style="font-weight:bold;border-top:2px solid #333"><td>Total Deductions</td><td class="text-right mono">${fmt(data.totalDeductions)}</td></tr>
       </table>`
    : "";

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>PAYSLIP</h1>
        <p><strong>${data.companyName}</strong></p>
      </div>
      <div class="header-right">
        <p>Pay Period: <strong>${data.month}</strong></p>
      </div>
    </div>
    <table style="margin-bottom:16px">
      <tr><td><strong>Employee</strong></td><td>${data.employeeName}</td><td><strong>Code</strong></td><td>${data.employeeCode || "—"}</td></tr>
      <tr><td><strong>Designation</strong></td><td>${data.designation || "—"}</td><td><strong>Department</strong></td><td>${data.department || "—"}</td></tr>
      <tr><td><strong>PAN</strong></td><td>${data.pan || "—"}</td><td></td><td></td></tr>
    </table>
    <div style="display:flex;gap:24px">
      <div style="flex:1">
        <h2>Earnings</h2>
        <table>
          <tr><td>Basic Salary</td><td class="text-right mono">${fmt(data.basic)}</td></tr>
          <tr><td>HRA</td><td class="text-right mono">${fmt(data.hra)}</td></tr>
          <tr><td>Special Allowance</td><td class="text-right mono">${fmt(data.specialAllowance)}</td></tr>
          <tr style="font-weight:bold;border-top:2px solid #333"><td>Gross</td><td class="text-right mono">${fmt(data.gross)}</td></tr>
        </table>
      </div>
      ${deductionsHtml ? `<div style="flex:1">${deductionsHtml}</div>` : ""}
    </div>
    <div class="summary-box" style="margin-top:20px;text-align:center">
      <p style="margin:0;font-size:16px"><strong>Net Pay: <span class="mono">${fmt(data.netPay)}</span></strong></p>
    </div>
  `;
  openPrintWindow(html, `Payslip-${data.employeeName}-${data.month}`);
}

export interface UCReportPDFData {
  companyName: string;
  projectName: string;
  grantName?: string;
  trancheName?: string;
  periodStart: string;
  periodEnd: string;
  sanctionedAmount: number;
  totalUtilized: number;
  headWise: { headName: string; budgeted: number; utilized: number }[];
  expenses: { date: string; description: string; amount: number; vendor?: string }[];
}

export function generateUCPDF(data: UCReportPDFData) {
  const utilPct = data.sanctionedAmount > 0 ? ((data.totalUtilized / data.sanctionedAmount) * 100).toFixed(1) : "0";
  const headRows = data.headWise.map(h => `<tr><td>${h.headName}</td><td class="text-right mono">${fmt(h.budgeted)}</td><td class="text-right mono">${fmt(h.utilized)}</td><td class="text-right">${h.budgeted > 0 ? ((h.utilized / h.budgeted) * 100).toFixed(1) : 0}%</td></tr>`).join("");
  const expRows = data.expenses.slice(0, 50).map((e, i) => `<tr><td>${i + 1}</td><td>${e.date}</td><td>${e.description}</td><td>${e.vendor || "—"}</td><td class="text-right mono">${fmt(e.amount)}</td></tr>`).join("");

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>UTILIZATION CERTIFICATE</h1>
        <p><strong>${data.companyName}</strong></p>
        <p>Project: ${data.projectName}</p>
        ${data.grantName ? `<p>Grant: ${data.grantName}</p>` : ""}
      </div>
      <div class="header-right">
        <p>Period: ${data.periodStart} to ${data.periodEnd}</p>
        ${data.trancheName ? `<p>Tranche: ${data.trancheName}</p>` : ""}
      </div>
    </div>
    <div class="summary-box">
      <div class="summary-row"><span>Sanctioned Amount</span><span class="mono">${fmt(data.sanctionedAmount)}</span></div>
      <div class="summary-row"><span>Total Utilized</span><span class="mono">${fmt(data.totalUtilized)}</span></div>
      <div class="summary-row"><span>Utilization %</span><span>${utilPct}%</span></div>
      <div class="summary-row total-row"><span>Unspent Balance</span><span class="mono">${fmt(data.sanctionedAmount - data.totalUtilized)}</span></div>
    </div>
    ${data.headWise.length > 0 ? `<h2>Head-wise Utilization</h2><table><thead><tr><th>Budget Head</th><th class="text-right">Budgeted</th><th class="text-right">Utilized</th><th class="text-right">%</th></tr></thead><tbody>${headRows}</tbody></table>` : ""}
    <h2>Expenditure Details</h2>
    <table><thead><tr><th>#</th><th>Date</th><th>Description</th><th>Vendor</th><th class="text-right">Amount</th></tr></thead><tbody>${expRows}</tbody></table>
    <div style="margin-top:40px">
      <p>Certified that the grant of <strong>${fmt(data.sanctionedAmount)}</strong> was utilized for the purpose for which it was sanctioned and that the balance of <strong>${fmt(data.sanctionedAmount - data.totalUtilized)}</strong> remaining unutilized will be adjusted against future grants.</p>
      <div style="margin-top:40px;display:flex;justify-content:space-between">
        <div><p>________________</p><p>Authorized Signatory</p></div>
        <div><p>________________</p><p>Date & Seal</p></div>
      </div>
    </div>
  `;
  openPrintWindow(html, `UC-${data.projectName}-${data.periodStart}`);
}

export interface SOEReportPDFData {
  companyName: string;
  projectName: string;
  grantName?: string;
  periodStart: string;
  periodEnd: string;
  totalAmount: number;
  expenses: { date: string; description: string; amount: number; vendor?: string; voucherRef?: string; budgetHead?: string }[];
}

export function generateSOEPDF(data: SOEReportPDFData) {
  const expRows = data.expenses.map((e, i) => `<tr><td>${i + 1}</td><td>${e.date}</td><td>${e.description}</td><td>${e.budgetHead || "—"}</td><td>${e.vendor || "—"}</td><td>${e.voucherRef || "—"}</td><td class="text-right mono">${fmt(e.amount)}</td></tr>`).join("");

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>STATEMENT OF EXPENDITURE</h1>
        <p><strong>${data.companyName}</strong></p>
        <p>Project: ${data.projectName}</p>
        ${data.grantName ? `<p>Grant: ${data.grantName}</p>` : ""}
      </div>
      <div class="header-right">
        <p>Period: ${data.periodStart} to ${data.periodEnd}</p>
      </div>
    </div>
    <table><thead><tr><th>#</th><th>Date</th><th>Description</th><th>Budget Head</th><th>Vendor</th><th>Voucher Ref</th><th class="text-right">Amount</th></tr></thead><tbody>${expRows}</tbody></table>
    <div class="summary-box" style="max-width:300px;margin-left:auto;margin-top:12px">
      <div class="summary-row total-row"><span>Total Expenditure</span><span class="mono">${fmt(data.totalAmount)}</span></div>
    </div>
    <div style="margin-top:40px;display:flex;justify-content:space-between">
      <div><p>________________</p><p>Project Director</p></div>
      <div><p>________________</p><p>Finance Officer</p></div>
    </div>
  `;
  openPrintWindow(html, `SOE-${data.projectName}-${data.periodStart}`);
}
