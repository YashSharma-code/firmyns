/**
 * Portfolio Auto-Report PDF generator.
 * Creates a comprehensive multi-page HTML report and triggers browser print / Save as PDF.
 */
import type { PortfolioReportData, StartupReport } from "./portfolio-report-data";

const fmt = (n: number) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n);

const pct = (n: number) => `${n}%`;

const styles = `
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 30px 40px; color: #1a1a1a; font-size: 12px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #1e3a5f; }
  h2 { font-size: 16px; color: #1e3a5f; margin: 28px 0 10px; padding-bottom: 4px; border-bottom: 2px solid #2563eb; }
  h3 { font-size: 13px; color: #374151; margin: 14px 0 6px; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 12px; }
  th, td { border: 1px solid #d1d5db; padding: 5px 8px; text-align: left; font-size: 11px; }
  th { background: #eff6ff; font-weight: 600; color: #1e3a5f; }
  .text-right { text-align: right; }
  .mono { font-family: 'Courier New', monospace; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 3px solid #2563eb; padding-bottom: 14px; }
  .header-right { text-align: right; color: #6b7280; font-size: 11px; }
  .summary-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin: 14px 0; }
  .summary-card { background: #f0f9ff; border: 1px solid #bfdbfe; border-radius: 6px; padding: 10px 14px; }
  .summary-card .label { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #6b7280; margin-bottom: 2px; }
  .summary-card .value { font-size: 18px; font-weight: 700; color: #1e3a5f; }
  .summary-card .sub { font-size: 10px; color: #6b7280; }
  .risk-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px 14px; margin: 10px 0; }
  .risk-box .risk-title { font-weight: 600; color: #991b1b; font-size: 12px; margin-bottom: 4px; }
  .risk-item { color: #7f1d1d; font-size: 11px; padding: 2px 0; }
  .startup-section { page-break-inside: avoid; margin-bottom: 30px; border: 1px solid #e5e7eb; border-radius: 8px; padding: 16px; }
  .startup-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
  .startup-name { font-size: 15px; font-weight: 700; color: #1e3a5f; }
  .badge { display: inline-block; padding: 2px 8px; border-radius: 10px; font-size: 10px; font-weight: 600; }
  .badge-green { background: #dcfce7; color: #166534; }
  .badge-red { background: #fef2f2; color: #991b1b; }
  .badge-yellow { background: #fef9c3; color: #854d0e; }
  .badge-blue { background: #dbeafe; color: #1e40af; }
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
  .progress-bar { background: #e5e7eb; border-radius: 4px; height: 8px; overflow: hidden; }
  .progress-fill { background: #2563eb; height: 100%; border-radius: 4px; }
  .meta-row { display: flex; gap: 16px; font-size: 11px; color: #6b7280; margin-bottom: 6px; }
  .meta-row span { display: flex; align-items: center; gap: 3px; }
  .footer { margin-top: 30px; padding-top: 10px; border-top: 1px solid #d1d5db; text-align: center; color: #9ca3af; font-size: 10px; }
  @media print { body { margin: 15px; padding: 15px; } .startup-section { page-break-inside: avoid; } }
  @page { size: A4; margin: 15mm; }
`;

