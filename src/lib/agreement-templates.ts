// Agreement template definitions with placeholder content
export interface TemplateField {
  key: string;
  label: string;
  type: "text" | "date" | "number" | "textarea" | "select";
  placeholder?: string;
  options?: string[];
  required?: boolean;
}

export interface AgreementTemplate {
  id: string;
  title: string;
  description: string;
  category: string;
  fields: TemplateField[];
  generateContent: (values: Record<string, string>) => string;
}

const COMMON_FIELDS: TemplateField[] = [
  { key: "company_name", label: "Company Name", type: "text", required: true, placeholder: "e.g. Wattcycle Private Limited" },
  { key: "company_address", label: "Registered Address", type: "text", placeholder: "Registered office address" },
  { key: "effective_date", label: "Effective Date", type: "date", required: true },
];

export const AGREEMENT_TEMPLATES: AgreementTemplate[] = [
  {
    id: "founders_agreement",
    title: "Founders Agreement",
    description: "Defines roles, responsibilities, IP assignment, exit terms, and decision-making between co-founders.",
    category: "Founders",
    fields: [
      ...COMMON_FIELDS,
      { key: "founder_1_name", label: "Founder 1 — Full Name", type: "text", required: true },
      { key: "founder_1_role", label: "Founder 1 — Role / Title", type: "text", placeholder: "e.g. CEO & Co-Founder" },
      { key: "founder_1_equity", label: "Founder 1 — Equity %", type: "number", placeholder: "e.g. 60" },
      { key: "founder_2_name", label: "Founder 2 — Full Name", type: "text", required: true },
      { key: "founder_2_role", label: "Founder 2 — Role / Title", type: "text", placeholder: "e.g. CTO & Co-Founder" },
      { key: "founder_2_equity", label: "Founder 2 — Equity %", type: "number", placeholder: "e.g. 40" },
      { key: "vesting_period", label: "Vesting Period (years)", type: "select", options: ["3", "4", "5"] },
      { key: "cliff_months", label: "Cliff Period (months)", type: "select", options: ["6", "12", "18"] },
      { key: "non_compete_months", label: "Non-Compete (months)", type: "select", options: ["6", "12", "18", "24"] },
      { key: "dispute_city", label: "Arbitration City", type: "text", placeholder: "e.g. Bengaluru" },
    ],
    generateContent: (v) => `# FOUNDERS AGREEMENT

**⚠️ DISCLAIMER: This is a template for reference purposes only. Please consult with a qualified legal professional before executing any agreement.**

---

**THIS FOUNDERS AGREEMENT** ("Agreement") is entered into on **${v.effective_date || "[DATE]"}**

**BETWEEN:**

1. **${v.founder_1_name || "[Founder 1 Name]"}**, ("Founder 1")
2. **${v.founder_2_name || "[Founder 2 Name]"}**, ("Founder 2")

(collectively referred to as the "Founders")

**FOR:** ${v.company_name || "[Company Name]"}, a company incorporated/to be incorporated under the Companies Act, 2013, having its registered office at ${v.company_address || "[Address]"} ("Company")

---

## 1. ROLES AND RESPONSIBILITIES

1.1 **${v.founder_1_name || "Founder 1"}** shall serve as **${v.founder_1_role || "[Title]"}** and shall be responsible for:
   - [Define primary responsibilities]
   - Overall business strategy and vision
   - External stakeholder relationships

1.2 **${v.founder_2_name || "Founder 2"}** shall serve as **${v.founder_2_role || "[Title]"}** and shall be responsible for:
   - [Define primary responsibilities]
   - Technical architecture and product development
   - Engineering team leadership

1.3 All major decisions (defined as those involving expenditure exceeding ₹[Amount] or strategic direction changes) require unanimous consent of all Founders.

## 2. EQUITY ALLOCATION

2.1 The equity shall be allocated as follows:
   - ${v.founder_1_name || "Founder 1"}: **${v.founder_1_equity || "[X]"}%**
   - ${v.founder_2_name || "Founder 2"}: **${v.founder_2_equity || "[X]"}%**

2.2 The equity allocation is subject to the vesting schedule described in Section 3.

## 3. VESTING SCHEDULE

3.1 Each Founder's equity shall vest over a period of **${v.vesting_period || "4"} years** with a **${v.cliff_months || "12"}-month cliff**.

3.2 After the cliff period, equity shall vest monthly on a pro-rata basis.

3.3 Upon termination for cause, unvested equity shall be forfeited and returned to the Company's ESOP pool.

## 4. INTELLECTUAL PROPERTY

4.1 All intellectual property created by the Founders in relation to the Company's business shall be the exclusive property of the Company.

4.2 Each Founder hereby assigns all rights, title, and interest in any IP created during their tenure to the Company.

4.3 Prior IP brought into the Company shall be licensed to the Company on a perpetual, royalty-free basis as detailed in Schedule A.

## 5. CONFIDENTIALITY

5.1 Each Founder agrees to maintain strict confidentiality regarding all proprietary information of the Company.

5.2 This obligation shall survive termination of this Agreement for a period of 3 years.

## 6. NON-COMPETE AND NON-SOLICITATION

6.1 During the term and for **${v.non_compete_months || "12"} months** thereafter, no Founder shall:
   - Engage in any business that directly competes with the Company
   - Solicit employees, customers, or partners of the Company

## 7. EXIT AND TRANSFER

7.1 No Founder may transfer shares without offering the right of first refusal to the other Founder(s).

7.2 If a Founder voluntarily exits within the first 2 years, unvested shares are forfeited.

7.3 In case of involuntary exit (disability, death), vesting shall accelerate on a pro-rata basis.

## 8. DEADLOCK RESOLUTION

8.1 In the event of a deadlock on major decisions, the Founders shall first attempt mediation.

8.2 If mediation fails within 30 days, the matter shall be referred to arbitration under the Arbitration and Conciliation Act, 1996, with the seat at **${v.dispute_city || "[City]"}**.

## 9. GENERAL PROVISIONS

9.1 **Governing Law:** This Agreement is governed by the laws of India.

9.2 **Entire Agreement:** This constitutes the entire agreement between the Founders.

9.3 **Amendment:** No amendment shall be effective unless in writing and signed by all Founders.

---

**SIGNED BY:**

**${v.founder_1_name || "Founder 1"}**
Signature: _________________________
Date: _________________________

**${v.founder_2_name || "Founder 2"}**
Signature: _________________________
Date: _________________________

**Witness 1:**
Name: _________________________
Signature: _________________________

**Witness 2:**
Name: _________________________
Signature: _________________________
`,
  },

  {
    id: "sha",
    title: "Shareholder Agreement (SHA)",
    description: "Governs shareholder rights including drag-along, tag-along, anti-dilution, board composition, and protective provisions.",
    category: "Equity",
    fields: [
      ...COMMON_FIELDS,
      { key: "total_shares", label: "Total Authorized Shares", type: "number", placeholder: "e.g. 10000" },
      { key: "promoter_names", label: "Promoter Names (comma-separated)", type: "text", required: true },
      { key: "investor_name", label: "Investor Name (if applicable)", type: "text" },
      { key: "investor_shares", label: "Investor Share %", type: "number" },
      { key: "board_size", label: "Board Size", type: "select", options: ["3", "5", "7"] },
      { key: "investor_board_seats", label: "Investor Board Seats", type: "select", options: ["0", "1", "2"] },
      { key: "reserved_matters_threshold", label: "Reserved Matters Threshold (₹)", type: "number", placeholder: "e.g. 500000" },
      { key: "governing_state", label: "Governing State", type: "text", placeholder: "e.g. Karnataka" },
    ],
    generateContent: (v) => `# SHAREHOLDER AGREEMENT

**⚠️ DISCLAIMER: This is a template for reference purposes only. Please consult with a qualified legal professional before executing any agreement.**

---

**THIS SHAREHOLDER AGREEMENT** ("Agreement") is entered into on **${v.effective_date || "[DATE]"}**

**BETWEEN:**

1. **The Promoters:** ${v.promoter_names || "[Promoter Names]"}
2. ${v.investor_name ? `**The Investor:** ${v.investor_name}` : "[Investor Name, if applicable]"}
3. **The Company:** ${v.company_name || "[Company Name]"}, having its registered office at ${v.company_address || "[Address]"}

---

## 1. SHARE CAPITAL

1.1 The authorized share capital consists of **${v.total_shares || "[X]"}** equity shares.

1.2 The shareholding pattern as of the date of this Agreement:
   - Promoters: ${100 - Number(v.investor_shares || 0)}%
   - Investor(s): ${v.investor_shares || "0"}%

## 2. BOARD COMPOSITION

2.1 The Board shall consist of **${v.board_size || "3"}** directors.

2.2 The Promoters shall nominate ${Number(v.board_size || 3) - Number(v.investor_board_seats || 0)} director(s).

2.3 The Investor shall have the right to nominate **${v.investor_board_seats || "0"}** director(s).

## 3. RESERVED MATTERS

3.1 The following matters require prior written consent of shareholders holding at least 75% of the shares:
   - Any single expenditure exceeding ₹${v.reserved_matters_threshold || "[Amount]"}
   - Issuance of new shares or convertible instruments
   - Change in the nature of business
   - Merger, acquisition, or dissolution
   - Related-party transactions exceeding ₹[Amount]
   - Amendment to Articles of Association
   - Declaration of dividends

## 4. ANTI-DILUTION PROTECTION

4.1 In the event of a down-round, investors shall receive weighted-average anti-dilution protection.

4.2 This protection does not apply to ESOP issuances up to [X]% of fully diluted capital.

## 5. PRE-EMPTIVE RIGHTS

5.1 Each shareholder shall have the right to participate in any new issuance of securities on a pro-rata basis.

5.2 The Company shall provide 30 days written notice before any proposed issuance.

## 6. TRANSFER RESTRICTIONS

### 6.1 Right of First Refusal (ROFR)
Any shareholder wishing to transfer shares must first offer them to existing shareholders at the same price and terms.

### 6.2 Tag-Along Rights
If a Promoter sells more than 50% of their holdings, minority shareholders have the right to sell their shares on the same terms.

### 6.3 Drag-Along Rights
If shareholders holding 75% or more agree to sell, they may compel remaining shareholders to sell on the same terms.

## 7. INFORMATION RIGHTS

7.1 The Company shall provide quarterly financial statements, annual audited accounts, and board meeting minutes to all shareholders.

## 8. CONFIDENTIALITY

8.1 All parties shall maintain the confidentiality of this Agreement and all Company information.

## 9. DISPUTE RESOLUTION

9.1 Disputes shall be resolved by arbitration under the Arbitration and Conciliation Act, 1996.

9.2 Seat of arbitration: ${v.governing_state || "[State]"}, India.

---

**SIGNED BY:**

[Signature blocks for all parties]
`,
  },

  {
    id: "vesting_schedule",
    title: "Vesting Schedule Agreement",
    description: "Standard equity vesting agreement with cliff period, monthly vesting, acceleration triggers, and termination provisions.",
    category: "Equity",
    fields: [
      ...COMMON_FIELDS,
      { key: "grantee_name", label: "Grantee Name", type: "text", required: true },
      { key: "grantee_role", label: "Grantee Role", type: "text", placeholder: "e.g. Co-Founder & CTO" },
      { key: "total_shares", label: "Total Shares Granted", type: "number", required: true },
      { key: "share_price", label: "Exercise Price per Share (₹)", type: "number", placeholder: "e.g. 10" },
      { key: "vesting_years", label: "Vesting Period (years)", type: "select", options: ["3", "4", "5"] },
      { key: "cliff_months", label: "Cliff Period (months)", type: "select", options: ["6", "12", "18"] },
      { key: "acceleration_trigger", label: "Acceleration Trigger", type: "select", options: ["Single trigger (change of control)", "Double trigger (change of control + termination)", "No acceleration"] },
    ],
    generateContent: (v) => `# EQUITY VESTING SCHEDULE AGREEMENT

**⚠️ DISCLAIMER: This is a template for reference purposes only. Please consult with a qualified legal professional before executing any agreement.**

---

**Date:** ${v.effective_date || "[DATE]"}

**Company:** ${v.company_name || "[Company Name]"}

**Grantee:** ${v.grantee_name || "[Name]"}, ${v.grantee_role || "[Role]"}

---

## 1. GRANT DETAILS

| Detail | Value |
|--------|-------|
| Total Shares Granted | ${v.total_shares || "[X]"} equity shares |
| Exercise Price | ₹${v.share_price || "[X]"} per share |
| Vesting Period | ${v.vesting_years || "4"} years |
| Cliff Period | ${v.cliff_months || "12"} months |
| Vesting Commencement | ${v.effective_date || "[DATE]"} |

## 2. VESTING SCHEDULE

2.1 **Cliff:** No shares vest during the first **${v.cliff_months || "12"} months** (the "Cliff Period").

2.2 **Cliff Vesting:** Upon completion of the Cliff Period, **${Math.round(Number(v.total_shares || 100) * Number(v.cliff_months || 12) / (Number(v.vesting_years || 4) * 12))}** shares shall vest immediately.

2.3 **Monthly Vesting:** After the Cliff Period, remaining shares vest in equal monthly installments over the remaining **${(Number(v.vesting_years || 4) * 12) - Number(v.cliff_months || 12)} months**.

2.4 Monthly vesting amount: **${Math.round((Number(v.total_shares || 100) - Math.round(Number(v.total_shares || 100) * Number(v.cliff_months || 12) / (Number(v.vesting_years || 4) * 12))) / ((Number(v.vesting_years || 4) * 12) - Number(v.cliff_months || 12)))}** shares per month (approximately).

## 3. VESTING TIMELINE

| Period | Cumulative Vested | Percentage |
|--------|------------------|------------|
| Month ${v.cliff_months || "12"} (Cliff) | ${Math.round(Number(v.total_shares || 100) * Number(v.cliff_months || 12) / (Number(v.vesting_years || 4) * 12))} shares | ${Math.round(Number(v.cliff_months || 12) / (Number(v.vesting_years || 4) * 12) * 100)}% |
| Year 2 | ${Math.round(Number(v.total_shares || 100) * 2 / Number(v.vesting_years || 4))} shares | ${Math.round(2 / Number(v.vesting_years || 4) * 100)}% |
| Year 3 | ${Math.round(Number(v.total_shares || 100) * 3 / Number(v.vesting_years || 4))} shares | ${Math.round(3 / Number(v.vesting_years || 4) * 100)}% |
| Year ${v.vesting_years || "4"} | ${v.total_shares || "[X]"} shares | 100% |

## 4. EXERCISE

4.1 Vested shares may be exercised at the Exercise Price at any time within 10 years of the grant date.

4.2 Upon termination, vested but unexercised shares must be exercised within 90 days.

## 5. ACCELERATION

5.1 **Trigger:** ${v.acceleration_trigger || "No acceleration"}

${v.acceleration_trigger?.includes("Single") ? "5.2 Upon a Change of Control event (defined as sale of >50% shares or substantially all assets), 100% of unvested shares shall immediately vest." : ""}
${v.acceleration_trigger?.includes("Double") ? "5.2 Upon a Change of Control event followed by involuntary termination within 12 months, 100% of unvested shares shall immediately vest." : ""}

## 6. TERMINATION

6.1 **Voluntary Resignation:** Unvested shares are forfeited. Vested shares may be exercised within 90 days.

6.2 **Termination for Cause:** All unvested shares are forfeited. Company has the right to repurchase vested shares at the lower of Exercise Price or Fair Market Value.

6.3 **Termination without Cause:** Pro-rata acceleration of an additional 6 months' vesting.

6.4 **Death or Disability:** Full acceleration of all unvested shares.

---

**ACCEPTED AND AGREED:**

**${v.grantee_name || "[Grantee Name]"}**
Signature: _________________________
Date: _________________________

**For ${v.company_name || "[Company Name]"}**
Authorized Signatory: _________________________
Date: _________________________
`,
  },

  {
    id: "nda_ip",
    title: "NDA & IP Assignment",
    description: "Combined Mutual Non-Disclosure Agreement and Intellectual Property Assignment for employees, contractors, and advisors.",
    category: "IP & Confidentiality",
    fields: [
      ...COMMON_FIELDS,
      { key: "party_name", label: "Second Party Name", type: "text", required: true },
      { key: "party_type", label: "Party Type", type: "select", options: ["Employee", "Contractor", "Advisor", "Consultant"], required: true },
      { key: "party_address", label: "Second Party Address", type: "text" },
      { key: "scope_of_work", label: "Scope of Engagement", type: "textarea", placeholder: "Brief description of work..." },
      { key: "confidentiality_years", label: "Confidentiality Period (years)", type: "select", options: ["2", "3", "5", "Perpetual"] },
      { key: "governing_city", label: "Jurisdiction City", type: "text", placeholder: "e.g. Mumbai" },
    ],
    generateContent: (v) => `# MUTUAL NON-DISCLOSURE AND INTELLECTUAL PROPERTY ASSIGNMENT AGREEMENT

**⚠️ DISCLAIMER: This is a template for reference purposes only. Please consult with a qualified legal professional before executing any agreement.**

---

**THIS AGREEMENT** is entered into on **${v.effective_date || "[DATE]"}**

**BETWEEN:**

1. **${v.company_name || "[Company Name]"}**, having its registered office at ${v.company_address || "[Address]"} ("Company")

2. **${v.party_name || "[Party Name]"}**, ${v.party_type || "[Type]"}, residing at ${v.party_address || "[Address]"} ("${v.party_type || "Party"}")

---

## PART A: NON-DISCLOSURE AGREEMENT

### 1. DEFINITION OF CONFIDENTIAL INFORMATION

1.1 "Confidential Information" means any and all information disclosed by either party, including but not limited to:
   - Business plans, strategies, and financial information
   - Technical data, algorithms, source code, and architecture
   - Customer lists, pricing, and marketing strategies
   - Trade secrets and proprietary processes
   - Employee and contractor information
   - Any information marked as "Confidential" or that a reasonable person would consider confidential

1.2 Confidential Information does **not** include information that:
   - Is or becomes publicly available through no fault of the receiving party
   - Was known to the receiving party prior to disclosure
   - Is independently developed without use of Confidential Information
   - Is received from a third party without breach of obligation

### 2. OBLIGATIONS

2.1 Each party agrees to:
   - Hold all Confidential Information in strict confidence
   - Not disclose Confidential Information to any third party without prior written consent
   - Use Confidential Information solely for the purpose of ${v.scope_of_work || "[stated engagement]"}
   - Protect Confidential Information with at least the same degree of care used for its own confidential information

2.2 Disclosure is permitted to employees/contractors who need to know, provided they are bound by similar confidentiality obligations.

### 3. TERM

3.1 This NDA shall remain in effect for **${v.confidentiality_years || "3"} years** from the date of this Agreement${v.confidentiality_years === "Perpetual" ? " and shall survive indefinitely" : ""}.

3.2 Upon termination, each party shall return or destroy all Confidential Information.

---

## PART B: INTELLECTUAL PROPERTY ASSIGNMENT

### 4. SCOPE

4.1 This section applies to all work performed by the ${v.party_type || "Party"} in connection with: ${v.scope_of_work || "[Scope of work]"}

### 5. ASSIGNMENT OF IP

5.1 The ${v.party_type || "Party"} hereby irrevocably assigns to the Company all right, title, and interest in:
   - All inventions, discoveries, and improvements
   - All copyrights, including source code, documentation, and designs
   - All trade secrets and know-how
   - All patent rights and applications
   - All other intellectual property rights

created during or arising from the engagement with the Company.

5.2 The ${v.party_type || "Party"} agrees to execute any documents necessary to perfect the Company's ownership of such IP.

### 6. PRIOR INVENTIONS

6.1 The ${v.party_type || "Party"} has disclosed in **Schedule A** all prior inventions that are excluded from this Agreement.

6.2 If no Schedule A is attached, the ${v.party_type || "Party"} represents that no prior inventions exist.

### 7. MORAL RIGHTS

7.1 To the extent permitted by law, the ${v.party_type || "Party"} waives all moral rights in works created for the Company.

### 8. NO LICENSE

8.1 Nothing in this Agreement grants either party any rights in the other's pre-existing IP, except as expressly stated.

---

## GENERAL PROVISIONS

### 9. REMEDIES

9.1 Both parties acknowledge that breach may cause irreparable harm and agree that injunctive relief may be sought.

### 10. GOVERNING LAW

10.1 This Agreement is governed by the laws of India.

10.2 Disputes shall be subject to the exclusive jurisdiction of courts in **${v.governing_city || "[City]"}**.

---

**SIGNED BY:**

**For ${v.company_name || "[Company Name]"}**
Name: _________________________
Title: _________________________
Signature: _________________________
Date: _________________________

**${v.party_name || "[Party Name]"}**
Signature: _________________________
Date: _________________________

---

**SCHEDULE A — Prior Inventions**

| # | Description | Date | Status |
|---|-------------|------|--------|
| 1 | [Description] | [Date] | [Owned/Licensed] |
| | | | |

*If none, write "NONE"*
`,
  },
];
