'use client';

import { FileText, GitFork, Sparkles } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import styles from './ReviewAdvice.module.css';

export function AdviceLoadingDialog({ saving = false }: { saving?: boolean }) {
  return (
    <Dialog open>
      <DialogContent
        className={`${styles.dialog} motion-reduce:animate-none motion-reduce:transition-none`}
        onEscapeKeyDown={(event) => event.preventDefault()}
        onInteractOutside={(event) => event.preventDefault()}
      >
        <div className={styles.signal} aria-hidden="true">
          <FileText />
          <span />
          <Sparkles />
          <span />
          <GitFork />
        </div>
        <DialogTitle>{saving ? 'Preparing route advice' : 'Evaluating delivery routes'}</DialogTitle>
        <DialogDescription role="status">
          {saving ? 'Saving the latest version of your request.' : 'Comparing available routes against your brief, timing, and budget.'}
        </DialogDescription>
      </DialogContent>
    </Dialog>
  );
}
