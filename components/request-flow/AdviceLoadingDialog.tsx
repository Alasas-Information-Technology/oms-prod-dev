'use client';

import { useState } from 'react';
import { Check, Circle, Pause, Play } from 'lucide-react';
import { AiOrb } from '@/components/ui/ai-orb';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import styles from './ReviewAdvice.module.css';
import Loader from '../ui/loader';

export function AdviceLoadingDialog({ saving = false }: { saving?: boolean }) {
  const [paused, setPaused] = useState(false);
  return (
    <Dialog open>
      <DialogContent
        className={styles.dialog}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          document.getElementById('requisition-review-summary')?.focus({ preventScroll: true });
        }}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div className={styles.analysisHeader}>
          <div className={styles.orbFrame}>
            <AiOrb decorative size="lg" state={saving ? 'thinking' : 'reasoning'} paused={paused} colorToken="--foreground" />
          </div>
          <div>
            <DialogTitle className={styles.analysisTitle}>Preparing your FLEXIS recommendation</DialogTitle>
            <DialogDescription className={styles.analysisDescription}>
              FLEXIS assisted analysis of your requisition.
            </DialogDescription>
          </div>
        </div>

        <div className={styles.activity} role="status" aria-live="polite">
          <span className={styles.activityDot} data-paused={paused} aria-hidden="true" />
          <span>{saving ? 'Saving your latest requisition' : 'Evaluating the FLEXIS recommendation'}</span>
          <span className={styles.activeLabel}> <Loader variant='bars' size={12} aria-hidden="true" /> In progress</span>
        </div>

        <div className={styles.analysisContext}>
          <p>Analysis considers</p>
          <div className={styles.contextList}>
            <span>Request brief</span>
            <span>Timing & commitment</span>
            <span>Budget & funding</span>
          </div>
        </div>

        <ol className={styles.analysisSteps}>
          <li data-active={saving}>
            {saving ? <Loader variant='spinner' size={16} aria-hidden="true" /> : <Check aria-hidden="true" />}
            <span>Analyzing your request</span>
            <span>{saving ? 'In progress' : 'Complete'}</span>
          </li>
          <li data-active={!saving}>
            {!saving ? <Loader variant='spinner' size={16} aria-hidden="true" /> : <Circle aria-hidden="true" className='text-muted-foreground' />}
            <span>Generate FLEXIS suggestive requisition</span>
            <span>{saving ? 'Pending' : 'In progress'}</span>
          </li>
        </ol>


      </DialogContent>
    </Dialog>
  );
}
