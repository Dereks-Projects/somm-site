// lib/calculators.js
// Pure math and formatting for the "Run the numbers" calculator box
// (components/lesson/Calculator.js). No React, no lesson content: the lesson's
// block file supplies the starting values, headings, and notes, and
// lib/lessonBlocks.js validates them before they reach the page.
// Money is US dollars. Percentages are whole-number percents (22 means 22%).

/** The fields each calculator kind asks for, in display order. */
export const CALCULATOR_FIELDS = {
  pnl: [
    { id: 'revenue', label: 'Beverage revenue', unit: 'money' },
    { id: 'cogs', label: 'Cost of goods sold', unit: 'money' },
    { id: 'labor', label: 'Beverage labor', unit: 'money' },
    { id: 'other', label: 'Other expenses', unit: 'money' },
  ],
  month: [
    { id: 'opening', label: 'Opening inventory', unit: 'money' },
    { id: 'purchases', label: 'Purchases', unit: 'money' },
    { id: 'closing', label: 'Closing inventory', unit: 'money' },
    { id: 'revenue', label: 'Beverage revenue', unit: 'money' },
    { id: 'theoretical', label: 'Theoretical pour cost', unit: 'percent' },
  ],
  deal: [
    { id: 'monthlySales', label: 'Bottles sold per month', unit: 'count' },
    { id: 'quantity', label: 'Bottles in the deal', unit: 'count' },
    { id: 'regularCost', label: 'Regular cost per bottle', unit: 'money' },
    { id: 'dealCost', label: 'Deal cost per bottle', unit: 'money' },
  ],
  // The blend calculator has one revenue field plus a row per category.
  blend: [{ id: 'revenue', label: 'Monthly beverage revenue', unit: 'money' }],
  payback: [
    { id: 'investment', label: 'Investment', unit: 'money' },
    { id: 'monthlyRevenue', label: 'Added monthly revenue', unit: 'money' },
    { id: 'costPercent', label: 'Cost of goods on that revenue', unit: 'percent' },
  ],
  // The drink calculator's fields come from each drink's ingredient list.
  drink: [],
};

export const CALCULATOR_KINDS = Object.keys(CALCULATOR_FIELDS);

const round = (value, places) => {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
};

const isAmount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const percentOf = (part, whole) => (part / whole) * 100;

/**
 * Reading the P&L: cost of goods, gross profit, labor, and what the program
 * contributes after its own costs. Returns null unless revenue is above zero
 * and every amount is zero or more.
 */
export function getPnl({ revenue, cogs, labor, other }) {
  if (![revenue, cogs, labor, other].every(isAmount) || revenue <= 0) return null;

  const grossProfit = revenue - cogs;
  const contribution = grossProfit - labor - other;

  return {
    cogsPercent: round(percentOf(cogs, revenue), 1),
    centsPerDollar: Math.round(percentOf(cogs, revenue)),
    grossProfit: round(grossProfit, 2),
    grossPercent: round(percentOf(grossProfit, revenue), 1),
    laborPercent: round(percentOf(labor, revenue), 1),
    contribution: round(contribution, 2),
    contributionPercent: round(percentOf(contribution, revenue), 1),
  };
}

/**
 * Running the month: opening inventory, plus purchases, minus closing
 * inventory is the cost of goods consumed. Divided by revenue, it is the
 * actual pour cost. Against the theoretical pour cost it gives the variance,
 * in percentage points and in dollars. Returns null for impossible counts.
 */
export function getMonth({ opening, purchases, closing, revenue, theoretical }) {
  if (![opening, purchases, closing, revenue, theoretical].every(isAmount) || revenue <= 0) return null;

  const consumed = opening + purchases - closing;
  if (consumed < 0) return null;

  const actualPercent = percentOf(consumed, revenue);

  return {
    consumed: round(consumed, 2),
    actualPercent: round(actualPercent, 1),
    inventoryChange: round(closing - opening, 2),
    variancePoints: round(actualPercent - theoretical, 1),
    varianceDollars: round(consumed - (theoretical / 100) * revenue, 2),
  };
}

/**
 * Running a volume deal: what it saves, how long the stock lasts, and the cash
 * it puts on the shelf beyond one month's need. Returns null unless sales and
 * quantity are above zero.
 */
export function getDeal({ monthlySales, quantity, regularCost, dealCost }) {
  if (![monthlySales, quantity, regularCost, dealCost].every(isAmount)) return null;
  if (monthlySales <= 0 || quantity <= 0) return null;

  return {
    savings: round((regularCost - dealCost) * quantity, 2),
    invoice: round(dealCost * quantity, 2),
    monthsOfStock: round(quantity / monthlySales, 1),
    cashBeyondAMonth: round(dealCost * Math.max(0, quantity - monthlySales), 2),
  };
}

/**
 * Blending category targets: each category's share of revenue times its cost
 * target adds points to the blended beverage cost. The blend is only
 * meaningful when the shares total 100, so blendedPercent is null otherwise.
 */
