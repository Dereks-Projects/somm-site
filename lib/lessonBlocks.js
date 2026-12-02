// lib/lessonBlocks.js
//
// Reads a lesson's optional hero summary and interactive blocks from its file
// in data/lesson-blocks/ and returns them in a clean, predictable shape for
// the lesson page. Incomplete or malformed entries are dropped, so a typo in
// the JSON hides that one entry (or the whole block) instead of breaking the
// page: no data, no block.
//
// It also holds the small pure functions the interactive components use, so
// their behavior can be tested without a browser. The calculator math lives
// in lib/calculators.js.

import { CALCULATOR_FIELDS, CALCULATOR_KINDS } from './calculators';

/** Glass colors a toggle builder may use; each has a swatch in ToggleBuilder.module.css. */
export const GLASS_COLORS = [
  'paleLemon',
  'lemon',
  'paleGold',
  'gold',
  'deepGold',
  'amber',
  'pink',
  'salmon',
  'purple',
  'ruby',
  'garnet',
  'tawny',
];

const SECTION_NUMBERS = [1, 2, 3];

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const asArray = (value) => (Array.isArray(value) ? value : []);
const cleanText = (value) => (typeof value === 'string' ? value.trim() : '');
const cleanTextList = (value) => asArray(value).map(cleanText).filter(Boolean);

function reportProblem(lessonSlug, message) {
  if (process.env.NODE_ENV !== 'production') {
    console.warn(`[lesson blocks] ${lessonSlug || 'unknown lesson'}: ${message}`);
  }
}

function readHeading(raw, defaultEyebrow) {
  return {
    eyebrow: cleanText(raw.eyebrow) || defaultEyebrow,
    title: cleanText(raw.title),
    intro: cleanText(raw.intro),
  };
}

function readPlacement(raw, fallback) {
  return SECTION_NUMBERS.includes(raw.afterSection) ? raw.afterSection : fallback;
}

// Keeps the first option with each id, so radio values never collide.
function uniqueById(items) {
  const seen = new Set();
  return items.filter((item) => {
    if (seen.has(item.id)) return false;
    seen.add(item.id);
    return true;
  });
}

// A rule applies when every control it names is set to the option it names.
// A rule with an empty "when" applies to everything, so it works as a default.
function readRules(rawRules, controls, readValue) {
  const optionsByControl = new Map(
    controls.map((control) => [control.id, new Set(control.options.map((option) => option.id))])
  );

  return asArray(rawRules)
    .filter(isObject)
    .map((rule) => {
      const when = isObject(rule.when) ? rule.when : {};
      const isValid = Object.entries(when).every(
        ([controlId, optionId]) =>
          typeof optionId === 'string' && Boolean(optionsByControl.get(controlId)?.has(optionId))
      );
      const value = readValue(rule);
      return isValid && value ? { when: { ...when }, ...value } : null;
    })
    .filter(Boolean);
}

function readToggleBuilder(raw) {
  if (!isObject(raw)) return null;

  const controls = uniqueById(
    asArray(raw.controls)
      .filter(isObject)
      .map((control) => ({
        id: cleanText(control.id),
        label: cleanText(control.label),
        options: uniqueById(
          asArray(control.options)
            .filter(isObject)
            .map((option) => ({
              id: cleanText(option.id),
              label: cleanText(option.label),
              notes: cleanTextList(option.notes),
              line: cleanText(option.line),
            }))
            .filter((option) => option.id && option.label)
        ),
      }))
      .filter((control) => control.id && control.label && control.options.length >= 2)
  );

  const heading = readHeading(raw, 'Try it');
  if (!heading.title || controls.length === 0) return null;

  return {
    ...heading,
    afterSection: readPlacement(raw, 1),
    // The result's small label; "In the glass" unless the result is not a wine.
    resultLabel: cleanText(raw.resultLabel) || 'In the glass',
    controls,
    footnote: cleanText(raw.footnote),
    styles: readRules(raw.styles, controls, (rule) => {
      const name = cleanText(rule.name);
      return name ? { name } : null;
    }),
    glass: readRules(raw.glass, controls, (rule) => {
      const label = cleanText(rule.label);
      return GLASS_COLORS.includes(rule.color) && label ? { color: rule.color, label } : null;
    }),
  };
}

