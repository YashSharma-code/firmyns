/**
 * Indian Statutory Tax & Deduction Calculator
 * Covers: Income Tax (Old & New Regime), PF, ESI, Professional Tax, TDS
 * 
 * Rules as of FY 2025-26:
 * - New Regime is default
 * - Auto-optimal: calculates both and picks lower tax
 */

// ─── INCOME TAX SLABS (FY 2025-26) ───

interface TaxSlab { from: number; to: number; rate: number }

const NEW_REGIME_SLABS: TaxSlab[] = [
  { from: 0,       to: 400000,  rate: 0 },
  { from: 400000,  to: 800000,  rate: 5 },
  { from: 800000,  to: 1200000, rate: 10 },
  { from: 1200000, to: 1600000, rate: 15 },
  { from: 1600000, to: 2000000, rate: 20 },
  { from: 2000000, to: 2400000, rate: 25 },
  { from: 2400000, to: Infinity, rate: 30 },
];

const OLD_REGIME_SLABS: TaxSlab[] = [
  { from: 0,       to: 250000,  rate: 0 },
  { from: 250000,  to: 500000,  rate: 5 },
  { from: 500000,  to: 1000000, rate: 20 },
  { from: 1000000, to: Infinity, rate: 30 },
];

// Standard deduction under new regime: ₹75,000
const NEW_REGIME_STD_DEDUCTION = 75000;
// Standard deduction under old regime: ₹50,000
const OLD_REGIME_STD_DEDUCTION = 50000;

// Section 87A rebate thresholds
const NEW_REGIME_REBATE_LIMIT = 1200000; // Full rebate up to ₹12L taxable income
const OLD_REGIME_REBATE_LIMIT = 500000;

function calculateSlabTax(taxableIncome: number, slabs: TaxSlab[]): number {
  let tax = 0;
  for (const slab of slabs) {
    if (taxableIncome <= slab.from) break;
    const taxable = Math.min(taxableIncome, slab.to) - slab.from;
    tax += taxable * (slab.rate / 100);
  }
  return Math.round(tax);
}

export interface OldRegimeDeductions {
  section80C?: number;   // PPF, ELSS, LIC, etc. (max ₹1.5L)
  section80D?: number;   // Health insurance (max ₹25K self, ₹50K parents)
  section80CCD1B?: number; // NPS extra (max ₹50K)
  hra_exemption?: number;  // HRA exemption (calculated separately)
  lta?: number;            // Leave Travel Allowance
  homeLoanInterest?: number; // Section 24 (max ₹2L)
}

export interface TaxCalculationInput {
  annualGross: number;
  basic: number;         // Annual basic
  hra: number;           // Annual HRA received
  rentPaid?: number;     // Annual rent paid (for HRA exemption)
  metroCity?: boolean;
  pfEmployeeAnnual: number; // Employee PF contribution
  oldRegimeDeductions?: OldRegimeDeductions;
}

export interface TaxCalculationResult {
  newRegimeTax: number;
  oldRegimeTax: number;
  recommendedRegime: "new" | "old";
  monthlyTds: number;
  newRegimeBreakdown: {
    grossIncome: number;
    standardDeduction: number;
    taxableIncome: number;
    taxBeforeCess: number;
    cess: number;
    totalTax: number;
    rebate87A: boolean;
  };
  oldRegimeBreakdown: {
    grossIncome: number;
    standardDeduction: number;
    section80C: number;
    section80D: number;
    otherDeductions: number;
    hraExemption: number;
    taxableIncome: number;
    taxBeforeCess: number;
    cess: number;
    totalTax: number;
    rebate87A: boolean;
  };
}

