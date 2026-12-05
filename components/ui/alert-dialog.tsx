"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { CircleHelp, TriangleAlert } from "lucide-react";

import { cn } from "./utils";
import { buttonVariants } from "./button";

type ConfirmationSurface = {
  origin: HTMLElement | null;
  touch: boolean;
  tone?: "default" | "destructive";
  cancelRef: React.RefObject<HTMLButtonElement | null>;
};

const ConfirmationContext = React.createContext<ConfirmationSurface | null>(null);

let clickOrigin: HTMLElement | null = null;
let touchClick = false;

function actionOrigin(target: EventTarget | null): HTMLElement | null {
  if (!(target instanceof Element)) return null;
  const menuTriggerId = target.closest('[role="menu"]')?.getAttribute("aria-labelledby");
  const menuTrigger = menuTriggerId ? document.getElementById(menuTriggerId) : null;
  return menuTrigger ?? target.closest<HTMLElement>('button, [role="button"], a[href], input[type="submit"]');
}

/** Captures the action for controlled confirmations opened by a click without focus. */
export function trackConfirmationTriggers() {
  let reset: ReturnType<typeof setTimeout> | undefined;
  function record(event: MouseEvent) {
    clickOrigin = actionOrigin(event.target);
    touchClick = "pointerType" in event && event.pointerType === "touch";
    clearTimeout(reset);
    // Keep the origin only through the render caused by this interaction.
    reset = setTimeout(() => {
      clickOrigin = null;
      touchClick = false;
    }, 0);
  }
  document.addEventListener("click", record, true);
  return () => {
    document.removeEventListener("click", record, true);
    clearTimeout(reset);
    clickOrigin = null;
    touchClick = false;
  };
}

type AlertDialogProps = React.ComponentProps<typeof AlertDialogPrimitive.Root> & {
  /** Pass the action button when opening from an event or a menu. */
  anchor?: HTMLElement | null;
  tone?: ConfirmationSurface["tone"];
};

function AlertDialog({ anchor, tone, open, children, ...props }: AlertDialogProps) {
  const [presentation, setPresentation] = React.useState<{
    open: boolean;
    touch: boolean;
    origin: HTMLElement | null;
  }>({ open: false, touch: false, origin: null });
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  React.useLayoutEffect(() => {
    if (!open) {
      setPresentation(previous => previous.open ? { ...previous, open: false } : previous);
      return;
    }

    const focused = document.activeElement;
    const trigger = anchor ?? clickOrigin ?? actionOrigin(focused);
    const origin = trigger ?? (focused instanceof HTMLElement && focused !== document.body ? focused : null);
    const touch = touchClick || Boolean(
      window.matchMedia?.("(pointer: coarse)").matches ||
      window.matchMedia?.("(any-pointer: coarse)").matches ||
      window.matchMedia?.("(max-width: 47.999rem)").matches
    );
    setPresentation({ open: true, touch, origin });
  }, [anchor, open]);

  return (
    <ConfirmationContext.Provider value={{ touch: presentation.touch, origin: presentation.origin, tone, cancelRef }}>
      <AlertDialogPrimitive.Root
        data-slot="alert-dialog"
        open={open === undefined ? undefined : open && presentation.open}
        {...props}
      >
        {children}
      </AlertDialogPrimitive.Root>
    </ConfirmationContext.Provider>
  );
}

function AlertDialogTrigger(props: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  );
}

function AlertDialogOverlay({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  return (
    <AlertDialogPrimitive.Overlay
      data-slot="alert-dialog-overlay"
      className={cn(
        "data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/40 dark:bg-black/65 duration-150 motion-reduce:animate-none",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogContent({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
  const surface = React.useContext(ConfirmationContext);
  const { children, onCloseAutoFocus, onOpenAutoFocus, ...contentProps } = props;
  const contentRef = React.useRef<HTMLDivElement>(null);

  function focusCancel(event: Event) {
    onOpenAutoFocus?.(event);
    const cancel = surface?.cancelRef.current ?? contentRef.current?.querySelector<HTMLElement>("[data-confirm-cancel]");
    if (!event.defaultPrevented && cancel) {
      event.preventDefault();
      cancel.focus();
    }
  }

  function restoreFocus(event: Event) {
    onCloseAutoFocus?.(event);
    if (!event.defaultPrevented && surface?.origin?.isConnected) {
      event.preventDefault();
      surface.origin.focus({ preventScroll: true });
    }
  }

  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        data-presentation={surface?.touch ? "sheet" : "dialog"}
        className={cn(
          "confirmation-dialog bg-card dark:bg-popover text-card-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] max-h-[calc(100dvh-2rem)] gap-5 overflow-y-auto rounded-2xl border border-border/80 dark:border-[color:var(--overlay-border)] p-6 shadow-lg duration-150 motion-reduce:animate-none sm:max-w-[30rem]",
          className,
        )}
        {...contentProps}
        ref={contentRef}
        onOpenAutoFocus={focusCancel}
        onCloseAutoFocus={restoreFocus}
      >
        {children}
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  );
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  const surface = React.useContext(ConfirmationContext);
  const Icon = surface?.tone === "destructive" ? TriangleAlert : CircleHelp;
  return (
    <div data-slot="alert-dialog-header" className={cn("flex flex-col gap-1.5 text-start", className)} {...props}>
      {surface?.touch && surface.tone && (
        <div aria-hidden="true" className={cn(
          "mx-auto mb-3 grid size-12 place-items-center rounded-full bg-muted text-foreground",
          surface.tone === "destructive" && "bg-destructive/10 text-destructive",
        )}>
          <Icon className="size-6" />
        </div>
      )}
      {props.children}
    </div>
  );
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "flex flex-wrap justify-end gap-2 max-sm:[&_button]:min-h-11 max-[360px]:[&>button]:w-full motion-reduce:[&_button]:transition-none",
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn("text-lg font-semibold", className)}
      {...props}
    />
  );
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("text-muted-foreground text-sm", className)}
      {...props}
    />
  );
}

const reduceButtonMotion = "motion-reduce:transition-none motion-reduce:active:scale-100 motion-reduce:active:translate-y-0";

function AlertDialogAction({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action>) {
  return (
    <AlertDialogPrimitive.Action
      className={cn(
        buttonVariants(),
        "border-transparent bg-foreground text-background hover:bg-foreground/90",
        reduceButtonMotion,
        className,
      )}
      {...props}
    />
  );
}

function AlertDialogCancel({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel>) {
  const surface = React.useContext(ConfirmationContext);
  return (
    <AlertDialogPrimitive.Cancel
      ref={surface?.cancelRef}
      className={cn(buttonVariants({ variant: surface?.touch ? "outline" : "ghost" }), reduceButtonMotion, className)}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