function readCompareSwitch(raw) {
  if (!isObject(raw)) return null;

  const cards = asArray(raw.cards)
    .filter(isObject)
    .map((card) => {
      const variants = asArray(card.variants)
        .filter(isObject)
        .map((variant) => ({
          label: cleanText(variant.label),
          headline: cleanText(variant.headline),
          notes: cleanTextList(variant.notes),
        }))
        .filter((variant) => variant.label && (variant.headline || variant.notes.length > 0));
      const from = cleanText(card.range?.from);
      const to = cleanText(card.range?.to);

      return {
        name: cleanText(card.name),
        switchLabel: cleanText(card.switchLabel) || 'Choose one',
        variants: variants.length >= 2 ? variants : [],
        headline: cleanText(card.headline),
        notes: cleanTextList(card.notes),
        range: from && to ? { from, to } : null,
        footnote: cleanText(card.footnote),
      };
    })
    .filter((card) => card.name && (card.variants.length > 0 || card.headline || card.notes.length > 0));

  const heading = readHeading(raw, 'Compare');
  if (!heading.title || cards.length === 0) return null;

  return { ...heading, afterSection: readPlacement(raw, 2), cards };
}

function readFlashCards(raw) {
  if (!isObject(raw)) return null;

  const cards = asArray(raw.cards)
    .filter(isObject)
    .map((card) => ({
      name: cleanText(card.name),
      tag: cleanText(card.tag),
      text: cleanText(card.text),
      notes: cleanTextList(card.notes),
      body: Number.isInteger(card.body) && card.body >= 1 && card.body <= 5 ? card.body : null,
      bodyLabel: cleanText(card.bodyLabel),
    }))
    .filter((card) => card.name && (card.text || card.notes.length > 0));

  const heading = readHeading(raw, 'Flash cards');
  if (!heading.title || cards.length === 0) return null;

  return {
    ...heading,
    afterSection: readPlacement(raw, 3),
    chooseLabel: cleanText(raw.chooseLabel) || 'Choose a card',
    cards,
  };
}

// One guest call: a prompt and at least two choices, one or more of them correct.
// Returns null when the call is incomplete.
function readCall(raw) {
  if (!isObject(raw)) return null;

  const choices = asArray(raw.choices)
    .filter(isObject)
    .map((choice) => ({
      text: cleanText(choice.text),
      correct: choice.correct === true,
      feedback: cleanText(choice.feedback),
    }))
    .filter((choice) => choice.text && choice.feedback);

  const prompt = cleanText(raw.prompt);
  const hasCorrectChoice = choices.some((choice) => choice.correct);
  if (!prompt || choices.length < 2 || !hasCorrectChoice) return null;

  // Optional note shown under the feedback after any pick, such as a policy caveat.
  const noteText = isObject(raw.note) ? cleanText(raw.note.text) : '';
  const note = noteText ? { label: cleanText(raw.note.label) || 'Note', text: noteText } : null;

  return note ? { prompt, choices, note } : { prompt, choices };
}

function readScenario(raw) {
  if (!isObject(raw)) return null;

  const heading = readHeading(raw, 'Your call');
  const call = readCall(raw);
  if (!heading.title || !call) return null;

  return { ...heading, ...call };
}

function readQuickCheck(raw) {
  if (!isObject(raw)) return null;

  const questions = asArray(raw.questions)
    .filter(isObject)
    .map((question) => ({
      prompt: cleanText(question.prompt),
      options: cleanTextList(question.options),
      answer: question.answer,
      explanation: cleanText(question.explanation),
    }))
    .filter(
      (question) =>
        question.prompt &&
        question.options.length >= 2 &&
        Number.isInteger(question.answer) &&
        question.answer >= 0 &&
        question.answer < question.options.length
    );

  const heading = readHeading(raw, 'Quick check');
  if (!heading.title || questions.length === 0) return null;

  return { ...heading, questions };
}

function readTryThisWeek(raw) {
  if (!isObject(raw)) return null;

  const items = cleanTextList(raw.items);
  if (items.length === 0) return null;

  return {
    eyebrow: cleanText(raw.eyebrow) || 'Take it to the glass',
    title: cleanText(raw.title) || 'Things to try this week',
    items,
  };
}

// "Put it in order": steps are listed in the correct order in the JSON; the
// block shuffles them for display. Each step may carry a reason ("why") that
// appears once it is placed.
function readOrderSteps(raw) {
  if (!isObject(raw)) return null;

  const steps = asArray(raw.steps)
    .filter(isObject)
    .map((step) => ({ text: cleanText(step.text), why: cleanText(step.why) }))
    .filter((step) => step.text);

  const heading = readHeading(raw, 'Put it in order');
  const hasDuplicates = new Set(steps.map((step) => step.text)).size !== steps.length;
  if (!heading.title || steps.length < 3 || hasDuplicates) return null;

  return { ...heading, afterSection: readPlacement(raw, 1), steps };
}