function renderStartup(s: StartupReport, idx: number): string {
  const founderStr = s.founders.length > 0
    ? s.founders.map(f => `${f.name}${f.designation ? ` (${f.designation})` : ""}`).join(", ")
    : "Not specified";

  const msProgress = s.milestones.total > 0 ? Math.round((s.milestones.completed / s.milestones.total) * 100) : 0;
  const compRate = s.compliance.total > 0 ? Math.round((s.compliance.completed / s.compliance.total) * 100) : 0;

  const riskHtml = s.riskFlags.length > 0
    ? `<div class="risk-box"><div class="risk-title">⚠ Risk Flags</div>${s.riskFlags.map(r => `<div class="risk-item">• ${r}</div>`).join("")}</div>`
    : `<div style="color:#166534;font-size:11px;margin:4px 0">✓ No risk flags detected</div>`;

  const fundingRows = s.funding.rounds.map(r => `<tr><td>${r.round_name}</td><td class="text-right mono">${fmt(r.amount_raised)}</td><td>${r.date}</td></tr>`).join("");
  const grantRows = s.funding.grants.map(g => `<tr><td>${g.grant_name}</td><td class="text-right mono">${fmt(g.sanctioned_amount)}</td><td><span class="badge ${g.status === 'active' ? 'badge-green' : 'badge-yellow'}">${g.status}</span></td></tr>`).join("");

  const milestoneRows = s.milestones.items.map(m => `<tr><td>${m.title}</td><td><span class="badge ${m.status === 'completed' ? 'badge-green' : m.status === 'in_progress' ? 'badge-blue' : 'badge-yellow'}">${m.status}</span></td><td>${m.due_date || "—"}</td><td class="text-right">${m.completion_percent}%</td></tr>`).join("");

  const compRows = s.compliance.items.map(c => `<tr><td>${c.name}</td><td>${c.category}</td><td><span class="badge ${c.status === 'overdue' ? 'badge-red' : 'badge-yellow'}">${c.status}</span></td><td>${c.due_date}</td></tr>`).join("");

  const docCatList = Object.entries(s.documents.categories).map(([cat, count]) => `${cat}: ${count}`).join(", ") || "None";

  const activityRows = s.activities.items.map(a => `<tr><td>${a.action}</td><td>${a.entity_type}</td><td>${a.entity_label || "—"}</td><td>${new Date(a.created_at).toLocaleDateString("en-IN")}</td></tr>`).join("");

  const profileMeta = [];
  if (s.profile?.sector) profileMeta.push(`Sector: ${s.profile.sector}`);
  if (s.profile?.stage) profileMeta.push(`Stage: ${s.profile.stage}`);
  if (s.profile?.business_model) profileMeta.push(`Model: ${s.profile.business_model}`);

  const profileHtml = profileMeta.length > 0 || s.profile?.value_proposition
    ? `<div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:8px 12px;margin-bottom:8px">
        ${profileMeta.length > 0 ? `<p style="font-size:11px;margin:0 0 2px;color:#475569">${profileMeta.join(" · ")}</p>` : ""}
        ${s.profile?.value_proposition ? `<p style="font-size:11px;margin:0;color:#334155"><em>${s.profile.value_proposition}</em></p>` : ""}
      </div>`
    : "";

  return `
    <div class="startup-section">
      <div class="startup-header">
        <div>
          <div class="startup-name">${idx + 1}. ${s.company.name}</div>
          <div class="meta-row">
            ${s.company.industry_type ? `<span>🏭 ${s.company.industry_type}</span>` : ""}
            ${s.company.cin ? `<span>CIN: ${s.company.cin}</span>` : ""}
            ${s.company.website ? `<span>🌐 ${s.company.website}</span>` : ""}
          </div>
        </div>
        <div>
          ${s.riskFlags.length > 0 ? `<span class="badge badge-red">${s.riskFlags.length} Risk(s)</span>` : `<span class="badge badge-green">Healthy</span>`}
        </div>
      </div>

      ${profileHtml}

      <h3>Founders & Team</h3>
      <p style="margin:0"><strong>Founders:</strong> ${founderStr}</p>
      ${s.founders.filter(f => f.email).length > 0 ? `<p style="margin:1px 0;font-size:10px;color:#6b7280">Contact: ${s.founders.filter(f => f.email).map(f => `${f.name} &lt;${f.email}&gt;`).join(", ")}</p>` : ""}
      <p style="margin:2px 0;font-size:11px">Team: ${s.team.activeEmployees} active / ${s.team.totalEmployees} total · ${s.team.recentHires} recent hire(s)</p>

      <div class="two-col">
        <div>
          <h3>Funding Received</h3>
          ${s.funding.rounds.length > 0 ? `<table><thead><tr><th>Round</th><th class="text-right">Amount</th><th>Date</th></tr></thead><tbody>${fundingRows}</tbody></table>` : "<p style='font-size:11px;color:#6b7280'>No funding rounds recorded</p>"}
          ${s.funding.grants.length > 0 ? `<h3>Grants</h3><table><thead><tr><th>Grant</th><th class="text-right">Sanctioned</th><th>Status</th></tr></thead><tbody>${grantRows}</tbody></table>` : ""}
          <p style="font-size:11px"><strong>Total Received:</strong> <span class="mono">${fmt(s.funding.totalReceived)}</span> · <strong>Utilized:</strong> <span class="mono">${fmt(s.funding.totalUtilized)}</span></p>
        </div>
        <div>
          <h3>Milestones (${s.milestones.completed}/${s.milestones.total} completed)</h3>
          <div class="progress-bar"><div class="progress-fill" style="width:${msProgress}%"></div></div>
          <p style="font-size:10px;color:#6b7280;margin:2px 0">${msProgress}% complete · ${s.milestones.delayed} delayed</p>
          ${s.milestones.items.length > 0 ? `<table><thead><tr><th>Milestone</th><th>Status</th><th>Due</th><th class="text-right">%</th></tr></thead><tbody>${milestoneRows}</tbody></table>` : ""}
        </div>
      </div>

      <div class="two-col">
        <div>
          <h3>Compliance (${compRate}%)</h3>
          <div class="progress-bar"><div class="progress-fill" style="width:${compRate}%;background:${compRate >= 80 ? '#16a34a' : compRate >= 50 ? '#ca8a04' : '#dc2626'}"></div></div>
          <p style="font-size:10px;color:#6b7280;margin:2px 0">${s.compliance.completed} done · ${s.compliance.overdue} overdue · ${s.compliance.pending} pending</p>
          ${compRows ? `<table><thead><tr><th>Item</th><th>Category</th><th>Status</th><th>Due</th></tr></thead><tbody>${compRows}</tbody></table>` : ""}
        </div>
        <div>
          <h3>Documents (${s.documents.total})</h3>
          <p style="font-size:11px">${docCatList}</p>
          <h3>Recent Activities</h3>
          ${activityRows ? `<table><thead><tr><th>Action</th><th>Type</th><th>Label</th><th>Date</th></tr></thead><tbody>${activityRows}</tbody></table>` : `<p style="font-size:11px;color:#6b7280">No recent activities</p>`}
        </div>
      </div>

      ${riskHtml}
    </div>
  `;
}

