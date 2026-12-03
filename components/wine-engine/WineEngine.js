// components/wine-engine/WineEngine.js
// The Wine Suggestion Engine inside the header drawer: a short invitation,
// four dials, a glass that fills by color and body, a line that says how many
// wines match, and the matching wines. components/layout/Header.js loads this
// file the first time the drawer opens, together with
// data/wineRecommendations.json, so neither is part of any page before then.
// The matching rules are in lib/wineMatching.js.

'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import wineData from '../../data/wineRecommendations.json';
import {
  DIALS,
  EMPTY_SELECTION,
  describeDifference,
  findMatches,
  prepareWines,
  tagFor,
} from '../../lib/wineMatching';
import styles from './WineEngine.module.css';

const { wines: WINES, problems: DATA_PROBLEMS } = prepareWines(wineData);

if (process.env.NODE_ENV !== 'production') {
  DATA_PROBLEMS.forEach((problem) => {
    console.warn(`[Wine Suggestion Engine] ${problem}`);
  });
}

// Which result card is open: the first one by itself, none, or a named wine.
const OPEN_FIRST = Symbol('open the first card');
const OPEN_NONE = Symbol('all cards closed');

const BOWL_PATH = 'M26 10 H70 C80 40 72 74 48 80 C24 74 16 40 26 10 Z';
const STEM_PATH = 'M48 80V124M30 124H66';

// How high the wine sits in the glass (body) and its shade (color and body).
const LEVEL_CLASS = {
  'Lighter Body': styles.levelLighter,
  'Fuller Body': styles.levelFuller,
};
const SHADE_CLASS = {
  White: {
    'Lighter Body': styles.whiteLighter,
    'Fuller Body': styles.whiteFuller,
    middle: styles.whiteMiddle,
  },
  Red: {
    'Lighter Body': styles.redLighter,
    'Fuller Body': styles.redFuller,
    middle: styles.redMiddle,
  },
};

function classNames(...names) {
  return names.filter(Boolean).join(' ');
}

function Glass({ color, body }) {
  const shades = SHADE_CLASS[color];
  const liquidClass = shades
    ? classNames(styles.liquid, LEVEL_CLASS[body] || styles.levelMiddle, shades[body] || shades.middle)
    : styles.liquid;
  const label = color ? `Glass of ${color.toLowerCase()} wine` : 'Empty wine glass';

  return (
    <svg className={styles.glass} viewBox="0 0 96 140" fill="none" role="img" aria-label={label}>
      <defs>
        <clipPath id="wine-engine-bowl">
          <path d={BOWL_PATH} />
        </clipPath>
      </defs>
      <g clipPath="url(#wine-engine-bowl)">
        <rect className={liquidClass} x="0" y="0" width="96" height="80" />
      </g>
      <path className={styles.glassLine} d={BOWL_PATH} />
      <path className={styles.glassLine} d={STEM_PATH} />
    </svg>
  );
}

