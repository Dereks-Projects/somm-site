// components/lesson/Calculator.js
// "Run the numbers": hands-on money math, driven by the lesson's block file.
// One box, six kinds:
//   pnl      Read the P&L: cost of goods, gross profit, labor, contribution
//   month    Run the month: cost consumed, actual pour cost, and variance
//   deal     Run the deal: savings, months of stock, and cash on the shelf
//   blend    Blend the targets: category mix and cost targets to a blended cost
//   payback  Make the capital case: monthly gross profit, payback, first-year return
//   drink    Cost a drink: every ingredient to the ounce, then the menu price
// Every result comes with a plain-language line, so the numbers always arrive
// with their meaning. The math lives in lib/calculators.js.

'use client';

import { useId, useState } from 'react';
import LessonStation from './LessonStation';
import ChoiceGroup from './ChoiceGroup';
import {
  CALCULATOR_FIELDS,
  formatMoney,
  formatPercent,
  formatPoints,
  getBlend,
  getDeal,
  getDrink,
  getDrinkPrice,
  getMonth,
  getPayback,
  getPnl,
  toAmount,
  toFieldText,
} from '../../lib/calculators';
import styles from './Calculator.module.css';

const UNIT_WORDS = { money: 'in dollars', percent: 'in percent', ounces: 'in ounces', count: '' };

function NumberField({ id, label, unit, value, onChange }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
        {UNIT_WORDS[unit] && <span className={styles.srOnly}> {UNIT_WORDS[unit]}</span>}
      </label>
      <div className={styles.inputWrap} data-unit={unit}>
        {unit === 'money' && (
          <span className={styles.prefix} aria-hidden="true">
            $
          </span>
        )}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
        {unit === 'percent' && (
          <span className={styles.suffix} aria-hidden="true">
            %
          </span>
        )}
        {unit === 'ounces' && (
          <span className={styles.suffix} aria-hidden="true">
            oz
          </span>
        )}
      </div>
    </div>
  );
}

// Text state for a kind's fields, plus the parsed numbers.
function useFields(kind, values) {
  const [text, setText] = useState(() =>
    Object.fromEntries(CALCULATOR_FIELDS[kind].map((field) => [field.id, toFieldText(values[field.id], field.unit)]))
  );
  const numbers = Object.fromEntries(Object.entries(text).map(([key, value]) => [key, toAmount(value)]));
  const update = (key) => (value) => setText((current) => ({ ...current, [key]: value }));
  return [text, numbers, update];
}

function Fields({ kind, idBase, text, update }) {
  return (
    <div className={styles.fields}>
      {CALCULATOR_FIELDS[kind].map((field) => (
        <NumberField
          key={field.id}
          id={`${idBase}-${field.id}`}
          label={field.label}
          unit={field.unit}
          value={text[field.id]}
          onChange={update(field.id)}
        />
      ))}
    </div>
  );
}