// "Calls in a row": several guest calls at one table, answered in order.
// Each call follows the same rules as a single guest question.
function readCallSequence(raw) {
  if (!isObject(raw)) return null;

  const calls = asArray(raw.calls)
    .map((rawCall) => {
      const call = readCall(rawCall);
      return call ? { label: cleanText(rawCall.label), ...call } : null;
    })
    .filter(Boolean);

  const heading = readHeading(raw, 'Your call');
  if (!heading.title || calls.length < 2) return null;

  return { ...heading, afterSection: readPlacement(raw, 3), calls };
}

const isPositiveNumber = (value) => typeof value === 'number' && Number.isFinite(value) && value > 0;
const readPercentList = (value, fallback) => {
  const list = asArray(value).filter((item) => Number.isInteger(item) && item >= 1 && item <= 99);
  return list.length > 0 ? [...new Set(list)] : fallback;
};
const readMultiplierList = (value, fallback) => {
  const list = asArray(value).filter((item) => isPositiveNumber(item) && item > 1 && item <= 10);
  return list.length > 0 ? [...new Set(list)] : fallback;
};

// "Price it": a bottle calculator, a by-the-glass calculator, or both. Costs
// and prices are US dollars; target lists are cost percentages; the bottle
// also offers price multipliers.
function readPriceIt(raw) {
  if (!isObject(raw)) return null;

  const bottle =
    isObject(raw.bottle) && isPositiveNumber(raw.bottle.cost) && isPositiveNumber(raw.bottle.price)
      ? {
          cost: raw.bottle.cost,
          price: raw.bottle.price,
          targets: readPercentList(raw.bottle.targets, [20, 30, 40, 50]),
          multipliers: readMultiplierList(raw.bottle.multipliers, [1.5, 2, 3, 4]),
        }
      : null;

  const pours = asArray(raw.glass?.pours).filter((item) => Number.isInteger(item) && item >= 1 && item <= 12);
  const glass =
    isObject(raw.glass) && isPositiveNumber(raw.glass.cost) && isPositiveNumber(raw.glass.price)
      ? {
          cost: raw.glass.cost,
          price: raw.glass.price,
          pours: pours.length > 0 ? [...new Set(pours)] : [4, 5],
          targets: readPercentList(raw.glass.targets, [20, 30]),
        }
      : null;

  const heading = readHeading(raw, 'Price it');
  if (!heading.title || (!bottle && !glass)) return null;

  return { ...heading, afterSection: readPlacement(raw, 2), bottle, glass };
}

const isAmount = (value) => typeof value === 'number' && Number.isFinite(value) && value >= 0;
const isPercent = (value) => isAmount(value) && value <= 100;

// One "Run the numbers" calculator. Every starting value must be present and
// valid, so the calculator never opens on a broken example.
function readCalculator(raw) {
  if (!isObject(raw) || !CALCULATOR_KINDS.includes(raw.kind)) return null;

  const heading = readHeading(raw, 'Run the numbers');
  if (!heading.title) return null;

  const values = {};
  for (const field of CALCULATOR_FIELDS[raw.kind]) {
    const value = isObject(raw.values) ? raw.values[field.id] : undefined;
    const valid = field.unit === 'percent' ? isPercent(value) : isAmount(value);
    if (!valid) return null;
    values[field.id] = value;
  }

  const calculator = {
    kind: raw.kind,
    ...heading,
    afterSection: readPlacement(raw, 2),
    values,
    note: cleanText(raw.note),
  };

  if (raw.kind === 'drink') {
    const drinks = asArray(raw.drinks).map(readDrink);
    if (drinks.length < 1 || drinks.length > 3 || drinks.includes(null)) return null;
    return { ...calculator, drinks };
  }

  if (raw.kind !== 'blend') return calculator;

  const categories = asArray(raw.categories)
    .filter(isObject)
    .map((category) => ({
      name: cleanText(category.name),
      share: category.share,
      cost: category.cost,
    }))
    .filter((category) => category.name && isPercent(category.share) && isPercent(category.cost));

  if (categories.length < 2 || categories.length > 6 || categories.length !== asArray(raw.categories).length) {
    return null;
  }
  return { ...calculator, categories };
}

