// components/lesson/CallSequence.js
// "Calls in a row": one table that unfolds over several guest calls, each
// building on the last. The next call appears once the current one is
// answered and "Next call" is chosen; the result shows after the final call.
// All content comes from the lesson's block file (see lib/lessonBlocks.js).

'use client';

import { useEffect, useRef, useState } from 'react';
import LessonStation from './LessonStation';
import ScenarioCall from './ScenarioCall';
import styles from './CallSequence.module.css';

export default function CallSequence({ sequence }) {
  const total = sequence.calls.length;
  const [results, setResults] = useState(() => sequence.calls.map(() => null));
  const [shownCount, setShownCount] = useState(1);
  const promptRefs = useRef([]);
  const previousShownCount = useRef(1);

  // When a new call appears, move keyboard and screen reader focus to it.
  useEffect(() => {
    if (shownCount > previousShownCount.current) {
      promptRefs.current[shownCount - 1]?.focus();
    }
    previousShownCount.current = shownCount;
  }, [shownCount]);

  const answeredCount = results.filter((result) => result !== null).length;
  const bestCount = results.filter((result) => result === true).length;
  const canShowNext = answeredCount === shownCount && shownCount < total;
  const finished = answeredCount === total;

  function recordPick(index, correct) {
    setResults((previous) => previous.map((result, position) => (position === index ? correct : result)));
  }

  return (
    <LessonStation
      id="table-calls"
      tone="black"
      eyebrow={sequence.eyebrow}
      title={sequence.title}
      intro={sequence.intro}
    >
      <ol className={styles.calls}>
        {sequence.calls.slice(0, shownCount).map((call, index) => (
          <li key={index} className={styles.call}>
            <ScenarioCall
              call={call}
              label={`Call ${index + 1} of ${total}${call.label ? ` · ${call.label}` : ''}`}
              promptRef={(element) => {
                promptRefs.current[index] = element;
              }}
              onPick={(correct) => recordPick(index, correct)}
            />
          </li>
        ))}
      </ol>

      {canShowNext && (
        <button type="button" className={styles.next} onClick={() => setShownCount(shownCount + 1)}>
          Next call
        </button>
      )}

      <p className={styles.summary} aria-live="polite">
        {finished ? `You made the best call ${bestCount} of ${total} times.` : ''}
      </p>
    </LessonStation>
  );
}