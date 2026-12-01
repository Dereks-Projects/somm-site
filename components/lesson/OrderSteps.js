// components/lesson/OrderSteps.js
// "Put it in order": the reader taps steps from a shuffled list in the order
// they happen. A correct tap moves the step into place and reveals why it
// matters; a wrong tap leaves it where it is with a short note. The shuffle
// is fixed for each block, so the server and the browser show the same order.
// All content comes from the lesson's block file (see lib/lessonBlocks.js).

'use client';

import { useEffect, useRef, useState } from 'react';
import LessonStation from './LessonStation';
import { getShuffledOrder } from '../../lib/lessonBlocks';
import styles from './OrderSteps.module.css';

export default function OrderSteps({ order }) {
  const { steps } = order;
  const total = steps.length;
  const displayOrder = getShuffledOrder(steps.map((step) => step.text));

  const [placedCount, setPlacedCount] = useState(0);
  const [misses, setMisses] = useState(0);
  const [message, setMessage] = useState('');
  const remainingRef = useRef(null);
  const resetRef = useRef(null);
  const focusAfterPick = useRef(false);

  const finished = placedCount === total;

  // After a correct pick, keep keyboard focus in the list of remaining steps
  // (or on "Start over" once everything is placed).
  useEffect(() => {
    if (!focusAfterPick.current) return;
    focusAfterPick.current = false;
    if (finished) resetRef.current?.focus();
    else remainingRef.current?.querySelector('button')?.focus();
  }, [placedCount, finished]);

  function pick(stepIndex) {
    if (stepIndex === placedCount) {
      const nextCount = placedCount + 1;
      focusAfterPick.current = true;
      setPlacedCount(nextCount);
      setMessage(nextCount === total ? '' : `Step ${nextCount} is in place.`);
    } else {
      setMisses(misses + 1);
      setMessage(`Not yet. "${steps[stepIndex].text}" comes later.`);
    }
  }

  function startOver() {
    setPlacedCount(0);
    setMisses(0);
    setMessage('');
  }

  return (
    <LessonStation
      id="put-in-order"
      tone="dark"
      eyebrow={order.eyebrow}
      title={order.title}
      intro={order.intro}
    >
      <div className={styles.wrap}>
        {placedCount > 0 && (
          <ol className={styles.placed} aria-label="Your order">
            {steps.slice(0, placedCount).map((step, index) => (
              <li key={step.text} className={styles.placedStep}>
                <span className={styles.number} aria-hidden="true">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className={styles.stepText}>{step.text}</p>
                  {step.why && <p className={styles.why}>{step.why}</p>}
                </div>
              </li>
            ))}
          </ol>
        )}

        <p className={styles.status} aria-live="polite">
          {finished
            ? `All ${total} steps in order${misses > 0 ? `, with ${misses} ${misses === 1 ? 'miss' : 'misses'}` : ''}.`
            : message}
        </p>

        {finished ? (
          <button type="button" className={styles.startOver} onClick={startOver} ref={resetRef}>
            Start over
          </button>
        ) : (
          <div>
            <p className={styles.prompt} id="put-in-order-prompt">
              {placedCount === 0 ? 'Tap the first step' : `Tap step ${placedCount + 1} of ${total}`}
            </p>
            <ul className={styles.options} ref={remainingRef} aria-labelledby="put-in-order-prompt">
              {displayOrder
                .filter((stepIndex) => stepIndex >= placedCount)
                .map((stepIndex) => (
                  <li key={steps[stepIndex].text}>
                    <button type="button" className={styles.option} onClick={() => pick(stepIndex)}>
                      {steps[stepIndex].text}
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        )}
      </div>
    </LessonStation>
  );
}