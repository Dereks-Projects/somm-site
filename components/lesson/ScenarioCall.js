// components/lesson/ScenarioCall.js
// One guest call: the prompt, the possible answers, and the feedback after a
// pick, plus an optional note (such as a policy caveat) shown after any pick.
// The best call is marked once the reader chooses. Shared by Scenario (one
// call) and CallSequence (several calls in a row), so both look and behave the
// same. Styles live in Scenario.module.css.

'use client';

import { useState } from 'react';
import styles from './Scenario.module.css';

function getChoiceState(choice, index, pickedIndex) {
  if (pickedIndex === null) return 'open';
  if (choice.correct) return 'best';
  return index === pickedIndex ? 'picked' : 'other';
}

const TAGS = { best: 'Best call', picked: 'Your pick' };

/**
 * @param {{ prompt: string, choices: { text: string, correct: boolean, feedback: string }[],
 *          note?: { label: string, text: string } }} call
 * @param {string} [label] - Small line above the prompt, such as "Call 2 of 3".
 * @param {Function} [promptRef] - Lets a parent move keyboard focus to the prompt.
 * @param {(correct: boolean) => void} [onPick] - Called once, when the reader chooses.
 */
export default function ScenarioCall({ call, label = '', promptRef = undefined, onPick = undefined }) {
  const [pickedIndex, setPickedIndex] = useState(null);
  const answered = pickedIndex !== null;
  const picked = answered ? call.choices[pickedIndex] : null;

  function choose(index) {
    if (answered) return;
    setPickedIndex(index);
    onPick?.(call.choices[index].correct);
  }

  return (
    <div className={styles.wrap}>
      {label && <p className={styles.callLabel}>{label}</p>}
      <p className={styles.prompt} ref={promptRef} tabIndex={promptRef ? -1 : undefined}>
        {call.prompt}
      </p>

      <ul className={styles.choices}>
        {call.choices.map((choice, index) => {
          const state = getChoiceState(choice, index, pickedIndex);

          return (
            <li key={index}>
              <button
                type="button"
                className={styles.choice}
                data-state={state}
                aria-disabled={answered}
                onClick={() => choose(index)}
              >
                <span>{choice.text}</span>
                {TAGS[state] && <span className={styles.tag}>{TAGS[state]}</span>}
              </button>
            </li>
          );
        })}
      </ul>

      <div className={styles.feedback} aria-live="polite">
        {picked && (
          <>
            <p className={styles.verdict}>{picked.correct ? 'Good call.' : 'Not quite.'}</p>
            <p className={styles.feedbackText}>{picked.feedback}</p>
            {call.note && (
              <div className={styles.note}>
                <p className={styles.callLabel}>{call.note.label}</p>
                <p className={styles.noteText}>{call.note.text}</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}