// One drink for the cocktail calculator: a name, a starting menu price, an
// ingredient list (bottled ingredients with cost, size in ounces, and pour,
// or per-drink items with a cost each), and optional price presets as target
// pour costs or as dollar prices.
function readDrink(raw) {
  if (!isObject(raw)) return null;

  const name = cleanText(raw.name);
  const ingredients = asArray(raw.ingredients).map((ingredient) => {
    if (!isObject(ingredient) || !cleanText(ingredient.name)) return null;
    if ('each' in ingredient) {
      return isAmount(ingredient.each) ? { name: cleanText(ingredient.name), each: ingredient.each } : null;
    }
    const { bottleCost, bottleOunces, pour } = ingredient;
    if (![bottleCost, bottleOunces, pour].every(isAmount) || bottleOunces <= 0) return null;
    return { name: cleanText(ingredient.name), bottleCost, bottleOunces, pour };
  });

  const valid = name && isAmount(raw.price) && raw.price > 0;
  if (!valid || ingredients.length < 1 || ingredients.length > 8 || ingredients.includes(null)) return null;

  return {
    name,
    price: raw.price,
    ingredients,
    targets: readPercentList(raw.targets, []),
    prices: asArray(raw.prices).filter((price) => isAmount(price) && price > 0),
  };
}

// A lesson can hold several calculators, one of each kind. Any incomplete
// entry hides the whole list, so the warning in the terminal is never missed.
function readCalculators(raw) {
  const list = asArray(raw).map(readCalculator);
  if (list.length === 0 || list.includes(null)) return null;

  const kinds = list.map((calculator) => calculator.kind);
  return new Set(kinds).size === kinds.length ? list : null;
}

// "Sort it": examples sorted into two to four groups, one at a time, with the
// reason shown after each pick. Every example must name a real group.
function readSortIt(raw) {
  if (!isObject(raw)) return null;

  const groups = asArray(raw.groups)
    .filter(isObject)
    .map((group) => ({ id: cleanText(group.id), label: cleanText(group.label) }))
    .filter((group) => group.id && group.label);
  const ids = new Set(groups.map((group) => group.id));
  if (groups.length < 2 || groups.length > 4 || ids.size !== groups.length) return null;

  const rawItems = asArray(raw.items);
  const items = rawItems
    .filter(isObject)
    .map((item) => ({ text: cleanText(item.text), group: cleanText(item.group), why: cleanText(item.why) }))
    .filter((item) => item.text && ids.has(item.group));

  const heading = readHeading(raw, 'Sort it');
  if (!heading.title || items.length < 3 || items.length !== rawItems.length) return null;
  if (new Set(items.map((item) => item.text)).size !== items.length) return null;

  return { ...heading, afterSection: readPlacement(raw, 1), groups, items };
}

const READERS = {
  toggleBuilder: readToggleBuilder,
  compareSwitch: readCompareSwitch,
  flashCards: readFlashCards,
  orderSteps: readOrderSteps,
  priceIt: readPriceIt,
  calculators: readCalculators,
  sortIt: readSortIt,
  callSequence: readCallSequence,
  scenario: readScenario,
  quickCheck: readQuickCheck,
  tryThisWeek: readTryThisWeek,
};

/**
 * Returns a lesson's hero summary and every interactive block it defines,
 * cleaned and validated. A block the file does not define, or defines
 * incompletely, is null; a missing summary is an empty string.
 *
 * @param {object|null} blockData - The lesson's file from data/lesson-blocks/, or null.
 * @param {string} lessonSlug - The lesson being shown; must match the file's "lessonSlug".
 * @returns {{ summary: string, toggleBuilder: object|null, compareSwitch: object|null,
 *             flashCards: object|null, scenario: object|null, quickCheck: object|null,
 *             tryThisWeek: object|null }}
 */
export function getLessonBlocks(blockData, lessonSlug) {
  const blocks = { summary: '' };
  for (const field of Object.keys(READERS)) blocks[field] = null;

  if (!isObject(blockData)) return blocks;

  // A file labeled for a different lesson shows nothing rather than the wrong content.
  if (blockData.lessonSlug !== lessonSlug) {
    reportProblem(lessonSlug, `its block file is labeled "${blockData.lessonSlug}", so nothing is shown`);
    return blocks;
  }

  blocks.summary = cleanText(blockData.summary);

  for (const [field, read] of Object.entries(READERS)) {
    const raw = blockData[field];
    blocks[field] = raw === undefined ? null : read(raw);

    if (raw !== undefined && blocks[field] === null) {
      reportProblem(lessonSlug, `"${field}" is missing required parts, so it is hidden`);
    }
  }

  return blocks;
}