export function generatePortfolioReportPDF(data: PortfolioReportData) {
  const { summary } = data;
  const utilPct = summary.totalFundsReceived > 0 ? Math.round((summary.totalFundsUtilized / summary.totalFundsReceived) * 100) : 0;

  const riskSection = summary.upcomingRisks.length > 0
    ? `<div class="risk-box"><div class="risk-title">⚠ Portfolio-Wide Risks (${summary.upcomingRisks.length})</div>${summary.upcomingRisks.map(r => `<div class="risk-item">• ${r}</div>`).join("")}</div>`
    : "";

  const startupsHtml = data.startups.map((s, i) => renderStartup(s, i)).join("");

  const html = `
    <div class="header">
      <div>
        <h1>INCUBATOR PORTFOLIO REPORT</h1>
        <p style="color:#6b7280;margin:2px 0">${summary.reportPeriod}</p>
      </div>
      <div class="header-right">
        <p>Generated: ${summary.generatedAt}</p>
        <p>Auto-generated from platform data</p>
        <p>No manual data entry required</p>
      </div>
    </div>

    <h2>Portfolio Summary</h2>
    <div class="summary-grid">
      <div class="summary-card">
        <div class="label">Total Startups</div>
        <div class="value">${summary.totalStartups}</div>
        <div class="sub">${summary.activeStartups} active · ${summary.inactiveStartups} inactive</div>
      </div>
      <div class="summary-card">
        <div class="label">Total Funds Received</div>
        <div class="value mono">${fmt(summary.totalFundsReceived)}</div>
        <div class="sub">Utilized: ${fmt(summary.totalFundsUtilized)} (${utilPct}%)</div>
      </div>
      <div class="summary-card">
        <div class="label">Milestone Completion</div>
        <div class="value">${pct(summary.overallMilestoneCompletion)}</div>
        <div class="sub">Across all startups</div>
      </div>
      <div class="summary-card">
        <div class="label">Compliance Rate</div>
        <div class="value">${pct(summary.overallComplianceRate)}</div>
        <div class="sub">Across all startups</div>
      </div>
    </div>

    ${riskSection}

    <h2>Startup-wise Detailed Report</h2>
    ${startupsHtml}

    <div class="footer">
      <p>This report was auto-generated from platform records. No manual data entry was performed.</p>
      <p>Incubator Portfolio Report · ${summary.reportPeriod} · Generated ${summary.generatedAt}</p>
    </div>
  `;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>Portfolio Report - ${summary.reportPeriod}</title><style>${styles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 600);
}