function Results({ items, lines }) {
  return (
    <>
      <dl className={styles.results}>
        {items.map((item) => (
          <div key={item.label} className={styles.result} data-highlight={item.highlight ? 'true' : undefined}>
            <dt className={styles.resultLabel}>{item.label}</dt>
            <dd className={styles.resultValue}>{item.value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles.takeaway}>
        {lines.map((line) => (
          <p key={line} className={styles.takeawayLine}>
            {line}
          </p>
        ))}
      </div>
      <p className={styles.srOnly} aria-live="polite">
        {lines.join(' ')}
      </p>
    </>
  );
}

const cents = (amount) => `${amount} ${amount === 1 ? 'cent' : 'cents'}`;
const signedPoints = (value) => `${value > 0 ? '+' : value < 0 ? '-' : ''}${formatPoints(value)}`;
const months = (value) => `${Number(value.toFixed(1))} ${Number(value.toFixed(1)) === 1 ? 'month' : 'months'}`;

function PnlPanel({ calc, idBase }) {
  const [text, numbers, update] = useFields('pnl', calc.values);
  const pnl = getPnl(numbers);
  if (!pnl) {
    return (
      <>
        <Fields kind="pnl" idBase={idBase} text={text} update={update} />
        <p className={styles.notice}>Enter amounts of zero or more, with revenue above zero.</p>
      </>
    );
  }

  const productLine =
    pnl.cogsPercent <= 100
      ? `For every dollar of beverage revenue, ${cents(pnl.centsPerDollar)} went to product and ${cents(
          100 - pnl.centsPerDollar
        )} remained as gross profit.`
      : 'Cost of goods is higher than revenue, so the program is losing money on product alone.';
  const contributionLine =
    pnl.contribution >= 0
      ? `After labor and other expenses, the program contributes ${formatMoney(pnl.contribution)}, or ${formatPercent(
          pnl.contributionPercent
        )} of revenue.`
      : `Labor and other expenses run ${formatMoney(-pnl.contribution)} past gross profit, so the program is not yet contributing.`;

  return (
    <>
      <Fields kind="pnl" idBase={idBase} text={text} update={update} />
      <Results
        items={[
          { label: 'Cost of goods', value: formatPercent(pnl.cogsPercent), highlight: true },
          { label: 'Gross profit', value: formatMoney(pnl.grossProfit) },
          { label: 'Labor', value: formatPercent(pnl.laborPercent) },
          { label: 'Contribution', value: formatMoney(pnl.contribution) },
        ]}
        lines={[productLine, contributionLine]}
      />
    </>
  );
}

function MonthPanel({ calc, idBase }) {
  const [text, numbers, update] = useFields('month', calc.values);
  const month = getMonth(numbers);
  if (!month) {
    return (
      <>
        <Fields kind="month" idBase={idBase} text={text} update={update} />
        <p className={styles.notice}>
          Enter amounts of zero or more, with revenue above zero. Closing inventory cannot be more than opening
          inventory plus purchases.
        </p>
      </>
    );
  }

  const change = month.inventoryChange;
  const inventoryLine =
    change > 0
      ? `Inventory grew by ${formatMoney(change)}, so ${formatMoney(
          change
        )} of this month's purchases is still on the shelf. It is not a cost yet.`
      : change < 0
        ? `Inventory fell by ${formatMoney(-change)}, so last month's stock covered part of this month's sales.`
        : 'Inventory held steady, so purchases and cost consumed are the same.';
  const varianceLine =
    month.variancePoints > 0
      ? `Actual pour cost ran ${formatPoints(month.variancePoints)} over theoretical. On ${formatMoney(
          numbers.revenue
        )} of revenue, that is ${formatMoney(month.varianceDollars)} of product the sales do not account for.`
      : month.variancePoints < 0
        ? `Actual pour cost ran ${formatPoints(month.variancePoints)} under theoretical.`
        : 'Actual pour cost matches theoretical.';

  return (
    <>
      <Fields kind="month" idBase={idBase} text={text} update={update} />
      <Results
        items={[
          { label: 'Cost consumed', value: formatMoney(month.consumed) },
          { label: 'Actual pour cost', value: formatPercent(month.actualPercent), highlight: true },
          { label: 'Variance', value: signedPoints(month.variancePoints) },
          { label: 'Variance in dollars', value: formatMoney(month.varianceDollars) },
        ]}
        lines={[inventoryLine, varianceLine]}
      />
    </>
  );
}

function DealPanel({ calc, idBase }) {
  const [text, numbers, update] = useFields('deal', calc.values);
  const deal = getDeal(numbers);
  if (!deal) {
    return (
      <>
        <Fields kind="deal" idBase={idBase} text={text} update={update} />
        <p className={styles.notice}>Enter amounts of zero or more, with sales and bottles in the deal above zero.</p>
      </>
    );
  }

  const stock = deal.monthsOfStock < 1 ? 'under a month' : `about ${months(deal.monthsOfStock)}`;
  const line =
    deal.savings <= 0
      ? 'At these prices, the deal saves nothing.'
      : deal.cashBeyondAMonth > 0
        ? `The deal saves ${formatMoney(deal.savings)} and puts ${formatMoney(
            deal.cashBeyondAMonth
          )} on the shelf beyond a month's need, ${stock} of stock.`
        : `The deal saves ${formatMoney(deal.savings)} and sells through in ${stock}.`;

  return (
    <>
      <Fields kind="deal" idBase={idBase} text={text} update={update} />
      <Results
        items={[
          { label: 'Savings', value: formatMoney(deal.savings), highlight: true },
          { label: 'Months of stock', value: deal.monthsOfStock < 1 ? 'Under 1' : String(Number(deal.monthsOfStock.toFixed(1))) },
          { label: 'Cash on the shelf', value: formatMoney(deal.cashBeyondAMonth) },
          { label: 'Invoice', value: formatMoney(deal.invoice) },
        ]}
        lines={[line]}
      />
    </>
  );
}

function BlendPanel({ calc, idBase }) {
  const [text, numbers, update] = useFields('blend', calc.values);
  const [rows, setRows] = useState(() =>
    calc.categories.map((category) => ({ share: String(category.share), cost: String(category.cost) }))
  );
  const categories = calc.categories.map((category, index) => ({
    name: category.name,
    share: toAmount(rows[index].share),
    cost: toAmount(rows[index].cost),
  }));
  const blend = getBlend(categories, numbers.revenue);
  const updateRow = (index, key) => (value) =>
    setRows((current) => current.map((row, i) => (i === index ? { ...row, [key]: value } : row)));

  const complete = blend && blend.blendedPercent !== null && numbers.revenue > 0;
  const largest = complete
    ? blend.rows.reduce((top, row, index) => (row.points > blend.rows[top].points ? index : top), 0)
    : 0;

  return (
    <>
      <Fields kind="blend" idBase={idBase} text={text} update={update} />
      <div className={styles.categories}>
        {calc.categories.map((category, index) => (
          <fieldset key={`${index}-${category.name}`} className={styles.category}>
            <legend className={styles.categoryName}>{category.name}</legend>
            <div className={styles.categoryFields}>
              <NumberField
                id={`${idBase}-share-${index}`}
                label="Share of revenue"
                unit="percent"
                value={rows[index].share}
                onChange={updateRow(index, 'share')}
              />
              <NumberField
                id={`${idBase}-cost-${index}`}
                label="Cost target"
                unit="percent"
                value={rows[index].cost}
                onChange={updateRow(index, 'cost')}
              />
            </div>
            {complete && <p className={styles.categoryPoints}>Adds {formatPoints(blend.rows[index].points, 2)}</p>}
          </fieldset>
        ))}
      </div>

      {!blend || !(numbers.revenue > 0) ? (
        <p className={styles.notice}>Enter revenue above zero, and shares and targets from 0 to 100.</p>
      ) : blend.blendedPercent === null ? (
        <p className={styles.notice}>
          The shares of revenue add up to {formatPercent(blend.shareTotal)}. Adjust them to total 100%.
        </p>
      ) : (
        <Results
          items={[
            { label: 'Blended cost', value: formatPercent(blend.blendedPercent), highlight: true },
            { label: 'Cost of goods', value: formatMoney(blend.cogs) },
            { label: 'Gross profit', value: formatMoney(blend.grossProfit) },
            { label: 'Shares total', value: formatPercent(blend.shareTotal) },
          ]}
          lines={[
            `${categories[largest].name} is ${formatPercent(categories[largest].share)} of revenue and adds ${formatPoints(
              blend.rows[largest].points,
              2
            )} of the ${formatPercent(blend.blendedPercent)} blend, the most of any category.`,
          ]}
        />
      )}
    </>
  );
}

function PaybackPanel({ calc, idBase }) {
  const [text, numbers, update] = useFields('payback', calc.values);
  const payback = getPayback(numbers);
  if (!payback) {
    return (
      <>
        <Fields kind="payback" idBase={idBase} text={text} update={update} />
        <p className={styles.notice}>
          Enter an investment and added revenue above zero, and a cost of goods from 0 to 100%.
        </p>
      </>
    );
  }

  const opening = `An investment of ${formatMoney(numbers.investment)} that adds ${formatMoney(
    payback.monthlyGrossProfit
  )} a month in gross profit`;
  const line =
    payback.paybackMonths === null
      ? 'At that cost of goods, the added revenue earns no gross profit, so the investment never pays back.'
      : payback.firstYearReturn >= 0
        ? `${opening} pays for itself in about ${months(payback.paybackMonths)} and returns ${formatPercent(
            payback.firstYearReturn
          )} beyond its cost in the first year.`
        : `${opening} pays for itself in about ${months(payback.paybackMonths)}, recovering ${formatPercent(
            payback.firstYearRecovered
          )} of its cost in the first year.`;

  return (
    <>
      <Fields kind="payback" idBase={idBase} text={text} update={update} />
      <Results
        items={[
          { label: 'Added gross profit a month', value: formatMoney(payback.monthlyGrossProfit) },
          { label: 'Payback', value: payback.paybackMonths === null ? 'Never' : months(payback.paybackMonths), highlight: true },
          { label: 'First-year gross profit', value: formatMoney(payback.firstYearGrossProfit) },
          { label: 'First-year return', value: formatPercent(payback.firstYearReturn) },
        ]}
        lines={[line]}
      />
    </>
  );
}

// Text state for every drink, so switching drinks keeps what was typed.
const drinkText = (drink) => ({
  price: toFieldText(drink.price, 'money'),
  rows: drink.ingredients.map((ingredient) =>
    'each' in ingredient
      ? { each: toFieldText(ingredient.each, 'money') }
      : {
          bottleCost: toFieldText(ingredient.bottleCost, 'money'),
          bottleOunces: String(ingredient.bottleOunces),
          pour: String(ingredient.pour),
        }
  ),
});

const INGREDIENT_FIELDS = [
  { id: 'bottleCost', label: 'Bottle cost', unit: 'money' },
  { id: 'bottleOunces', label: 'Bottle size', unit: 'ounces' },
  { id: 'pour', label: 'Pour', unit: 'ounces' },
];

function DrinkPanel({ calc, idBase }) {
  const [selected, setSelected] = useState(0);
  const [texts, setTexts] = useState(() => calc.drinks.map(drinkText));

  const drink = calc.drinks[selected];
  const current = texts[selected];
  const ingredients = drink.ingredients.map((ingredient, index) => {
    const row = current.rows[index];
    return 'each' in ingredient
      ? { each: toAmount(row.each) }
      : { bottleCost: toAmount(row.bottleCost), bottleOunces: toAmount(row.bottleOunces), pour: toAmount(row.pour) };
  });
  const price = toAmount(current.price);
  const result = getDrink(ingredients, price);

  const updateDrink = (change) =>
    setTexts((all) => all.map((entry, index) => (index === selected ? change(entry) : entry)));
  const updateRow = (rowIndex, key) => (value) =>
    updateDrink((entry) => ({
      ...entry,
      rows: entry.rows.map((row, index) => (index === rowIndex ? { ...row, [key]: value } : row)),
    }));
  const setPrice = (value) => updateDrink((entry) => ({ ...entry, price: value }));

  const presets = [
    ...drink.targets.map((target) => ({
      key: `t${target}`,
      label: `Price at ${target}%`,
      price: result ? getDrinkPrice(result.drinkCost, target) : 0,
    })),
    ...drink.prices.map((amount) => ({ key: `p${amount}`, label: formatMoney(amount), price: amount })),
  ];

  return (
    <>
      {calc.drinks.length > 1 && (
        <ChoiceGroup
          name={`${idBase}-drink`}
          legend="Choose a drink"
          hideLegend
          options={calc.drinks.map((entry, index) => ({ value: String(index), label: entry.name }))}
          value={String(selected)}
          onChange={(value) => setSelected(Number(value))}
        />
      )}

      <p className={styles.step}>Spec it and cost it</p>
      <div className={styles.ingredients}>
        {drink.ingredients.map((ingredient, rowIndex) => {
          const row = result ? result.rows[rowIndex] : null;
          const fields =
            'each' in ingredient ? [{ id: 'each', label: 'Cost per drink', unit: 'money' }] : INGREDIENT_FIELDS;
          return (
            <fieldset key={`${selected}-${ingredient.name}`} className={styles.category}>
              <legend className={styles.categoryName}>{ingredient.name}</legend>
              <div className={fields.length > 1 ? styles.ingredientFields : styles.singleField}>
                {fields.map((field) => (
                  <NumberField
                    key={field.id}
                    id={`${idBase}-d${selected}-r${rowIndex}-${field.id}`}
                    label={field.label}
                    unit={field.unit}
                    value={current.rows[rowIndex][field.id]}
                    onChange={updateRow(rowIndex, field.id)}
                  />
                ))}
              </div>
              {row && (
                <p className={styles.categoryPoints}>
                  {row.costPerOunce === null
                    ? `${formatMoney(row.cost)} in the drink`
                    : `${formatMoney(row.costPerOunce)} per oz, ${formatMoney(row.cost)} in the drink`}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <p className={styles.step}>Price it</p>
      <div className={styles.priceRow}>
        <NumberField
          id={`${idBase}-d${selected}-price`}
          label="Menu price"
          unit="money"
          value={current.price}
          onChange={setPrice}
        />
        {presets.length > 0 && (
          <div className={styles.presets} role="group" aria-label="Set the menu price">
            {presets.map((preset) => (
              <button
                key={preset.key}
                type="button"
                className={styles.preset}
                disabled={!(preset.price > 0)}
                onClick={() => setPrice(String(preset.price))}
              >
                {preset.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {!result ? (
        <p className={styles.notice}>Enter costs and sizes of zero or more, with every bottle size above zero.</p>
      ) : result.pourCostPercent === null ? (
        <p className={styles.notice}>Enter a menu price above zero to see pour cost and profit.</p>
      ) : (
        <Results
          items={[
            { label: 'Drink cost', value: formatMoney(result.drinkCost) },
            { label: 'Menu price', value: formatMoney(price) },
            { label: 'Pour cost', value: formatPercent(result.pourCostPercent), highlight: true },
            { label: 'Profit per drink', value: formatMoney(result.profit) },
          ]}
          lines={[
            `${drink.ingredients[result.largestIndex].name} is ${formatMoney(
              result.rows[result.largestIndex].cost
            )} of the ${formatMoney(result.drinkCost)} drink cost, ${formatPercent(result.largestShare)} of it.`,
            `At ${formatMoney(price)}, pour cost is ${formatPercent(result.pourCostPercent)} and each drink earns ${formatMoney(
              result.profit
            )} before labor.`,
          ]}
        />
      )}
    </>
  );
}

const PANELS = {
  pnl: PnlPanel,
  month: MonthPanel,
  deal: DealPanel,
  blend: BlendPanel,
  payback: PaybackPanel,
  drink: DrinkPanel,
};

export default function Calculator({ calc }) {
  const idBase = useId();
  const Panel = PANELS[calc.kind];

  return (
    <LessonStation id={`calc-${calc.kind}`} tone="dark" eyebrow={calc.eyebrow} title={calc.title} intro={calc.intro}>
      <div className={styles.wrap}>
        <Panel calc={calc} idBase={idBase} />
        {calc.note && <p className={styles.note}>{calc.note}</p>}
      </div>
    </LessonStation>
  );
}