export function calculateIncomeTax(input: TaxCalculationInput): TaxCalculationResult {
  const { annualGross, basic, hra, rentPaid = 0, metroCity = false, pfEmployeeAnnual, oldRegimeDeductions = {} } = input;

  // ─── NEW REGIME ───
  const newTaxableIncome = Math.max(0, annualGross - NEW_REGIME_STD_DEDUCTION);
  let newTaxBeforeCess = calculateSlabTax(newTaxableIncome, NEW_REGIME_SLABS);
  const newRebate = newTaxableIncome <= NEW_REGIME_REBATE_LIMIT;
  if (newRebate) newTaxBeforeCess = 0;
  // Marginal relief for income slightly above ₹12L: tax shouldn't exceed income above ₹12L
  if (!newRebate && newTaxableIncome > NEW_REGIME_REBATE_LIMIT && newTaxableIncome <= NEW_REGIME_REBATE_LIMIT + 100000) {
    const excessIncome = newTaxableIncome - NEW_REGIME_REBATE_LIMIT;
    if (newTaxBeforeCess > excessIncome) newTaxBeforeCess = excessIncome;
  }
  const newCess = Math.round(newTaxBeforeCess * 0.04);
  const newTotalTax = newTaxBeforeCess + newCess;

  // ─── OLD REGIME ───
  // HRA exemption calculation
  let hraExemption = 0;
  if (rentPaid > 0 && hra > 0) {
    const hraFactor = metroCity ? 0.5 : 0.4;
    hraExemption = Math.min(
      hra,
      rentPaid - (basic * 0.1),
      basic * hraFactor
    );
    hraExemption = Math.max(0, hraExemption);
  }

  const sec80C = Math.min((oldRegimeDeductions.section80C || 0) + pfEmployeeAnnual, 150000);
  const sec80D = Math.min(oldRegimeDeductions.section80D || 0, 75000);
  const sec80CCD1B = Math.min(oldRegimeDeductions.section80CCD1B || 0, 50000);
  const homeLoan = Math.min(oldRegimeDeductions.homeLoanInterest || 0, 200000);
  const lta = oldRegimeDeductions.lta || 0;
  const otherDeductions = sec80CCD1B + homeLoan + lta;

  const oldTaxableIncome = Math.max(0,
    annualGross - OLD_REGIME_STD_DEDUCTION - hraExemption - sec80C - sec80D - otherDeductions
  );

  let oldTaxBeforeCess = calculateSlabTax(oldTaxableIncome, OLD_REGIME_SLABS);
  const oldRebate = oldTaxableIncome <= OLD_REGIME_REBATE_LIMIT;
  if (oldRebate) oldTaxBeforeCess = 0;
  const oldCess = Math.round(oldTaxBeforeCess * 0.04);
  const oldTotalTax = oldTaxBeforeCess + oldCess;

  const recommended = newTotalTax <= oldTotalTax ? "new" : "old";
  const optimalTax = Math.min(newTotalTax, oldTotalTax);
  const monthlyTds = Math.round(optimalTax / 12);

  return {
    newRegimeTax: newTotalTax,
    oldRegimeTax: oldTotalTax,
    recommendedRegime: recommended,
    monthlyTds,
    newRegimeBreakdown: {
      grossIncome: annualGross,
      standardDeduction: NEW_REGIME_STD_DEDUCTION,
      taxableIncome: newTaxableIncome,
      taxBeforeCess: newTaxBeforeCess,
      cess: newCess,
      totalTax: newTotalTax,
      rebate87A: newRebate,
    },
    oldRegimeBreakdown: {
      grossIncome: annualGross,
      standardDeduction: OLD_REGIME_STD_DEDUCTION,
      section80C: sec80C,
      section80D: sec80D,
      otherDeductions,
      hraExemption,
      taxableIncome: oldTaxableIncome,
      taxBeforeCess: oldTaxBeforeCess,
      cess: oldCess,
      totalTax: oldTotalTax,
      rebate87A: oldRebate,
    },
  };
}

// ─── PF CALCULATION ───

