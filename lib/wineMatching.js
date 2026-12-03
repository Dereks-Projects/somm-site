// lib/wineMatching.js
// Matching rules for the Wine Suggestion Engine in the header drawer
// (components/wine-engine/WineEngine.js). Plain functions with no React, so
// the rules can be tested on their own. The wines live in
// data/wineRecommendations.json; nothing about a wine is written here.

// The four dials, in the order they appear. Each option's "value" must match
// the wording in the data file exactly; "label" is the button text and "tag"
// is the wording on a result card.
export const DIALS = [
  {
    key: 'color',
    label: 'Color',
    word: 'color',
    options: [
      { value: 'White', label: 'White', tag: 'White' },
      { value: 'Red', label: 'Red', tag: 'Red' },
    ],
  },
  {
    key: 'body',
    label: 'Body',
    word: 'body',
    options: [
      { value: 'Lighter Body', label: 'Lighter', tag: 'Lighter body' },
      { value: 'Fuller Body', label: 'Fuller', tag: 'Fuller body' },
    ],
  },
  {
    key: 'dryness',
    label: 'Dryness',
    word: 'dryness',
    options: [
      { value: 'Less Dry', label: 'Less dry', tag: 'Less dry' },
      { value: 'More Dry', label: 'More dry', tag: 'More dry' },
    ],
  },
  {
    key: 'origin',
    label: 'Origin',
    word: 'origin',
    options: [
      { value: 'New World', label: 'New World', tag: 'New World' },
      { value: 'Old World', label: 'Old World', tag: 'Old World' },
    ],
  },
];

export const EMPTY_SELECTION = Object.freeze({
  color: null,
  body: null,
  dryness: null,
  origin: null,
});

// Close matches appear once at least two dials are set and three or fewer
// wines match exactly. At most four are shown.
export const CLOSE_MATCH_MIN_DIALS = 2;
export const CLOSE_MATCH_MAX_EXACT = 3;
export const MAX_CLOSE_MATCHES = 4;

const DIAL_KEYS = DIALS.map((dial) => dial.key);

// A close match may differ on any dial except color.
const CLOSE_MATCH_KEYS = DIAL_KEYS.filter((key) => key !== 'color');

function findOption(key, value) {
  const dial = DIALS.find((item) => item.key === key);
  return dial ? dial.options.find((option) => option.value === value) : undefined;
}

function isText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

// The card wording for one dial value, for example "Lighter body".
export function tagFor(key, value) {
  const option = findOption(key, value);
  return option ? option.tag : '';
}

// Reads the data file and returns only the wines that are complete. Anything
// incomplete is left out and described in "problems", which the drawer prints
// as warnings during `pnpm dev`, so a typo in the data file never breaks the
// header.
export function prepareWines(data) {
  const problems = [];
  const source = data && Array.isArray(data.wines) ? data.wines : [];

  if (source.length === 0) problems.push('No wines found in the data file.');

  const seen = new Set();
  const wines = [];

  source.forEach((raw, index) => {
    const label = raw && isText(raw.name) ? raw.name.trim() : `wine number ${index + 1}`;

    if (!raw || !isText(raw.name)) {
      problems.push(`${label}: missing "name". Left out.`);
      return;
    }
    if (seen.has(label)) {
      problems.push(`${label}: listed twice. The second one is left out.`);
      return;
    }
    const badDial = DIAL_KEYS.find((key) => !findOption(key, raw[key]));
    if (badDial) {
      problems.push(`${label}: "${badDial}" is "${raw[badDial]}", which is not one of the dial choices. Left out.`);
      return;
    }
    if (!isText(raw.description)) {
      problems.push(`${label}: missing "description". Left out.`);
      return;
    }

    const notes = Array.isArray(raw.styleNotes) ? raw.styleNotes : raw['style notes'];

    seen.add(label);
    wines.push({
      name: label,
      color: raw.color,
      body: raw.body,
      dryness: raw.dryness,
      origin: raw.origin,
      styleNotes: Array.isArray(notes) ? notes.filter(isText).map((note) => note.trim()) : [],
      description: raw.description.trim(),
      description2: isText(raw.description2) ? raw.description2.trim() : '',
    });
  });

  return { wines, problems };
}

// Takes one wine from each group in turn, so the close matches show a mix of
// "differs on body", "differs on dryness", and "differs on origin".
function takeInTurn(groups, limit) {
  const picked = [];
  let round = 0;
  while (picked.length < limit) {
    const fromThisRound = groups
      .map((group) => group[round])
      .filter((item) => item !== undefined);
    if (fromThisRound.length === 0) break;
    picked.push(...fromThisRound.slice(0, limit - picked.length));
    round += 1;
  }
  return picked;
}

// The heart of the engine. Given the wines and the dial settings, returns:
//   hasSelection  true once any dial is set
//   count         how many wines match (every wine until a dial is set)
//   exact         wines that match every dial that is set
//   close         wines one setting off (never a different color), each as
//                 { wine, differsOn } where differsOn is the dial's key
export function findMatches(wines, selection) {
  const activeKeys = DIAL_KEYS.filter((key) => selection[key] !== null && selection[key] !== undefined);
  const hasSelection = activeKeys.length > 0;

  const scored = wines.map((wine) => ({
    wine,
    misses: activeKeys.filter((key) => wine[key] !== selection[key]),
  }));

  const exact = hasSelection
    ? scored.filter((item) => item.misses.length === 0).map((item) => item.wine)
    : [];

  let close = [];
  if (activeKeys.length >= CLOSE_MATCH_MIN_DIALS && exact.length <= CLOSE_MATCH_MAX_EXACT) {
    const groups = CLOSE_MATCH_KEYS.map((key) =>
      scored
        .filter((item) => item.misses.length === 1 && item.misses[0] === key)
        .map((item) => ({ wine: item.wine, differsOn: key }))
    );
    close = takeInTurn(groups, MAX_CLOSE_MATCHES);
  }

  return {
    activeKeys,
    hasSelection,
    count: hasSelection ? exact.length : wines.length,
    exact,
    close,
  };
}

// The line on a close match, for example
// "Differs on dryness: Less dry, not More dry".
export function describeDifference(wine, selection, key) {
  const dial = DIALS.find((item) => item.key === key);
  if (!dial) return '';
  return `Differs on ${dial.word}: ${tagFor(key, wine[key])}, not ${tagFor(key, selection[key])}`;
}