// Default Chart of Accounts for Indian startups (Ind AS aligned)
export const DEFAULT_COA = [
  // Assets
  { account_code: "1000", account_name: "Cash & Cash Equivalents", account_type: "asset", description: "Bank accounts, petty cash, fixed deposits < 3 months" },
  { account_code: "1100", account_name: "Bank Accounts", account_type: "asset", description: "Current and savings bank accounts", parent_code: "1000" },
  { account_code: "1200", account_name: "Fixed Deposits", account_type: "asset", description: "Fixed deposits > 3 months" },
  { account_code: "1300", account_name: "Accounts Receivable", account_type: "asset", description: "Trade receivables from customers" },
  { account_code: "1400", account_name: "TDS Receivable", account_type: "asset", description: "Tax deducted at source receivable" },
  { account_code: "1500", account_name: "GST Input Credit", account_type: "asset", description: "CGST, SGST, IGST input tax credit" },
  { account_code: "1600", account_name: "Advances to Suppliers", account_type: "asset", description: "Prepayments to vendors" },
  { account_code: "1700", account_name: "Security Deposits", account_type: "asset", description: "Rent, utility, and other deposits" },
  { account_code: "1800", account_name: "Fixed Assets", account_type: "asset", description: "Computers, furniture, equipment" },
  { account_code: "1810", account_name: "Accumulated Depreciation", account_type: "asset", description: "Contra asset for depreciation" },
  { account_code: "1900", account_name: "Intangible Assets", account_type: "asset", description: "Software, patents, trademarks" },

  // Liabilities
  { account_code: "2000", account_name: "Accounts Payable", account_type: "liability", description: "Trade payables to vendors" },
  { account_code: "2100", account_name: "TDS Payable", account_type: "liability", description: "TDS deducted and payable to govt" },
  { account_code: "2200", account_name: "GST Payable", account_type: "liability", description: "CGST, SGST, IGST output tax liability" },
  { account_code: "2300", account_name: "PF Payable", account_type: "liability", description: "Provident fund contributions payable" },
  { account_code: "2400", account_name: "ESI Payable", account_type: "liability", description: "Employee state insurance payable" },
  { account_code: "2500", account_name: "Professional Tax Payable", account_type: "liability", description: "Professional tax deducted from salaries" },
  { account_code: "2600", account_name: "Salary Payable", account_type: "liability", description: "Accrued salaries and wages" },
  { account_code: "2700", account_name: "Advance from Customers", account_type: "liability", description: "Customer advances received" },
  { account_code: "2800", account_name: "Loans & Borrowings", account_type: "liability", description: "Bank loans, credit lines" },

  // Equity
  { account_code: "3000", account_name: "Share Capital", account_type: "equity", description: "Authorized and paid-up share capital" },
  { account_code: "3100", account_name: "Securities Premium", account_type: "equity", description: "Premium received on share issuance" },
  { account_code: "3200", account_name: "Retained Earnings", account_type: "equity", description: "Accumulated profits/losses" },
  { account_code: "3300", account_name: "Grant Income (Deferred)", account_type: "equity", description: "Government grants to be recognized" },

  // Revenue
  { account_code: "4000", account_name: "Sales Revenue", account_type: "revenue", description: "Income from core business operations" },
  { account_code: "4100", account_name: "Service Revenue", account_type: "revenue", description: "Income from services rendered" },
  { account_code: "4200", account_name: "Grant Income", account_type: "revenue", description: "Recognized grant/CSR income" },
  { account_code: "4300", account_name: "Interest Income", account_type: "revenue", description: "Interest earned on deposits, loans" },
  { account_code: "4400", account_name: "Other Income", account_type: "revenue", description: "Miscellaneous income" },

  // Expenses
  { account_code: "5000", account_name: "Cost of Goods Sold", account_type: "expense", description: "Direct costs of products/services" },
  { account_code: "5100", account_name: "Salaries & Wages", account_type: "expense", description: "Employee salaries, stipends" },
  { account_code: "5200", account_name: "Employer PF Contribution", account_type: "expense", description: "Company's share of PF" },
  { account_code: "5300", account_name: "Employer ESI Contribution", account_type: "expense", description: "Company's share of ESI" },
  { account_code: "5400", account_name: "Rent", account_type: "expense", description: "Office/workspace rent" },
  { account_code: "5500", account_name: "Utilities", account_type: "expense", description: "Electricity, internet, water" },
  { account_code: "5600", account_name: "Software & Subscriptions", account_type: "expense", description: "SaaS tools, cloud hosting" },
  { account_code: "5700", account_name: "Travel & Conveyance", account_type: "expense", description: "Business travel expenses" },
  { account_code: "5800", account_name: "Professional & Legal Fees", account_type: "expense", description: "CA, CS, legal, consulting fees" },
  { account_code: "5900", account_name: "Marketing & Advertising", account_type: "expense", description: "Digital ads, branding, events" },
  { account_code: "6000", account_name: "Office Supplies", account_type: "expense", description: "Stationery, consumables" },
  { account_code: "6100", account_name: "Depreciation Expense", account_type: "expense", description: "Periodic depreciation of fixed assets" },
  { account_code: "6200", account_name: "Bank Charges", account_type: "expense", description: "Transaction fees, payment gateway charges" },
  { account_code: "6300", account_name: "Insurance", account_type: "expense", description: "Business, health, D&O insurance" },
  { account_code: "6400", account_name: "Repairs & Maintenance", account_type: "expense", description: "Equipment, facility maintenance" },
  { account_code: "6500", account_name: "Miscellaneous Expenses", account_type: "expense", description: "Other operational expenses" },
];

export async function seedChartOfAccounts(supabase: any, companyId: string) {
  // Check if already seeded
  const { count } = await supabase
    .from("chart_of_accounts")
    .select("*", { count: "exact", head: true })
    .eq("company_id", companyId);

  if (count && count > 0) return;

  const rows = DEFAULT_COA.map(({ parent_code, ...acc }) => ({
    ...acc,
    company_id: companyId,
    is_active: true,
  }));

  await supabase.from("chart_of_accounts").insert(rows);
}
