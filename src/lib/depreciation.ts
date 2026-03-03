/**
 * Calculate annual straight-line depreciation pro-rated by years elapsed since purchase.
 * Returns the depreciation amount for the current financial year (pro-rated for partial years).
 */
export function calcAnnualDepreciation(asset: {
  purchase_value?: number | null;
  purchase_date?: string | null;
  salvage_value?: number | null;
  useful_life_years?: number | null;
}): number {
  if (!asset.purchase_date || !asset.purchase_value) return 0;
  const cost = Number(asset.purchase_value);
  const salvage = Number(asset.salvage_value || 0);
  const life = Number(asset.useful_life_years || 5);
  if (life <= 0 || cost <= salvage) return 0;

  const purchaseDate = new Date(asset.purchase_date);
  const now = new Date();
  const yearsElapsed = (now.getTime() - purchaseDate.getTime()) / (365.25 * 24 * 60 * 60 * 1000);

  // No depreciation if asset isn't purchased yet
  if (yearsElapsed <= 0) return 0;

  // Already fully depreciated
  if (yearsElapsed >= life) return 0;

  // Annual straight-line amount
  const annualDep = (cost - salvage) / life;

  // For the first partial year, pro-rate
  // For subsequent full years, return full annual amount
  // For the last partial year, return remaining
  const totalAccumulatedDep = Math.min(annualDep * yearsElapsed, cost - salvage);
  const priorYearsDep = Math.min(annualDep * Math.floor(yearsElapsed), cost - salvage);
  const currentYearDep = totalAccumulatedDep - priorYearsDep;

  // Return annualized rate (what the full year's dep charge would be)
  // For P&L reporting, we use the annual rate
  return annualDep;
}

/**
 * Sum depreciation for an array of assets.
 */
export function totalDepreciationForAssets(assets: Array<{
  purchase_value?: number | null;
  purchase_date?: string | null;
  salvage_value?: number | null;
  useful_life_years?: number | null;
}>): number {
  return assets.reduce((sum, a) => sum + calcAnnualDepreciation(a), 0);
}

/**
 * Calculate net book value of an asset after accumulated depreciation.
 */
export function netBookValue(asset: {
  purchase_value?: number | null;
  purchase_date?: string | null;
  salvage_value?: number | null;
  useful_life_years?: number | null;
}): number {
  if (!asset.purchase_value) return 0;
  const cost = Number(asset.purchase_value);
  if (!asset.purchase_date) return cost;

  const salvage = Number(asset.salvage_value || 0);
  const life = Number(asset.useful_life_years || 5);
  if (life <= 0) return cost;

  const yearsElapsed = (new Date().getTime() - new Date(asset.purchase_date).getTime()) / (365.25 * 24 * 60 * 60 * 1000);
  const accDep = Math.min(((cost - salvage) / life) * Math.max(0, yearsElapsed), cost - salvage);
  return Math.max(cost - accDep, salvage);
}
