"use client"

import { createContext, useCallback, useContext, useEffect, useRef, useState, type SyntheticEvent } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  trackConfirmationTriggers,
} from "@/components/ui/alert-dialog"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/components/ui/utils"
import { Loader2 } from "lucide-react"
import { toast } from "@/components/ui/sonner"

type ConfirmVariant = "default" | "destructive"

type ConfirmOptions = {
  title?: string
  description?: string
  confirmLabel?: string
  cancelLabel?: string
  variant?: ConfirmVariant
  successMessage?: string
}

const DEFAULTS: Required<ConfirmOptions> = {
  title: "Are you sure?",
  description: "This action cannot be undone.",
  confirmLabel: "Confirm",
  cancelLabel: "Cancel",
  variant: "default",
  successMessage: "",
}

type ConfirmFn = (
  opts: ConfirmOptions,
  onConfirm: () => void | boolean | Promise<void | boolean>,
) => (event?: SyntheticEvent<HTMLElement> | HTMLElement | null) => void

const ConfirmContext = createContext<ConfirmFn | null>(null)

/**
 * Hook that opens a desktop dialog or a touch-friendly bottom sheet.
 * Must be used inside a `<ConfirmProvider>`.
 *
 * @example
 * ```tsx
 * const confirm = useConfirm()
 *
 * const handleDelete = confirm(
 *   {
 *     title: "Delete record?",
 *     description: "This will permanently remove the record.",
 *     confirmLabel: "Delete",
 *     successMessage: "Record deleted.",
 *     variant: "destructive",
 *   },
 *   async () => {
 *     await deleteRecord(id)
 *   },
 * )
 *
 * return <Button onClick={handleDelete}>Delete</Button>
 * ```
 */
export function useConfirm(): ConfirmFn {
  const ctx = useContext(ConfirmContext)
  if (!ctx) {
    throw new Error("useConfirm must be used within a <ConfirmProvider>")
  }
  return ctx
}

/**
 * Provider that renders one shared confirmation at a time.
 * Place this once near the root of your app (e.g. in Providers).
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const [anchor, setAnchor] = useState<HTMLElement | null>()
  const [options, setOptions] = useState<Required<ConfirmOptions>>(DEFAULTS)
  const [pending, setPending] = useState(false)
  const onConfirmRef = useRef<(() => void | boolean | Promise<void | boolean>) | null>(null)

  useEffect(trackConfirmationTriggers, [])

  const confirm: ConfirmFn = useCallback(
    (opts, onConfirm) => {
      return (event) => {
        setAnchor(event instanceof HTMLElement || event === null ? event : event?.currentTarget)
        setOptions({ ...DEFAULTS, ...opts })
        onConfirmRef.current = onConfirm
        setOpen(true)
      }
    },
    [],
  )

  const handleOpenChange = useCallback((next: boolean) => {
    if (pending) return
    if (!next) onConfirmRef.current = null
    setOpen(next)
  }, [pending])

  async function handleConfirm(event?: SyntheticEvent<HTMLButtonElement>) {
    event?.preventDefault()
    const action = onConfirmRef.current
    if (!action) {
      setOpen(false)
      return
    }
    onConfirmRef.current = null
    setPending(true)

    try {
      const result = await action()
      setPending(false)
      setOpen(false)
      if (result !== false && options.successMessage) toast.decision(options.successMessage)
    } catch {
      setPending(false)
      setOpen(false)
      toast.error("Couldn't complete the action. Try again.")
    }
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <AlertDialog open={open} onOpenChange={handleOpenChange} anchor={anchor} tone={options.variant}>
        <AlertDialogContent
          className="sm:max-w-[420px]"
          onEscapeKeyDown={(event) => {
            if (pending) event.preventDefault()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>{options.title}</AlertDialogTitle>
            <AlertDialogDescription>{options.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>{options.cancelLabel}</AlertDialogCancel>
            <AlertDialogAction
              disabled={pending}
              onClick={handleConfirm}
              className={cn(
                options.variant === "destructive" && buttonVariants({ variant: "destructive" }),
                "min-w-[7.5rem] font-semibold",
              )}
            >
              {pending && (
                <Loader2
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              )}
              {options.confirmLabel}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </ConfirmContext.Provider>
  )
}