function ResultCard({ wine, number, differsOn, selection, isOpen, onToggle }) {
  const bodyId = `wine-engine-card-${number}`;

  return (
    <div className={styles.card}>
      <button
        type="button"
        className={styles.cardToggle}
        aria-expanded={isOpen}
        aria-controls={bodyId}
        onClick={onToggle}
      >
        <span className={styles.cardNumber} aria-hidden="true">
          {String(number).padStart(2, '0')}
        </span>
        <span className={styles.cardSummary}>
          <span className={styles.cardName}>{wine.name}</span>
          <span className={styles.tags}>
            {DIALS.map((dial) => {
              const chosen = selection[dial.key] !== null;
              const hit = chosen && wine[dial.key] === selection[dial.key];
              return (
                <span
                  key={dial.key}
                  className={classNames(styles.tag, hit && styles.tagHit, chosen && !hit && styles.tagMiss)}
                >
                  {tagFor(dial.key, wine[dial.key])}
                </span>
              );
            })}
          </span>
          {differsOn && (
            <span className={styles.difference}>{describeDifference(wine, selection, differsOn)}</span>
          )}
        </span>
        <svg className={classNames(styles.cardChevron, isOpen && styles.cardChevronOpen)} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {isOpen && (
        <div id={bodyId} className={styles.cardBody}>
          <p className={styles.description}>{wine.description}</p>
          {wine.description2 && <p className={styles.descriptionMore}>{wine.description2}</p>}
          {wine.styleNotes.length > 0 && (
            <ul className={styles.chips}>
              {wine.styleNotes.map((note) => (
                <li key={note} className={styles.chip}>{note}</li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

export default function WineEngine({ credits = null, onResultsChange }) {
  const [selection, setSelection] = useState(EMPTY_SELECTION);
  const [openChoice, setOpenChoice] = useState(OPEN_FIRST);
  const resultsRef = useRef(null);

  const matches = useMemo(() => findMatches(WINES, selection), [selection]);

  // Exact matches first, then the close matches.
  const cards = useMemo(
    () => [...matches.exact.map((wine) => ({ wine, differsOn: null })), ...matches.close],
    [matches]
  );

  const hasResults = cards.length > 0;
  const firstName = hasResults ? cards[0].wine.name : null;
  const openName = openChoice === OPEN_FIRST ? firstName : openChoice;

  // Tells the header when results are showing, so wide screens can open the
  // drawer further and put them beside the dials.
  useEffect(() => {
    if (onResultsChange) onResultsChange(hasResults);
  }, [hasResults, onResultsChange]);

  // A new set of results starts from the top of the results column.
  useEffect(() => {
    if (resultsRef.current) resultsRef.current.scrollTop = 0;
  }, [selection]);

  const pick = (key, value) => {
    setSelection((current) => ({ ...current, [key]: current[key] === value ? null : value }));
    setOpenChoice(OPEN_FIRST);
  };

  const reset = () => {
    setSelection(EMPTY_SELECTION);
    setOpenChoice(OPEN_FIRST);
  };

  let countText = 'wines to choose from';
  if (matches.hasSelection) countText = matches.count === 1 ? 'wine matches' : 'wines match';

  const exactCount = matches.exact.length;
  const closeHeading = exactCount > 0 ? 'Close matches' : 'No exact match. Closest wines';

  if (WINES.length === 0) {
    return (
      <div className={styles.engine}>
        <p className={styles.lead}>The wine list is not available right now.</p>
        {credits}
      </div>
    );
  }

  return (
    <div className={classNames(styles.engine, hasResults && styles.split)}>
      <div className={styles.controls}>
        <div className={styles.intro}>
          <div className={styles.introText}>
            <p className={styles.eyebrow}>Wine Suggestion Engine</p>
            <h2 className={styles.headline}>Not sure what to order? Start here.</h2>
            <p className={styles.lead}>Pick any of the four below to see wines that fit.</p>
          </div>
          <Glass color={selection.color} body={selection.body} />
        </div>

        <div className={styles.dials}>
          {DIALS.map((dial) => {
            const labelId = `wine-engine-dial-${dial.key}`;
            return (
              <div key={dial.key} className={styles.dial} role="group" aria-labelledby={labelId}>
                <span id={labelId} className={styles.dialLabel}>{dial.label}</span>
                <div className={styles.dialOptions}>
                  {dial.options.map((option) => {
                    const isOn = selection[dial.key] === option.value;
                    return (
                      <button
                        key={option.value}
                        type="button"
                        className={classNames(styles.option, isOn && styles.optionOn)}
                        aria-pressed={isOn}
                        onClick={() => pick(dial.key, option.value)}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
          <p className={styles.note}>Click one or more descriptors to find your next gem.</p>
        </div>

        <div className={styles.status}>
          <p className={styles.count} aria-live="polite" aria-atomic="true">
            <span className={styles.countNumber}>{matches.count}</span> {countText}
          </p>
          {matches.hasSelection && (
            <button type="button" className={styles.reset} onClick={reset}>
              Reset
            </button>
          )}
        </div>
      </div>

      {hasResults && (
        <div ref={resultsRef} className={styles.results}>
          {cards.map((card, index) => {
            const name = card.wine.name;
            const isOpen = openName === name;
            return (
              <div key={name} className={styles.cardGroup}>
                {index === 0 && exactCount > 0 && (
                  <h3 className={styles.groupHeading}>Exact matches {'·'} {exactCount}</h3>
                )}
                {index === exactCount && card.differsOn && (
                  <h3 className={styles.groupHeading}>{closeHeading}</h3>
                )}
                <ResultCard
                  wine={card.wine}
                  number={index + 1}
                  differsOn={card.differsOn}
                  selection={selection}
                  isOpen={isOpen}
                  onToggle={() => setOpenChoice(isOpen ? OPEN_NONE : name)}
                />
              </div>
            );
          })}
        </div>
      )}

      {credits && <div className={styles.creditsSlot}>{credits}</div>}
    </div>
  );
}