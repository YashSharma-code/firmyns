/**
 * Payment Acknowledgement Certificate PDF generator.
 */

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const baseStyles = `
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 40px; color: #1a1a1a; font-size: 13px; }
  h1 { font-size: 20px; margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #ddd; padding: 8px 12px; text-align: left; font-size: 12px; }
  th { background: #f5f5f5; font-weight: 600; }
  .text-right { text-align: right; }
  .mono { font-family: 'Courier New', monospace; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 2px solid #333; padding-bottom: 16px; }
  .header-left h1 { margin: 0; }
  .header-left p { color: #666; margin: 2px 0; }
  .badge { display: inline-block; padding: 3px 10px; border-radius: 10px; font-size: 11px; font-weight: 600; }
  .badge-confirmed { background: #dcfce7; color: #166534; }
  .badge-awaiting { background: #fef9c3; color: #854d0e; }
  .badge-recorded { background: #e0e7ff; color: #3730a3; }
  .sig-block { margin-top: 50px; display: flex; justify-content: space-between; }
  .sig-block div { text-align: center; }
  .sig-block p { margin: 4px 0; }
  @media print { body { margin: 20px; } }
`;

function openPrintWindow(html: string, title: string) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>${title}</title><style>${baseStyles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 500);
}

export interface PaymentAckPDFData {
  companyName: string;
  companyAddress: string;
  vendorName: string;
  vendorGstin: string;
  invoiceNumber: string;
  invoiceDate: string;
  poReference: string;
  paymentAmount: number;
  paymentDate: string;
  paymentMode: string;
  bankReference: string;
  projectName: string;
  grantName: string;
  trancheName: string;
  status: string;
}

export function generatePaymentAckPDF(data: PaymentAckPDFData) {
  const statusBadge = data.status === "confirmed"
    ? '<span class="badge badge-confirmed">Vendor Confirmed</span>'
    : data.status === "awaiting_confirmation"
    ? '<span class="badge badge-awaiting">Awaiting Confirmation</span>'
    : '<span class="badge badge-recorded">Payment Recorded</span>';

  const html = `
    <div class="header">
      <div class="header-left">
        <h1>PAYMENT ACKNOWLEDGEMENT CERTIFICATE</h1>
        <p><strong>${data.companyName}</strong></p>
        ${data.companyAddress ? `<p>${data.companyAddress}</p>` : ""}
      </div>
      <div style="text-align:right">
        ${statusBadge}
        <p style="color:#666;margin-top:8px">Date: ${new Date().toLocaleDateString("en-IN")}</p>
      </div>
    </div>

    <table>
      <tbody>
        <tr><th style="width:40%">Vendor Name</th><td><strong>${data.vendorName}</strong></td></tr>
        ${data.vendorGstin ? `<tr><th>Vendor GSTIN</th><td class="mono">${data.vendorGstin}</td></tr>` : ""}
        ${data.invoiceNumber ? `<tr><th>Invoice Number</th><td>${data.invoiceNumber}</td></tr>` : ""}
        ${data.invoiceDate ? `<tr><th>Invoice Date</th><td>${data.invoiceDate}</td></tr>` : ""}
        ${data.poReference ? `<tr><th>Purchase Order Reference</th><td>${data.poReference}</td></tr>` : ""}
        <tr><th>Payment Amount</th><td class="mono" style="font-size:14px;font-weight:bold">${fmt(data.paymentAmount)}</td></tr>
        <tr><th>Payment Date</th><td>${data.paymentDate}</td></tr>
        ${data.paymentMode ? `<tr><th>Payment Mode</th><td>${data.paymentMode}</td></tr>` : ""}
        ${data.bankReference ? `<tr><th>Bank Reference / UTR</th><td class="mono">${data.bankReference}</td></tr>` : ""}
        ${data.projectName ? `<tr><th>Linked Project</th><td>${data.projectName}</td></tr>` : ""}
        ${data.grantName ? `<tr><th>Grant</th><td>${data.grantName}</td></tr>` : ""}
        ${data.trancheName ? `<tr><th>Tranche</th><td>${data.trancheName}</td></tr>` : ""}
      </tbody>
    </table>

    <p style="margin-top:24px;font-size:12px;color:#555">
      This is to certify that a payment of <strong>${fmt(data.paymentAmount)}</strong> has been made to 
      <strong>${data.vendorName}</strong>${data.invoiceNumber ? ` against invoice <strong>${data.invoiceNumber}</strong>` : ""} 
      on <strong>${data.paymentDate}</strong>${data.paymentMode ? ` via <strong>${data.paymentMode}</strong>` : ""}.
    </p>

    <div class="sig-block">
      <div>
        <p>________________</p>
        <p><strong>Company Authorized Signatory</strong></p>
        <p>${data.companyName}</p>
      </div>
      <div>
        <p>________________</p>
        <p><strong>Vendor Acknowledgement</strong></p>
        <p>${data.vendorName}</p>
        <p style="font-size:10px;color:#999">(Stamp & Signature)</p>
      </div>
    </div>
  `;

  openPrintWindow(html, `PaymentAck-${data.vendorName}-${data.paymentDate}`);
}
