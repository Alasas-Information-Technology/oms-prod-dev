"use client";

import { Button } from '@/components/ui/button';
import {
  AlertDialog, AlertDialogContent, AlertDialogTitle,
  AlertDialogDescription, AlertDialogFooter, AlertDialogCancel,
} from '@/components/ui/alert-dialog';

interface DiscardModalProps {
  isOpen: boolean;
  isDiscarding: boolean;
  requisitionNo: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function DiscardModal({
  isOpen, isDiscarding, requisitionNo, onConfirm, onCancel,
}: DiscardModalProps) {
  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => { if (!open && !isDiscarding) onCancel(); }}>
      <AlertDialogContent onEscapeKeyDown={(event) => { if (isDiscarding) event.preventDefault(); }}>
        <AlertDialogTitle>Discard draft {requisitionNo}?</AlertDialogTitle>
        <AlertDialogDescription>
          This will permanently delete this draft and all answered questions. This action cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isDiscarding} data-testid="discard-cancel-button">Keep draft</AlertDialogCancel>
          <Button variant="destructive" disabled={isDiscarding} onClick={onConfirm} data-testid="discard-confirm-button">
            {isDiscarding ? 'Discarding...' : 'Yes, discard'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
