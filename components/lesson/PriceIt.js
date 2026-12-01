// components/lesson/PriceIt.js
// "Price it": a pricing calculator for wine by the bottle and by the glass.
// Enter a cost and a price, or tap a cost percentage (or, for a bottle, a
// multiplier) to set the price. Every result shows the cost percentage and the
// markup side by side, so the two are never confused. US dollars; pours in
// whole US fluid ounces. Starting numbers and presets come from the lesson's
// block file.

'use client';

import { useId, useState } from 'react';
import LessonStation from './LessonStation';
import ChoiceGroup from './ChoiceGroup';
import {
  getBottlePricing,
  getGlassPricing,
  getPourOunces,
  getPriceForCostPercent,
  getPriceForMultiplier,
} from '../../lib/lessonBlocks';
import styles from './PriceIt.module.css';

function formatMoney(value) {
  const cents = Math.round(value * 100);
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

const formatPercent = (value) => `${Math.round(value)}%`;

// One decimal at most: 4x, 2.5x, 2.7x.
const formatMultiplier = (value) => `${Number(value.toFixed(1))}x`;

// Accepts what people type: "$1,200", "45.50", " 25 ".
function toAmount(text) {
  const value = Number(String(text).replace(/[$,\s]/g, ''));
  return text !== '' && Number.isFinite(value) ? value : NaN;
}

function MoneyField({ id, label, value, onChange }) {
  return (
    <div className={styles.field}>
      <label htmlFor={id} className={styles.label}>
        {label}
      </label>
      <div className={styles.money}>
        <span className={styles.currency} aria-hidden="true">
          $
        </span>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          className={styles.input}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      </div>
    </div>
  );
}

function Presets({ label, options, disabled, onPick }) {
  const labelId = useId();

  return (
    <div className={styles.presetRow}>
      <p id={labelId} className={styles.label}>
        {label}
      </p>
      <div className={styles.presets} role="group" aria-labelledby={labelId}>
        {options.map((option) => (
          <button
            key={option.value}
            type="button"
            className={styles.preset}
            disabled={disabled}
            onClick={() => onPick(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

const percentOptions = (targets) => targets.map((target) => ({ value: target, label: `${target}%` }));

function Results({ items, summary }) {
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
      <p className={styles.srOnly} aria-live="polite">
        {summary}
      </p>
    </>
  );
}

function BottleCalculator({ bottle }) {
  const id = useId();
  const [cost, setCost] = useState(String(bottle.cost));
  const [price, setPrice] = useState(String(bottle.price));
  const costValue = toAmount(cost);
  const pricing = getBottlePricing(costValue, toAmount(price));

  return (
    <div className={styles.panel}>
      <div className={styles.fields}>
        <MoneyField id={`${id}-cost`} label="Bottle cost" value={cost} onChange={setCost} />
        <MoneyField id={`${id}-price`} label="List price" value={price} onChange={setPrice} />
      </div>

      <Presets
        label="Price by cost percentage"
        options={percentOptions(bottle.targets)}
        disabled={!(costValue > 0)}
        onPick={(target) => setPrice(String(getPriceForCostPercent(costValue, target)))}
      />

      <Presets
        label="Price by multiplier"
        options={bottle.multipliers.map((multiplier) => ({ value: multiplier, label: `${multiplier}x` }))}
        disabled={!(costValue > 0)}
        onPick={(multiplier) => setPrice(String(getPriceForMultiplier(costValue, multiplier)))}
      />

      {pricing ? (
        <Results
          items={[
            { label: 'Cost percentage', value: formatPercent(pricing.costPercent), highlight: true },
            { label: 'Markup', value: formatPercent(pricing.markupPercent) },
            { label: 'Multiplier', value: formatMultiplier(pricing.multiplier) },
            { label: 'Profit per bottle', value: formatMoney(pricing.profit) },
          ]}
          summary={`Cost ${formatPercent(pricing.costPercent)}, markup ${formatPercent(
            pricing.markupPercent
          )}, profit ${formatMoney(pricing.profit)} per bottle.`}
        />
      ) : (
        <p className={styles.notice}>Enter a bottle cost and a list price above zero.</p>
      )}
    </div>
  );
}

function GlassCalculator({ glass }) {
  const id = useId();
  const [cost, setCost] = useState(String(glass.cost));
  const [price, setPrice] = useState(String(glass.price));
  const [pours, setPours] = useState(glass.pours[0]);
  const costValue = toAmount(cost);
  const pricing = getGlassPricing(costValue, pours, toAmount(price));
  const pourCost = costValue > 0 ? costValue / pours : 0;

  return (
    <div className={styles.panel}>
      <div className={styles.fields}>
        <MoneyField id={`${id}-cost`} label="Bottle cost" value={cost} onChange={setCost} />
        <MoneyField id={`${id}-price`} label="Glass price" value={price} onChange={setPrice} />
      </div>

      {glass.pours.length > 1 && (
        <ChoiceGroup
          name={`${id}-pours`}
          legend="Pours per bottle"
          options={glass.pours.map((count) => ({
            value: String(count),
            label: `${count} pours, ${getPourOunces(count)} oz each`,
          }))}
          value={String(pours)}
          onChange={(value) => setPours(Number(value))}
        />
      )}

      <Presets
        label="Price by cost percentage"
        options={percentOptions(glass.targets)}
        disabled={!(costValue > 0)}
        onPick={(target) => setPrice(String(getPriceForCostPercent(pourCost, target)))}
      />

      {pricing ? (
        <>
          <Results
            items={[
              { label: 'Cost percentage', value: formatPercent(pricing.costPercent), highlight: true },
              { label: 'Cost per pour', value: formatMoney(pricing.pourCost) },
              { label: 'Profit per glass', value: formatMoney(pricing.profitPerGlass) },
              { label: 'Profit per bottle', value: formatMoney(pricing.bottleProfit) },
            ]}
            summary={`Cost ${formatPercent(pricing.costPercent)}, ${formatMoney(
              pricing.profitPerGlass
            )} profit per glass, ${formatMoney(pricing.bottleProfit)} per bottle when every pour sells.`}
          />
          <p className={styles.note}>
            {pricing.coversBottle
              ? 'One glass covers the cost of the bottle, so every glass after it is margin.'
              : 'One glass does not yet cover the cost of the bottle.'}{' '}
            Profit per bottle assumes every pour sells.
          </p>
        </>
      ) : (
        <p className={styles.notice}>Enter a bottle cost and a glass price above zero.</p>
      )}
    </div>
  );
}

export default function PriceIt({ pricing }) {
  const id = useId();
  const modes = [
    pricing.bottle && { value: 'bottle', label: 'By the bottle' },
    pricing.glass && { value: 'glass', label: 'By the glass' },
  ].filter(Boolean);
  const [mode, setMode] = useState(modes[0].value);

  return (
    <LessonStation
      id="price-it"
      tone="dark"
      eyebrow={pricing.eyebrow}
      title={pricing.title}
      intro={pricing.intro}
    >
      <div className={styles.wrap}>
        {modes.length > 1 && (
          <ChoiceGroup
            name={`${id}-mode`}
            legend="Calculator"
            hideLegend
            options={modes}
            value={mode}
            onChange={setMode}
          />
        )}
        {mode === 'bottle' ? <BottleCalculator bottle={pricing.bottle} /> : <GlassCalculator glass={pricing.glass} />}
      </div>
    </LessonStation>
  );
}