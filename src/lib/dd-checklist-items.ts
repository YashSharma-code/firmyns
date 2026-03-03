export interface DDChecklistItem {
  key: string;
  label: string;
  category: string;
  subcategory?: string;
  isCritical: boolean;
  hasExpiry?: boolean;
  description?: string;
}

export const DD_CATEGORIES = [
  { id: "incorporation", label: "Incorporation & Corporate Records", icon: "Building2" },
  { id: "founder", label: "Founder & Ownership Documents", icon: "Users" },
  { id: "governance", label: "Governance & Board Documents", icon: "Gavel" },
  { id: "financial", label: "Financial Documents", icon: "IndianRupee" },
  { id: "commercial", label: "Commercial & Operational", icon: "Briefcase" },
  { id: "technology", label: "Technology & IP", icon: "Cpu" },
  { id: "extra", label: "Additional Required Documents", icon: "ClipboardList" },
] as const;

export type DDCategoryId = typeof DD_CATEGORIES[number]["id"];

export const DD_CHECKLIST_ITEMS: DDChecklistItem[] = [
  // CATEGORY 1 — INCORPORATION & CORPORATE RECORDS
  { key: "coi", label: "Certificate of Incorporation (COI)", category: "incorporation", isCritical: true },
  { key: "pan_company", label: "PAN Card (Company)", category: "incorporation", isCritical: true },
  { key: "tan", label: "TAN", category: "incorporation", isCritical: true },
  { key: "moa", label: "Memorandum of Association (MOA)", category: "incorporation", isCritical: true },
  { key: "aoa", label: "Articles of Association (AOA)", category: "incorporation", isCritical: true },
  { key: "cin_details", label: "CIN Details", category: "incorporation", isCritical: true },
  { key: "registered_office_proof", label: "Registered Office Proof", category: "incorporation", isCritical: false },
  { key: "gst_certificate", label: "GST Registration Certificate", category: "incorporation", isCritical: true, hasExpiry: true },
  { key: "msme_udyam", label: "MSME / Udyam Registration", category: "incorporation", isCritical: false },
  { key: "share_certificates", label: "Share Certificates Issued to Founders", category: "incorporation", subcategory: "Ownership Records", isCritical: true },
  { key: "pas3_filings", label: "Share Allotment Records (PAS-3)", category: "incorporation", subcategory: "Ownership Records", isCritical: true },
  { key: "cap_table_link", label: "Cap Table (linked to Ownership module)", category: "incorporation", subcategory: "Ownership Records", isCritical: true, description: "Auto-linked from Ownership & Investment module" },

  // CATEGORY 2 — FOUNDER & OWNERSHIP DOCUMENTS
  { key: "founder_sha", label: "Founder / Shareholders Agreement", category: "founder", isCritical: true },
  { key: "vesting_agreement", label: "Vesting Agreement (4yr / 1yr cliff)", category: "founder", isCritical: true },
  { key: "ip_assignment", label: "IP Assignment Agreement", category: "founder", isCritical: true },
  { key: "nda_confidentiality", label: "Confidentiality Agreement (NDA)", category: "founder", isCritical: true },
  { key: "non_compete", label: "Non-compete Agreement", category: "founder", isCritical: false },

  // CATEGORY 3 — GOVERNANCE & BOARD DOCUMENTS
  { key: "board_minutes", label: "Board Meeting Minutes", category: "governance", isCritical: true },
  { key: "first_board_resolution", label: "First Board Meeting Resolution", category: "governance", isCritical: true },
  { key: "director_appointments", label: "Appointment of Directors", category: "governance", isCritical: true },
  { key: "auditor_appointment_adt1", label: "Auditor Appointment (ADT-1)", category: "governance", isCritical: true },
  { key: "agm_records", label: "AGM Records", category: "governance", isCritical: true },
  { key: "board_resolutions", label: "Board Resolutions", category: "governance", isCritical: false, description: "Share issuance, bank account, contracts, fundraising" },

  // CATEGORY 4 — FINANCIAL DOCUMENTS
  { key: "bank_statements", label: "Bank Statements (12–24 months)", category: "financial", isCritical: true },
  { key: "financial_statements", label: "Financial Statements (P&L, Balance Sheet)", category: "financial", isCritical: true },
  { key: "cash_flow_statement", label: "Cash Flow Statement", category: "financial", isCritical: true },
  { key: "gst_filings", label: "GST Filings", category: "financial", isCritical: true, hasExpiry: true },
  { key: "tds_filings", label: "TDS Filings", category: "financial", isCritical: true, hasExpiry: true },
  { key: "itr", label: "Income Tax Returns (ITR)", category: "financial", isCritical: true, hasExpiry: true },
  { key: "auditor_report", label: "Auditor Report", category: "financial", isCritical: true },
  { key: "expense_records", label: "Expense Records", category: "financial", isCritical: false },
  { key: "invoices_vendor_bills", label: "Invoices & Vendor Bills", category: "financial", isCritical: false },

  // CATEGORY 5 — COMMERCIAL & OPERATIONAL DOCUMENTS
  { key: "customer_contracts", label: "Customer Contracts", category: "commercial", isCritical: false },
  { key: "purchase_orders", label: "Purchase Orders", category: "commercial", isCritical: false },
  { key: "vendor_agreements", label: "Vendor Agreements", category: "commercial", isCritical: false },
  { key: "service_agreements", label: "Service Agreements", category: "commercial", isCritical: false },
  { key: "saas_subscription_terms", label: "SaaS Subscription Terms", category: "commercial", isCritical: false },
  { key: "terms_of_service", label: "Terms of Service", category: "commercial", isCritical: true },
  { key: "privacy_policy", label: "Privacy Policy", category: "commercial", isCritical: true },
  { key: "employment_agreements", label: "Employment Agreements", category: "commercial", isCritical: false },
  { key: "consultant_agreements", label: "Consultant Agreements", category: "commercial", isCritical: false },

  // CATEGORY 6 — TECHNOLOGY & IP
  { key: "source_code_ownership", label: "Source Code Repository Ownership (GitHub)", category: "technology", isCritical: true },
  { key: "developer_ip_assignment", label: "Developer IP Assignment", category: "technology", isCritical: true },
  { key: "tech_architecture_doc", label: "Technology Architecture Document", category: "technology", isCritical: false },
  { key: "data_security_policy", label: "Data Security Policy", category: "technology", isCritical: true },
  { key: "backup_policy", label: "Backup Policy", category: "technology", isCritical: false },
  { key: "access_control_policy", label: "Access Control Policy", category: "technology", isCritical: false },
  { key: "opensource_declaration", label: "Open-source Usage Declaration", category: "technology", isCritical: false },
  { key: "patent_filings", label: "Patent Filing Documents", category: "technology", isCritical: false },
  { key: "trademark_certificates", label: "Trademark Certificates", category: "technology", isCritical: false },

  // EXTRA REQUIRED DOCUMENTS
  { key: "esop_policy", label: "ESOP Policy", category: "extra", isCritical: false },
  { key: "employee_offer_letters", label: "Employee Offer Letters", category: "extra", isCritical: false },
  { key: "contractor_agreements", label: "Contractor Agreements", category: "extra", isCritical: false },
  { key: "data_protection_policy", label: "Data Protection Policy", category: "extra", isCritical: true },
  { key: "cybersecurity_policy", label: "Cybersecurity Policy", category: "extra", isCritical: false },
  { key: "founder_kyc", label: "Founder PAN / Aadhaar KYC", category: "extra", isCritical: true },
  { key: "litigation_disclosure", label: "Litigation Disclosure", category: "extra", isCritical: false },
];

export function getItemsByCategory(categoryId: string): DDChecklistItem[] {
  return DD_CHECKLIST_ITEMS.filter(item => item.category === categoryId);
}

export function getCriticalItems(): DDChecklistItem[] {
  return DD_CHECKLIST_ITEMS.filter(item => item.isCritical);
}