export interface PFCalculation {
  employeeContribution: number;  // 12% of basic (capped at ₹15,000 basic)
  employerContribution: number;  // 12% of basic (3.67% EPS + 8.33% EPF)
  epsContribution: number;       // 8.33% of basic (max ₹15,000)
  epfContribution: number;       // 3.67% of basic
  adminCharges: number;          // 0.5% of basic (min ₹75)
  edliCharges: number;           // 0.5% of basic (max ₹15,000)
  totalEmployerCost: number;
}

export function calculatePF(basicMonthly: number): PFCalculation {
  const cappedBasic = Math.min(basicMonthly, 15000);
  const employeeContribution = Math.round(cappedBasic * 0.12);
  const epsContribution = Math.round(cappedBasic * 0.0833);
  const epfContribution = Math.round(cappedBasic * 0.0367);
  const employerContribution = epsContribution + epfContribution;
  const adminCharges = Math.max(75, Math.round(cappedBasic * 0.005));
  const edliCharges = Math.round(Math.min(cappedBasic, 15000) * 0.005);
  const totalEmployerCost = employerContribution + adminCharges + edliCharges;

  return {
    employeeContribution,
    employerContribution,
    epsContribution,
    epfContribution,
    adminCharges,
    edliCharges,
    totalEmployerCost,
  };
}

// ─── ESI CALCULATION ───
// ESI applicable if gross salary ≤ ₹21,000/month

export interface ESICalculation {
  isApplicable: boolean;
  employeeContribution: number;  // 0.75% of gross
  employerContribution: number;  // 3.25% of gross
  totalContribution: number;
}

export function calculateESI(grossMonthly: number): ESICalculation {
  const isApplicable = grossMonthly <= 21000;
  if (!isApplicable) {
    return { isApplicable, employeeContribution: 0, employerContribution: 0, totalContribution: 0 };
  }

  const employeeContribution = Math.round(grossMonthly * 0.0075);
  const employerContribution = Math.round(grossMonthly * 0.0325);

  return {
    isApplicable,
    employeeContribution,
    employerContribution,
    totalContribution: employeeContribution + employerContribution,
  };
}

// ─── PROFESSIONAL TAX ───
// State-wise rates (monthly). This covers major states.

const PT_RATES: Record<string, (gross: number) => number> = {
  maharashtra: (g) => g <= 7500 ? 0 : g <= 10000 ? 175 : 200, // Feb: 300
  karnataka: (g) => g <= 15000 ? 0 : g <= 25000 ? 150 : 200,
  west_bengal: (g) => g <= 10000 ? 0 : g <= 15000 ? 110 : g <= 25000 ? 130 : g <= 40000 ? 150 : 200,
  andhra_pradesh: (g) => g <= 15000 ? 0 : g <= 20000 ? 150 : 200,
  telangana: (g) => g <= 15000 ? 0 : g <= 20000 ? 150 : 200,
  tamil_nadu: (g) => g <= 21000 ? 0 : g <= 30000 ? 100 : g <= 45000 ? 235 : g <= 60000 ? 510 : g <= 75000 ? 760 : 1095,
  gujarat: (g) => g <= 12000 ? 0 : 200,
  madhya_pradesh: (g) => g <= 18750 ? 0 : g <= 25000 ? 125 : g <= 33333 ? 167 : 208,
  rajasthan: (_) => 0, // Rajasthan doesn't levy PT
  delhi: (_) => 0,     // Delhi doesn't levy PT
  uttar_pradesh: (_) => 0,
  default: (g) => g <= 15000 ? 0 : 200,
};

export function calculateProfessionalTax(grossMonthly: number, state?: string): number {
  const key = (state || "default").toLowerCase().replace(/\s+/g, "_");
  const calcFn = PT_RATES[key] || PT_RATES.default;
  return calcFn(grossMonthly);
}

// ─── MONTHLY DEDUCTION SUMMARY ───

export interface MonthlyDeductionSummary {
  pf: PFCalculation;
  esi: ESICalculation;
  professionalTax: number;
  incomeTaxTds: number;
  totalEmployeeDeductions: number;
  totalEmployerCost: number;
  netPay: number;
  taxResult: TaxCalculationResult;
}

