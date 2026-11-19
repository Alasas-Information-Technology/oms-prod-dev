'use client';

import { useState } from 'react';
import { Check, Circle, Pause, Play } from 'lucide-react';
import { AiOrb } from '@/components/ui/ai-orb';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import styles from './ReviewAdvice.module.css';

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
            <DialogTitle className={styles.analysisTitle}>Preparing your route recommendation</DialogTitle>
            <DialogDescription className={styles.analysisDescription}>
              AI-assisted analysis of your requisition.
            </DialogDescription>
          </div>
        </div>

        <div className={styles.activity} role="status" aria-live="polite">
          <span className={styles.activityDot} data-paused={paused} aria-hidden="true" />
          <span>{saving ? 'Saving your latest request' : 'Evaluating delivery routes'}</span>
          <span className={styles.activeLabel}>In progress</span>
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
            {saving ? <Circle aria-hidden="true" /> : <Check aria-hidden="true" />}
            <span>Prepare request</span>
            <span>{saving ? 'In progress' : 'Complete'}</span>
          </li>
          <li data-active={!saving}>
            <Circle aria-hidden="true" />
            <span>Generate route advice</span>
            <span>{saving ? 'Pending' : 'In progress'}</span>
          </li>
        </ol>

        <div className={styles.analysisFooter}>
          <p>Your recommendation will open automatically.</p>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setPaused(!paused)}
            aria-label={paused ? 'Resume animation' : 'Pause animation'}
            aria-pressed={paused}
          >
            {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
            <span>{paused ? 'Resume motion' : 'Pause motion'}</span>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
