import {
  FileText, Receipt, FileCheck, Building2, Users, Shield, Landmark,
  Briefcase, GraduationCap, ShoppingCart, Banknote, UserCheck,
  Award, Cpu, Package, HelpCircle,
} from "lucide-react";

export interface UploadClassification {
  value: string;
  label: string;
  group: string;
  icon: any;
  bucket: string;
  entityType: string;
  category: string;
  linkedModule: string;
  description: string;
  hasExpiry?: boolean;
  renewalDays?: number; // days before expiry to trigger reminder
}

export const classificationGroups = [
  "Bills & Expenses",
  "Corporate & Legal",
  "Governance",
  "Grant & CSR",
  "Sales & Revenue",
  "Banking & Funding",
  "HR & Payroll",
  "Licenses & Certifications",
  "Technology & IP",
  "Assets",
  "Other",
] as const;

export const classifications: UploadClassification[] = [
  // ── Bills & Expenses ──
  { value: "bill", label: "Bill / Invoice", group: "Bills & Expenses", icon: Receipt, bucket: "receipts", entityType: "expense", category: "financial", linkedModule: "finance", description: "Vendor bills, purchase invoices, expense receipts" },
  { value: "contract", label: "Contract", group: "Bills & Expenses", icon: FileCheck, bucket: "contracts", entityType: "other", category: "contracts", linkedModule: "vendors", description: "Vendor agreements, NDAs, service contracts", hasExpiry: true, renewalDays: 60 },
  { value: "bank_statement", label: "Bank Statement", group: "Bills & Expenses", icon: Building2, bucket: "audit-documents", entityType: "other", category: "financial", linkedModule: "finance", description: "Monthly bank statements for reconciliation" },

  // ── Corporate & Legal ──
  { value: "coi", label: "Certificate of Incorporation", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "COI issued by MCA/ROC" },
  { value: "moa_aoa", label: "MOA / AOA", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "Memorandum & Articles of Association" },
  { value: "pan_tan", label: "PAN / TAN Certificate", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "Company PAN or TAN card" },
  { value: "gst_certificate", label: "GST Registration Certificate", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "GSTIN registration certificate", hasExpiry: true, renewalDays: 30 },
  { value: "msme_certificate", label: "MSME / Udyam Certificate", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "Udyam / MSME registration", hasExpiry: true, renewalDays: 30 },
  { value: "share_certificate", label: "Share Certificate", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "other", category: "statutory", linkedModule: "ownership", description: "Equity share certificates issued to shareholders" },
  { value: "pas3", label: "PAS-3 Filing", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "Return of allotment filing" },
  { value: "resolution", label: "Board / Shareholder Resolution", group: "Corporate & Legal", icon: Landmark, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "Corporate resolutions — ordinary or special" },

  // ── Governance ──
  { value: "board_minutes", label: "Board Meeting Minutes", group: "Governance", icon: Shield, bucket: "audit-documents", entityType: "compliance", category: "statutory", linkedModule: "board-meetings", description: "Minutes of board meetings" },
  { value: "agm_records", label: "AGM / EGM Records", group: "Governance", icon: Shield, bucket: "audit-documents", entityType: "compliance", category: "statutory", linkedModule: "board-meetings", description: "Annual/extraordinary general meeting records" },
  { value: "roc_filing", label: "ROC Filing Receipt", group: "Governance", icon: Shield, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "compliance", description: "MCA ROC filing acknowledgements", hasExpiry: true, renewalDays: 30 },
  { value: "auditor_letter", label: "Auditor Appointment Letter", group: "Governance", icon: Shield, bucket: "audit-documents", entityType: "compliance", category: "audit", linkedModule: "compliance", description: "Statutory auditor appointment / consent letter", hasExpiry: true, renewalDays: 60 },

  // ── Grant & CSR ──
  { value: "uc", label: "Utilization Certificate (UC)", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Utilization certificate for grant funds", hasExpiry: true, renewalDays: 30 },
  { value: "soe", label: "Statement of Expenditure (SOE)", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Detailed expenditure statement for grants", hasExpiry: true, renewalDays: 30 },
  { value: "sanction_letter", label: "Sanction / Award Letter", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Grant sanction or award communication", hasExpiry: true, renewalDays: 60 },
  { value: "impact_photo", label: "Impact / Field Photo", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Photos from field / impact visits" },
  { value: "beneficiary_list", label: "Beneficiary List", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "List of grant beneficiaries" },
  { value: "attendance_sheet", label: "Attendance Sheet", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Event / training attendance records" },
  { value: "field_report", label: "Field / Progress Report", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Periodic field or progress report" },
  { value: "completion_cert", label: "Completion Certificate", group: "Grant & CSR", icon: GraduationCap, bucket: "uc-soe-reports", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Project / milestone completion certificate" },

  // ── Sales & Revenue ──
  { value: "purchase_order", label: "Purchase Order (Received)", group: "Sales & Revenue", icon: ShoppingCart, bucket: "contracts", entityType: "invoice", category: "financial", linkedModule: "sales", description: "Customer purchase orders received", hasExpiry: true, renewalDays: 14 },
  { value: "quotation", label: "Quotation / Estimate", group: "Sales & Revenue", icon: ShoppingCart, bucket: "contracts", entityType: "invoice", category: "financial", linkedModule: "sales", description: "Quotes or estimates sent to clients", hasExpiry: true, renewalDays: 7 },
  { value: "delivery_challan", label: "Delivery Challan", group: "Sales & Revenue", icon: ShoppingCart, bucket: "receipts", entityType: "invoice", category: "financial", linkedModule: "sales", description: "Goods delivery challan" },
  { value: "work_order", label: "Work Order", group: "Sales & Revenue", icon: ShoppingCart, bucket: "contracts", entityType: "invoice", category: "contracts", linkedModule: "sales", description: "Work order from client", hasExpiry: true, renewalDays: 30 },
  { value: "payment_confirmation", label: "Payment Confirmation", group: "Sales & Revenue", icon: ShoppingCart, bucket: "receipts", entityType: "invoice", category: "financial", linkedModule: "sales", description: "Payment receipt or bank confirmation" },

  // ── Banking & Funding ──
  { value: "loan_agreement", label: "Loan Agreement", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "other", category: "financial", linkedModule: "finance", description: "Bank or NBFC loan agreements", hasExpiry: true, renewalDays: 60 },
  { value: "grant_agreement", label: "Grant Agreement", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "project", category: "csr", linkedModule: "csr-grants", description: "Grant funding agreement", hasExpiry: true, renewalDays: 60 },
  { value: "investor_agreement", label: "Investor Agreement", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "other", category: "contracts", linkedModule: "ownership", description: "Investment / subscription agreement" },
  { value: "ssa", label: "SSA (Share Subscription)", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "other", category: "contracts", linkedModule: "ownership", description: "Share Subscription Agreement" },
  { value: "sha", label: "SHA (Shareholders Agreement)", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "other", category: "contracts", linkedModule: "ownership", description: "Shareholders Agreement" },
  { value: "safe_note", label: "SAFE / Convertible Note", group: "Banking & Funding", icon: Banknote, bucket: "contracts", entityType: "other", category: "contracts", linkedModule: "ownership", description: "SAFE or convertible note instrument", hasExpiry: true, renewalDays: 90 },

  // ── HR & Payroll ──
  { value: "offer_letter", label: "Offer Letter", group: "HR & Payroll", icon: UserCheck, bucket: "audit-documents", entityType: "payroll", category: "employees", linkedModule: "payroll", description: "Employee offer / appointment letter" },
  { value: "employment_agreement", label: "Employment Agreement", group: "HR & Payroll", icon: UserCheck, bucket: "contracts", entityType: "payroll", category: "employees", linkedModule: "payroll", description: "Signed employment contract", hasExpiry: true, renewalDays: 60 },
  { value: "salary_slip", label: "Salary Slip", group: "HR & Payroll", icon: UserCheck, bucket: "audit-documents", entityType: "payroll", category: "employees", linkedModule: "payroll", description: "Monthly salary / pay slip" },
  { value: "pf_esi_challan", label: "PF / ESI Challan", group: "HR & Payroll", icon: UserCheck, bucket: "compliance-filings", entityType: "payroll", category: "employees", linkedModule: "payroll", description: "PF or ESI payment challan" },
  { value: "form16", label: "Form 16 / 16A", group: "HR & Payroll", icon: UserCheck, bucket: "compliance-filings", entityType: "payroll", category: "employees", linkedModule: "payroll", description: "TDS certificate for employees" },

  // ── Licenses & Certifications ──
  { value: "pollution_noc", label: "Pollution NOC", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "Pollution control board NOC", hasExpiry: true, renewalDays: 60 },
  { value: "factory_license", label: "Factory License", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "Factory Act license", hasExpiry: true, renewalDays: 60 },
  { value: "fire_noc", label: "Fire NOC", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "Fire department NOC", hasExpiry: true, renewalDays: 60 },
  { value: "trade_license", label: "Trade License", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "Municipal trade license", hasExpiry: true, renewalDays: 30 },
  { value: "iec", label: "IEC (Import Export Code)", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "Import-export code certificate" },
  { value: "iso_cert", label: "ISO Certification", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "statutory", linkedModule: "licenses", description: "ISO quality / security certification", hasExpiry: true, renewalDays: 90 },
  { value: "trademark_cert", label: "Trademark Certificate", group: "Licenses & Certifications", icon: Award, bucket: "compliance-filings", entityType: "compliance", category: "ip", linkedModule: "technology-ip", description: "Registered trademark certificate", hasExpiry: true, renewalDays: 90 },

  // ── Technology & IP ──
  { value: "patent_filing", label: "Patent Filing", group: "Technology & IP", icon: Cpu, bucket: "audit-documents", entityType: "other", category: "ip", linkedModule: "technology-ip", description: "Patent application / grant document", hasExpiry: true, renewalDays: 90 },
  { value: "trademark_app", label: "Trademark Application", group: "Technology & IP", icon: Cpu, bucket: "audit-documents", entityType: "other", category: "ip", linkedModule: "technology-ip", description: "Trademark application receipt", hasExpiry: true, renewalDays: 60 },
  { value: "privacy_policy", label: "Privacy Policy", group: "Technology & IP", icon: Cpu, bucket: "audit-documents", entityType: "other", category: "ip", linkedModule: "technology-ip", description: "Published privacy policy document", hasExpiry: true, renewalDays: 30 },
  { value: "architecture_doc", label: "Architecture Document", group: "Technology & IP", icon: Cpu, bucket: "audit-documents", entityType: "other", category: "ip", linkedModule: "technology-ip", description: "System architecture / design docs" },
  { value: "security_policy", label: "Security Policy", group: "Technology & IP", icon: Cpu, bucket: "audit-documents", entityType: "other", category: "ip", linkedModule: "technology-ip", description: "Information security policy document", hasExpiry: true, renewalDays: 30 },

  // ── Assets ──
  { value: "equipment_invoice", label: "Equipment Invoice", group: "Assets", icon: Package, bucket: "receipts", entityType: "asset", category: "financial", linkedModule: "assets", description: "Purchase invoice for equipment / assets" },
  { value: "warranty_doc", label: "Warranty Document", group: "Assets", icon: Package, bucket: "contracts", entityType: "asset", category: "other", linkedModule: "assets", description: "Product warranty card / certificate", hasExpiry: true, renewalDays: 30 },
  { value: "amc_contract", label: "AMC Contract", group: "Assets", icon: Package, bucket: "contracts", entityType: "asset", category: "contracts", linkedModule: "assets", description: "Annual maintenance contract", hasExpiry: true, renewalDays: 60 },
  { value: "installation_report", label: "Installation Report", group: "Assets", icon: Package, bucket: "audit-documents", entityType: "asset", category: "other", linkedModule: "assets", description: "Equipment installation / commissioning report" },

  // ── Unknown ──
  { value: "unknown", label: "Unknown — Classify Later", group: "Other", icon: HelpCircle, bucket: "audit-documents", entityType: "other", category: "other", linkedModule: "", description: "Upload now, classify later when you know the type" },
];

export const getClassificationsByGroup = () => {
  const grouped: Record<string, UploadClassification[]> = {};
  for (const cls of classifications) {
    if (!grouped[cls.group]) grouped[cls.group] = [];
    grouped[cls.group].push(cls);
  }
  return grouped;
};

/** Get all classifications that support expiry tracking */
export const getExpiryClassifications = () =>
  classifications.filter(c => c.hasExpiry);