/** The first rule whose conditions all match the current selection, or null. */
export function findRule(rules, selection) {
  return (
    rules.find((rule) =>
      Object.entries(rule.when).every(([controlId, optionId]) => selection[controlId] === optionId)
    ) || null
  );
}

/** Starting selection for a toggle builder: the first option of every control. */
export function getDefaultSelection(builder) {
  return Object.fromEntries(builder.controls.map((control) => [control.id, control.options[0].id]));
}

/** What the glass shows for the current toggle builder selection. */
export function getToggleResult(builder, selection) {
  const chosen = builder.controls.map(
    (control) =>
      control.options.find((option) => option.id === selection[control.id]) || control.options[0]
  );

  return {
    style: findRule(builder.styles, selection)?.name || '',
    glass: findRule(builder.glass, selection),
    notes: [...new Set(chosen.flatMap((option) => option.notes))],
    description: chosen
      .map((option) => option.line)
      .filter(Boolean)
      .join(' '),
  };
}

/** Number of quick check questions answered correctly. */
export function countCorrect(questions, answers) {
  return questions.reduce(
    (total, question, index) => total + (answers[index] === question.answer ? 1 : 0),
    0
  );
}

/**
 * A fixed shuffle for "Put it in order": the same steps always produce the
 * same order, so the server and the browser agree. Never returns the correct
 * order, and never starts with the first step.
 *
 * @param {string[]} keys - The step texts, in the correct order.
 * @returns {number[]} Step positions in display order.
 */
export function getShuffledOrder(keys) {
  const order = keys.map((_, index) => index);
  if (order.length < 2) return order;

  // FNV-1a hash of the texts seeds a small pseudo-random generator (mulberry32).
  let seed = 2166136261;
  for (const character of keys.join('|')) {
    seed = Math.imul(seed ^ character.charCodeAt(0), 16777619) >>> 0;
  }
  const random = () => {
    seed = (seed + 0x6d2b79f5) >>> 0;
    let value = seed;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };

  for (let index = order.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [order[index], order[swap]] = [order[swap], order[index]];
  }

  if (order[0] === 0) order.push(order.shift());
  return order;
}

/** US fluid ounces in a standard 750 ml bottle. */
export const BOTTLE_OUNCES = 25.36;

/** The standard pour size for a pour count, in whole ounces: 4 pours is 6 oz, 5 pours is 5 oz. */
export function getPourOunces(pours) {
  return Math.round(BOTTLE_OUNCES / pours);
}

const roundTo = (value, places) => Math.round(value * 10 ** places) / 10 ** places;

/**
 * Pricing for one bottle on the list.
 * Cost percentage = cost / price. Markup = (price - cost) / cost.
 *
 * @returns {{ costPercent: number, markupPercent: number, multiplier: number, profit: number } | null}
 *          Null when either number is missing or not above zero.
 */
export function getBottlePricing(cost, price) {
  if (!(cost > 0) || !(price > 0)) return null;
  return {
    costPercent: roundTo((cost / price) * 100, 1),
    markupPercent: roundTo(((price - cost) / cost) * 100, 1),
    multiplier: roundTo(price / cost, 2),
    profit: roundTo(price - cost, 2),
  };
}

/**
 * Pricing for wine by the glass.
 *
 * @returns {{ pourCost: number, pourOunces: number, costPercent: number, profitPerGlass: number,
 *             bottleRevenue: number, bottleProfit: number, coversBottle: boolean } | null}
 */
export function getGlassPricing(bottleCost, pours, glassPrice) {
  if (!(bottleCost > 0) || !(glassPrice > 0) || !Number.isInteger(pours) || pours < 1) return null;
  const pourCost = bottleCost / pours;
  return {
    pourCost: roundTo(pourCost, 2),
    pourOunces: getPourOunces(pours),
    costPercent: roundTo((pourCost / glassPrice) * 100, 1),
    profitPerGlass: roundTo(glassPrice - pourCost, 2),
    bottleRevenue: roundTo(glassPrice * pours, 2),
    bottleProfit: roundTo(glassPrice * pours - bottleCost, 2),
    coversBottle: glassPrice >= bottleCost,
  };
}

/** The whole-dollar price that hits a target cost percentage. */
export function getPriceForCostPercent(cost, percent) {
  if (!(cost > 0) || !(percent > 0)) return 0;
  return Math.round(cost / (percent / 100));
}

/** The whole-dollar price for a cost times a multiplier. */
export function getPriceForMultiplier(cost, multiplier) {
  if (!(cost > 0) || !(multiplier > 0)) return 0;
  return Math.round(cost * multiplier);
}