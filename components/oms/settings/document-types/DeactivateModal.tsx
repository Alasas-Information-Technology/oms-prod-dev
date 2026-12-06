"use client";

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogFooter,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { AlertTriangle, Loader2 } from "lucide-react";
import type { DocumentType } from "@/lib/employee-documents/types";

interface DeactivateModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentType: DocumentType | null;
  onConfirm: () => Promise<void>;
  isUpdating: boolean;
}

export function DeactivateModal({
  isOpen,
  onClose,
  documentType,
  onConfirm,
  isUpdating,
}: DeactivateModalProps) {
  if (!documentType) return null;

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent
        className="sm:w-[min(30rem,calc(100vw-1.5rem))] max-w-md p-6"
        data-testid="deactivate-document-type-modal"
      >
        <AlertDialogHeader className="space-y-3">
          <div className="w-12 h-12 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center">
            <AlertTriangle className="size-6" />
          </div>
          <div>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              Deactivate {documentType.displayName}?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground mt-2 leading-relaxed">
              Deactivating hides this document type from all upload pickers and create forms. Existing employee documents of this type will remain safely stored and visible in employee records.
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>

        <div className="p-3 bg-muted/60 rounded-lg text-xs text-muted-foreground">
          <p className="font-semibold text-foreground">What happens next:</p>
          <ul className="list-disc list-inside mt-1 space-y-1">
            <li>Employees cannot select this type for new uploads.</li>
            <li>Historical documents of this type remain valid.</li>
            <li>You can re-activate this document type at any time.</li>
          </ul>
        </div>

        <AlertDialogFooter className="flex flex-row items-center justify-end gap-3 pt-3">
          <Button data-confirm-cancel=""
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isUpdating}
            className="min-h-[44px] px-5"
          >
            Keep Active
          </Button>
          <Button
            type="button"
            variant="default"
            onClick={onConfirm}
            disabled={isUpdating}
            data-testid="confirm-deactivate-btn"
            className="min-h-[44px] px-5 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
          >
            {isUpdating ? (
              <>
                <Loader2 className="size-4 animate-spin mr-2" />
                Deactivating...
              </>
            ) : (
              "Deactivate"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