export function getBlend(categories, revenue) {
  if (!Array.isArray(categories) || categories.length === 0 || !isAmount(revenue)) return null;
  if (!categories.every((category) => isAmount(category.share) && isAmount(category.cost))) return null;

  const shareTotal = round(categories.reduce((sum, category) => sum + category.share, 0), 1);
  const rows = categories.map((category) => ({
    name: category.name,
    points: round((category.share * category.cost) / 100, 2),
  }));
  const blended = rows.reduce((sum, row) => sum + row.points, 0);
  const complete = shareTotal === 100;

  return {
    shareTotal,
    rows,
    blendedPercent: complete ? round(blended, 1) : null,
    cogs: complete ? round((blended / 100) * revenue, 2) : null,
    grossProfit: complete ? round(revenue - (blended / 100) * revenue, 2) : null,
  };
}

/**
 * Making the capital case: what an investment adds in monthly gross profit,
 * how many months it takes to pay back, and its first-year return. Returns
 * null unless the investment and revenue are above zero; paybackMonths is
 * null when the added revenue earns no gross profit.
 */
export function getPayback({ investment, monthlyRevenue, costPercent }) {
  if (![investment, monthlyRevenue, costPercent].every(isAmount)) return null;
  if (investment <= 0 || monthlyRevenue <= 0 || costPercent > 100) return null;

  const monthlyGrossProfit = monthlyRevenue * (1 - costPercent / 100);
  const firstYearGrossProfit = monthlyGrossProfit * 12;

  return {
    monthlyGrossProfit: round(monthlyGrossProfit, 2),
    paybackMonths: monthlyGrossProfit > 0 ? round(investment / monthlyGrossProfit, 1) : null,
    firstYearGrossProfit: round(firstYearGrossProfit, 2),
    firstYearReturn: round(percentOf(firstYearGrossProfit - investment, investment), 1),
    firstYearRecovered: round(percentOf(firstYearGrossProfit, investment), 1),
  };
}

/**
 * Costing a drink: each bottled ingredient costs (bottle cost / bottle size)
 * per ounce, times the pour; garnish and other per-drink items cost what they
 * cost. Against the menu price, the total gives pour cost and profit per
 * drink. Ingredients use { bottleCost, bottleOunces, pour } or { each }.
 * Returns null for a missing or impossible number.
 */
export function getDrink(ingredients, price) {
  if (!Array.isArray(ingredients) || ingredients.length === 0) return null;

  const rows = [];
  for (const ingredient of ingredients) {
    if ('each' in ingredient) {
      if (!isAmount(ingredient.each)) return null;
      rows.push({ costPerOunce: null, cost: ingredient.each });
    } else {
      const { bottleCost, bottleOunces, pour } = ingredient;
      if (![bottleCost, bottleOunces, pour].every(isAmount) || bottleOunces <= 0) return null;
      const costPerOunce = bottleCost / bottleOunces;
      rows.push({ costPerOunce, cost: costPerOunce * pour });
    }
  }

  const drinkCost = rows.reduce((sum, row) => sum + row.cost, 0);
  const largestIndex = rows.reduce((top, row, index) => (row.cost > rows[top].cost ? index : top), 0);
  const priced = isAmount(price) && price > 0;

  return {
    rows: rows.map((row) => ({
      costPerOunce: row.costPerOunce === null ? null : round(row.costPerOunce, 2),
      cost: round(row.cost, 2),
    })),
    drinkCost: round(drinkCost, 2),
    largestIndex,
    largestShare: drinkCost > 0 ? round(percentOf(rows[largestIndex].cost, drinkCost), 1) : 0,
    pourCostPercent: priced ? round(percentOf(drinkCost, price), 1) : null,
    profit: priced ? round(price - drinkCost, 2) : null,
  };
}

/** The whole-dollar menu price that hits a target pour cost. */
export function getDrinkPrice(drinkCost, percent) {
  if (!(drinkCost > 0) || !(percent > 0)) return 0;
  return Math.round(drinkCost / (percent / 100));
}

/** Whole dollars when the amount is whole, cents otherwise: $1,200 or $6.25. */
export function formatMoney(value) {
  const cents = Math.round(value * 100);
  const sign = cents < 0 ? '-' : '';
  return `${sign}${new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: Math.abs(cents) % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Math.abs(cents) / 100)}`;
}

/** One decimal at most: 22%, 24.4%. */
export const formatPercent = (value) => `${Number(value.toFixed(1))}%`;

/** One decimal at most (or as many as asked), with the right noun: 1 point, 2.5 points, 1.92 points. */
export function formatPoints(value, places = 1) {
  const amount = Number(Math.abs(value).toFixed(places));
  return `${amount} ${amount === 1 ? 'point' : 'points'}`;
}

/** How a starting value first appears in its field: dollars get thousands separators. */
export function toFieldText(value, unit) {
  return unit === 'money' ? value.toLocaleString('en-US', { maximumFractionDigits: 2 }) : String(value);
}

/** Accepts what people type: "$1,200", "45.50", "22%", " 25 ". */
export function toAmount(text) {
  const cleaned = String(text).replace(/[$,%\s]/g, '');
  const value = Number(cleaned);
  return cleaned !== '' && Number.isFinite(value) ? value : NaN;
}