export interface EmployeePayInput {
  monthlyGross: number;
  basicMonthly: number;
  hraMonthly: number;
  pfEnabled: boolean;
  esiEnabled: boolean;
  state?: string;
  rentPaid?: number;
  metroCity?: boolean;
  oldRegimeDeductions?: OldRegimeDeductions;
  // If tds_rate is manually set (override auto-calculation)
  manualTdsRate?: number;
}

export function calculateMonthlyDeductions(input: EmployeePayInput): MonthlyDeductionSummary {
  const { monthlyGross, basicMonthly, hraMonthly, pfEnabled, esiEnabled, state, rentPaid, metroCity, oldRegimeDeductions, manualTdsRate } = input;

  // PF
  const pf = pfEnabled ? calculatePF(basicMonthly) : { employeeContribution: 0, employerContribution: 0, epsContribution: 0, epfContribution: 0, adminCharges: 0, edliCharges: 0, totalEmployerCost: 0 };

  // ESI
  const esi = esiEnabled ? calculateESI(monthlyGross) : { isApplicable: false, employeeContribution: 0, employerContribution: 0, totalContribution: 0 };

  // Professional Tax
  const professionalTax = calculateProfessionalTax(monthlyGross, state);

  // Income Tax
  const annualGross = monthlyGross * 12;
  const taxResult = calculateIncomeTax({
    annualGross,
    basic: basicMonthly * 12,
    hra: hraMonthly * 12,
    rentPaid: (rentPaid || 0) * 12,
    metroCity,
    pfEmployeeAnnual: pf.employeeContribution * 12,
    oldRegimeDeductions,
  });

  const incomeTaxTds = manualTdsRate !== undefined && manualTdsRate > 0
    ? Math.round(monthlyGross * manualTdsRate / 100)
    : taxResult.monthlyTds;

  const totalEmployeeDeductions = pf.employeeContribution + esi.employeeContribution + professionalTax + incomeTaxTds;
  const totalEmployerCost = pf.totalEmployerCost + esi.employerContribution;

  return {
    pf,
    esi,
    professionalTax,
    incomeTaxTds,
    totalEmployeeDeductions,
    totalEmployerCost,
    netPay: monthlyGross - totalEmployeeDeductions,
    taxResult,
  };
}

// ─── TDS ON VENDOR PAYMENTS ───
// Common sections for reference

export const TDS_SECTIONS = [
  { section: "194C", description: "Contractor payments", rateIndividual: 1, rateCompany: 2, threshold: 30000, annualThreshold: 100000 },
  { section: "194J", description: "Professional / Technical fees", rateIndividual: 10, rateCompany: 10, threshold: 30000, annualThreshold: 0 },
  { section: "194H", description: "Commission / Brokerage", rateIndividual: 5, rateCompany: 5, threshold: 15000, annualThreshold: 0 },
  { section: "194I(a)", description: "Rent - Plant & Machinery", rateIndividual: 2, rateCompany: 2, threshold: 240000, annualThreshold: 0 },
  { section: "194I(b)", description: "Rent - Land & Building", rateIndividual: 10, rateCompany: 10, threshold: 240000, annualThreshold: 0 },
  { section: "194A", description: "Interest other than securities", rateIndividual: 10, rateCompany: 10, threshold: 40000, annualThreshold: 0 },
  { section: "194Q", description: "Purchase of goods (>₹50L)", rateIndividual: 0.1, rateCompany: 0.1, threshold: 5000000, annualThreshold: 0 },
  { section: "194R", description: "Benefits/Perquisites (business)", rateIndividual: 10, rateCompany: 10, threshold: 20000, annualThreshold: 0 },
] as const;

export function getTdsRate(section: string, isCompany: boolean = false): number {
  const entry = TDS_SECTIONS.find(s => s.section === section);
  if (!entry) return 0;
  return isCompany ? entry.rateCompany : entry.rateIndividual;
}
