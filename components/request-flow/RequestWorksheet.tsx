import { useEffect, useRef, type ReactNode } from 'react';
import { WIZARD_STEPS } from './WizardRail';
import styles from './RequestWorksheet.module.css';

const headings = ['The need', 'Work details', 'Budget', 'Review'];

export function RequestWorksheet({
  step, requisitionNo, completedSteps, children,
}: {
  step: number;
  requisitionNo?: string;
  completedSteps: Set<number>;
  children: ReactNode;
}) {
  const previousStep = useRef(step);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    heading.current?.focus();
  }, [step]);

  return (
    <div className={styles.worksheet} data-request-worksheet>
      <header className={styles.header}>
        <h1>Edit request</h1>
        {requisitionNo && <span>{requisitionNo}</span>}
      </header>
      <div className={styles.layout}>
        <ol aria-label="Request progress" className={styles.index}>
          {WIZARD_STEPS.map(({ number }) => (
            <li key={number} data-current={number === step}>
              <span>{String(number).padStart(2, '0')}</span>
              {headings[number - 1]}
              <span className={styles.stepStatus}>
                {number === step ? 'Current' : completedSteps.has(number) ? 'Complete' : number < step ? 'Available' : 'Locked'}
              </span>
            </li>
          ))}
        </ol>
        <section aria-labelledby="request-step-heading" className={styles.content}>
          <p className={styles.progress}>Step {step} of {headings.length}</p>
          <h2 id="request-step-heading" tabIndex={-1} ref={heading}>{headings[step - 1]}</h2>
          {children}
        </section>
      </div>
    </div>
  );
}
