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
import { Trash2, ShieldAlert, Loader2, Info } from "lucide-react";
import type { DocumentType } from "@/lib/employee-documents/types";

interface DeleteDocumentTypeModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentType: DocumentType | null;
  onConfirm: () => Promise<void>;
  isDeleting: boolean;
  onOpenDeactivate?: (docType: DocumentType) => void;
}

export function DeleteDocumentTypeModal({
  isOpen,
  onClose,
  documentType,
  onConfirm,
  isDeleting,
  onOpenDeactivate,
}: DeleteDocumentTypeModalProps) {
  if (!documentType) return null;

  const isSystem = Boolean(documentType.isSystem);

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <AlertDialogContent
        className="sm:w-[min(30rem,calc(100vw-1.5rem))] max-w-md p-6"
        data-testid="delete-document-type-modal"
      >
        <AlertDialogHeader className="space-y-3">
          <div
            className={`w-12 h-12 rounded-full flex items-center justify-center ${
              isSystem
                ? "bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400"
                : "bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400"
            }`}
          >
            {isSystem ? <ShieldAlert className="size-6" /> : <Trash2 className="size-6" />}
          </div>
          <div>
            <AlertDialogTitle className="text-base font-bold text-foreground">
              {isSystem
                ? `System Type: ${documentType.displayName}`
                : `Delete ${documentType.displayName}?`}
            </AlertDialogTitle>
            <AlertDialogDescription className="text-xs text-muted-foreground mt-2 leading-relaxed">
              {isSystem
                ? "System document types cannot be deleted to preserve core compliance rules and historical records. You can deactivate it instead to hide it from upload pickers."
                : "Are you sure you want to delete this custom document type? Once deleted, it will no longer be available in the system registry."}
            </AlertDialogDescription>
          </div>
        </AlertDialogHeader>

        {isSystem ? (
          <div className="p-3 bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 rounded-lg text-xs text-blue-900 dark:text-blue-300 flex items-start gap-2">
            <Info className="size-4 shrink-0 mt-0.5 text-blue-600" />
            <span>
              Core documents such as Passports and Emirates IDs are required by labor regulations and platform integrity checks.
            </span>
          </div>
        ) : (
          <div className="p-3 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 rounded-lg text-xs text-rose-900 dark:text-rose-200">
            <p className="font-semibold">Caution:</p>
            <p className="mt-0.5">
              If employees already have documents uploaded under this type, deleting it may be refused by the server. Consider deactivating instead if files exist.
            </p>
          </div>
        )}

        <AlertDialogFooter className="flex flex-row items-center justify-end gap-3 pt-3">
          <Button data-confirm-cancel=""
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isDeleting}
            className="min-h-[44px] px-5"
          >
            {isSystem ? "Close" : "Cancel"}
          </Button>

          {isSystem ? (
            onOpenDeactivate && (
              <Button
                type="button"
                variant="default"
                onClick={() => {
                  onClose();
                  onOpenDeactivate(documentType);
                }}
                className="min-h-[44px] px-5 bg-amber-600 hover:bg-amber-700 text-white font-semibold"
              >
                Deactivate Instead
              </Button>
            )
          ) : (
            <Button
              type="button"
              variant="destructive"
              onClick={onConfirm}
              disabled={isDeleting}
              data-testid="confirm-delete-btn"
              className="min-h-[44px] px-5 font-semibold"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-2" />
                  Deleting...
                </>
              ) : (
                "Delete Document Type"
              )}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

