/**
 * Generates a printable Investment Readiness Report PDF.
 */

interface ReadinessCheck {
  category: string;
  item: string;
  status: "pass" | "fail" | "warning";
  detail: string;
}

interface ReadinessReportInput {
  companyName: string;
  score: number;
  maxScore: number;
  checks: ReadinessCheck[];
  generatedAt: string;
}

const styles = `
  * { box-sizing: border-box; }
  body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 30px 40px; color: #1a1a1a; font-size: 12px; line-height: 1.5; }
  h1 { font-size: 22px; margin: 0 0 4px; color: #1e3a5f; }
  h2 { font-size: 15px; color: #1e3a5f; margin: 22px 0 8px; padding-bottom: 4px; border-bottom: 2px solid #2563eb; }
  table { width: 100%; border-collapse: collapse; margin: 6px 0 14px; }
  th, td { border: 1px solid #d1d5db; padding: 5px 8px; text-align: left; font-size: 11px; }
  th { background: #eff6ff; font-weight: 600; color: #1e3a5f; }
  .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; border-bottom: 3px solid #2563eb; padding-bottom: 14px; }
  .header-right { text-align: right; color: #6b7280; font-size: 11px; }
  .score-hero { display: flex; align-items: center; gap: 24px; margin: 16px 0; padding: 18px; background: #f0f9ff; border: 1px solid #bfdbfe; border-radius: 8px; }
  .score-circle { width: 90px; height: 90px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: 700; border: 5px solid; }
  .score-green { border-color: #16a34a; color: #16a34a; }
  .score-yellow { border-color: #ca8a04; color: #ca8a04; }
  .score-red { border-color: #dc2626; color: #dc2626; }
  .status-pass { color: #16a34a; font-weight: 600; }
  .status-fail { color: #dc2626; font-weight: 600; }
  .status-warning { color: #ca8a04; font-weight: 600; }
  .summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 14px 0; }
  .summary-card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 10px 14px; text-align: center; }
  .summary-card .value { font-size: 22px; font-weight: 700; color: #1e3a5f; }
  .summary-card .label { font-size: 10px; text-transform: uppercase; color: #6b7280; }
  .gap-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px; padding: 10px 14px; margin: 10px 0; }
  .gap-title { font-weight: 600; color: #991b1b; font-size: 12px; margin-bottom: 4px; }
  .gap-item { color: #7f1d1d; font-size: 11px; padding: 2px 0; }
  .footer { margin-top: 30px; padding-top: 10px; border-top: 1px solid #d1d5db; text-align: center; color: #9ca3af; font-size: 10px; }
  @media print { body { margin: 15px; padding: 15px; } }
  @page { size: A4; margin: 15mm; }
`;

export function generateReadinessReportPDF(input: ReadinessReportInput) {
  const { companyName, score, maxScore, checks, generatedAt } = input;
  const pct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const scoreClass = pct >= 80 ? "score-green" : pct >= 50 ? "score-yellow" : "score-red";
  const scoreLabel = pct >= 80 ? "Investment Ready" : pct >= 50 ? "Moderate Readiness" : "Needs Improvement";

  const categories = [...new Set(checks.map(c => c.category))];
  const passed = checks.filter(c => c.status === "pass").length;
  const warnings = checks.filter(c => c.status === "warning").length;
  const failed = checks.filter(c => c.status === "fail").length;

  const gaps = checks.filter(c => c.status === "fail");
  const gapHtml = gaps.length > 0
    ? `<div class="gap-box"><div class="gap-title">⚠ Critical Gaps (${gaps.length})</div>${gaps.map(g => `<div class="gap-item">• ${g.category}: ${g.item} — ${g.detail}</div>`).join("")}</div>`
    : `<div style="color:#16a34a;font-size:12px;margin:10px 0">✓ No critical gaps detected</div>`;

  const categorySections = categories.map(cat => {
    const catChecks = checks.filter(c => c.category === cat);
    const catPassed = catChecks.filter(c => c.status === "pass").length;
    const rows = catChecks.map(c => `<tr>
      <td>${c.item}</td>
      <td class="status-${c.status}">${c.status === "pass" ? "✓ Pass" : c.status === "warning" ? "⚠ Warning" : "✗ Fail"}</td>
      <td>${c.detail}</td>
    </tr>`).join("");
    return `<h2>${cat} (${catPassed}/${catChecks.length})</h2><table><thead><tr><th>Check</th><th>Status</th><th>Detail</th></tr></thead><tbody>${rows}</tbody></table>`;
  }).join("");

  const html = `
    <div class="header">
      <div>
        <h1>INVESTMENT READINESS REPORT</h1>
        <p style="color:#6b7280;margin:2px 0">${companyName}</p>
      </div>
      <div class="header-right">
        <p>Generated: ${generatedAt}</p>
        <p>Auto-generated from platform data</p>
      </div>
    </div>

    <div class="score-hero">
      <div class="score-circle ${scoreClass}">${pct}%</div>
      <div>
        <h2 style="margin:0;border:none;padding:0">${scoreLabel}</h2>
        <p style="margin:4px 0;font-size:12px;color:#475569">${score} of ${maxScore} checks passed</p>
      </div>
    </div>

    <div class="summary-grid">
      <div class="summary-card"><div class="value" style="color:#16a34a">${passed}</div><div class="label">Passed</div></div>
      <div class="summary-card"><div class="value" style="color:#ca8a04">${warnings}</div><div class="label">Warnings</div></div>
      <div class="summary-card"><div class="value" style="color:#dc2626">${failed}</div><div class="label">Failed</div></div>
    </div>

    ${gapHtml}

    ${categorySections}

    <div class="footer">
      <p>This report was auto-generated from platform records. Investment Readiness Report · ${companyName} · ${generatedAt}</p>
    </div>
  `;

  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(`<!DOCTYPE html><html><head><title>Readiness Report - ${companyName}</title><style>${styles}</style></head><body>${html}</body></html>`);
  win.document.close();
  setTimeout(() => win.print(), 600);
}
