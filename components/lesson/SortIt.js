// components/lesson/SortIt.js
// "Sort it": one example at a time, sorted into one of two to four groups.
// After each pick the reader sees whether it was right and why, and the
// example lands in its correct group below. Focus moves to each new example,
// and the last example ends with a count and a way to start over.

'use client';

import { useId, useRef, useState } from 'react';
import LessonStation from './LessonStation';
import styles from './SortIt.module.css';

export default function SortIt({ sort }) {
  const promptId = useId();
  const promptRef = useRef(null);
  // One group id per answered example, in order.
  const [picks, setPicks] = useState([]);
  // How many examples have been revealed (the one on screen is the last).
  const [shown, setShown] = useState(1);

  const { groups, items } = sort;
  const viewing = shown - 1;
  const example = items[viewing];
  const pick = picks[viewing];
  const answered = pick !== undefined;
  const right = answered && pick === example.group;
  const finished = answered && viewing === items.length - 1;
  const labelFor = (id) => groups.find((group) => group.id === id).label;
  const correctCount = picks.filter((groupId, index) => groupId === items[index].group).length;

  const focusPrompt = () => requestAnimationFrame(() => promptRef.current?.focus());

  const choose = (groupId) => {
    if (!answered) setPicks((current) => [...current, groupId]);
  };

  const moveOn = () => {
    setShown((count) => count + 1);
    focusPrompt();
  };

  const restart = () => {
    setPicks([]);
    setShown(1);
    focusPrompt();
  };

  return (
    <LessonStation id="sort-it" tone="dark" eyebrow={sort.eyebrow} title={sort.title} intro={sort.intro}>
      <div className={styles.wrap}>
        <div className={styles.card}>
          <p className={styles.count}>
            Example {shown} of {items.length}
          </p>
          <p id={promptId} className={styles.prompt} ref={promptRef} tabIndex={-1}>
            {example.text}
          </p>

          <div className={styles.groups} role="group" aria-labelledby={promptId}>
            {groups.map((group) => {
              const state = !answered
                ? 'open'
                : group.id === example.group
                  ? 'right'
                  : group.id === pick
                    ? 'picked'
                    : 'other';
              return (
                <button
                  key={group.id}
                  type="button"
                  className={styles.group}
                  data-state={state}
                  aria-disabled={answered ? 'true' : undefined}
                  onClick={() => choose(group.id)}
                >
                  {group.label}
                </button>
              );
            })}
          </div>

          <div className={styles.feedback} aria-live="polite">
            {answered && (
              <>
                <p className={styles.verdict} data-right={right ? 'true' : 'false'}>
                  {right ? 'Right.' : 'Not quite.'} It belongs under {labelFor(example.group)}.
                </p>
                {example.why && <p className={styles.why}>{example.why}</p>}
              </>
            )}
            {finished && (
              <p className={styles.summary}>
                You sorted {correctCount} of {items.length} correctly.
              </p>
            )}
          </div>

          {answered && !finished && (
            <button type="button" className={styles.action} onClick={moveOn}>
              Next example
            </button>
          )}
          {finished && (
            <button type="button" className={styles.action} onClick={restart}>
              Start over
            </button>
          )}
        </div>

        <div className={styles.sorted} data-columns={groups.length}>
          {groups.map((group) => {
            const placed = items.filter((item, index) => picks[index] !== undefined && item.group === group.id);
            return (
              <div key={group.id} className={styles.column}>
                <p className={styles.columnLabel}>{group.label}</p>
                {placed.length > 0 && (
                  <ul className={styles.columnList}>
                    {placed.map((item) => {
                      const missed = picks[items.indexOf(item)] !== item.group;
                      return (
                        <li key={item.text} className={styles.placed}>
                          {item.text}
                          {missed && <span className={styles.missed}>Missed</span>}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </LessonStation>
  );
}