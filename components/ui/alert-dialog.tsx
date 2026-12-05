"use client";

import * as React from "react";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { Arrow as PopoverArrow, Close as PopoverClose } from "@radix-ui/react-popover";

import { cn } from "./utils";
import { buttonVariants } from "./button";
import { Popover, PopoverAnchor, PopoverContent, PopoverTrigger } from "./popover";

type ConfirmationSurface = {
  origin: HTMLElement | null;
  anchored: boolean;
  titleId: string;
  descriptionId: string;
  cancelRef: React.RefObject<HTMLButtonElement | null>;
};

const ConfirmationContext = React.createContext<ConfirmationSurface | null>(null);

let clickOrigin: HTMLElement | null = null;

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
    clearTimeout(reset);
    // Keep the origin only through the render caused by this interaction.
    reset = setTimeout(() => { clickOrigin = null; }, 0);
  }
  document.addEventListener("click", record, true);
  return () => {
    document.removeEventListener("click", record, true);
    clearTimeout(reset);
    clickOrigin = null;
  };
}

type AlertDialogProps = React.ComponentProps<typeof AlertDialogPrimitive.Root> & {
  /** Pass the action button when opening from an event or a menu. */
  anchor?: HTMLElement | null;
  /** For confirmations raised by the application without an action button. */
  modalOnly?: boolean;
};

function AlertDialog({ anchor, modalOnly, open, onOpenChange, children, ...props }: AlertDialogProps) {
  const [presentation, setPresentation] = React.useState<{
    open: boolean;
    anchored: boolean;
    origin: HTMLElement | null;
  }>({ open: false, anchored: false, origin: null });
  const id = React.useId();
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  React.useLayoutEffect(() => {
    if (!open) {
      setPresentation(previous => previous.open ? { ...previous, open: false } : previous);
      return;
    }

    const focused = document.activeElement;
    const trigger = anchor ?? clickOrigin ?? actionOrigin(focused);
    const origin = trigger ?? (focused instanceof HTMLElement && focused !== document.body ? focused : null);
    const anchored = !modalOnly && anchor !== null && Boolean(trigger?.isConnected) &&
      (window.matchMedia?.("(min-width: 48rem)").matches ?? false);
    setPresentation({ open: true, anchored, origin });
  }, [anchor, modalOnly, open]);

  const { anchored, origin } = presentation;
  const context = { anchored, origin, titleId: `${id}-title`, descriptionId: `${id}-description`, cancelRef };

  return (
    <ConfirmationContext.Provider value={context}>
      {anchored && origin ? (
        <Popover open={open && presentation.open} onOpenChange={onOpenChange} modal>
          <PopoverAnchor virtualRef={{ current: origin }} />
          {children}
        </Popover>
      ) : (
        <AlertDialogPrimitive.Root
          data-slot="alert-dialog"
          open={open === undefined ? undefined : open && presentation.open}
          onOpenChange={onOpenChange}
          {...props}
        >
          {children}
        </AlertDialogPrimitive.Root>
      )}
    </ConfirmationContext.Provider>
  );
}

function AlertDialogTrigger(props: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  const surface = React.useContext(ConfirmationContext);
  return surface?.anchored ? <PopoverTrigger {...props} /> : <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />;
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

  if (surface?.anchored) {
    return (
      <PopoverContent
        {...contentProps}
        ref={contentRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={props["aria-labelledby"] ?? surface.titleId}
        aria-describedby={"aria-describedby" in props ? props["aria-describedby"] : surface.descriptionId}
        align="center"
        sideOffset={2}
        arrowPadding={10}
        collisionPadding={12}
        hideWhenDetached={false}
        onCloseAutoFocus={restoreFocus}
        onOpenAutoFocus={focusCancel}
        onInteractOutside={event => event.preventDefault()}
        className={cn(
          className,
          "confirmation-popover w-80 max-w-[calc(100vw-1.5rem)] overflow-visible rounded-lg border-border/80 bg-popover p-0 shadow-md backdrop-blur-none duration-150 motion-reduce:animate-none sm:p-0",
        )}
      >
        <div className="confirmation-popover-body grid max-h-(--radix-popover-content-available-height) gap-2.5 overflow-y-auto rounded-[inherit] p-3.5">
          {children}
        </div>
        <PopoverArrow asChild width={12} height={6} aria-hidden="true" data-testid="confirmation-arrow">
          <svg viewBox="0 0 12 6" className="pointer-events-none fill-popover stroke-border/80 dark:stroke-[color:var(--overlay-border)]">
            <path d="M0 0 L6 6 L12 0" strokeLinejoin="round" />
          </svg>
        </PopoverArrow>
      </PopoverContent>
    );
  }

  return (
    <AlertDialogPortal>
      <AlertDialogOverlay />
      <AlertDialogPrimitive.Content
        data-slot="alert-dialog-content"
        className={cn(
          "bg-card dark:bg-popover text-card-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 fixed top-[50%] left-[50%] z-50 grid w-full max-w-[calc(100%-2rem)] translate-x-[-50%] translate-y-[-50%] max-h-[calc(100dvh-2rem)] gap-4 overflow-y-auto rounded-xl border border-border/80 dark:border-[color:var(--overlay-border)] p-5 shadow-2xl duration-150 motion-reduce:animate-none sm:max-w-md",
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
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn("flex flex-col gap-1.5 text-start", className)}
      {...props}
    />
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
  const surface = React.useContext(ConfirmationContext);
  if (surface?.anchored) {
    return <h2 data-slot="alert-dialog-title" className={cn("text-base font-semibold tracking-tight", className)} {...props} id={props.id ?? surface.titleId} />;
  }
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
  const surface = React.useContext(ConfirmationContext);
  if (surface?.anchored) {
    return <p data-slot="alert-dialog-description" className={cn("text-sm text-muted-foreground", className)} {...props} id={props.id ?? surface.descriptionId} />;
  }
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
  const surface = React.useContext(ConfirmationContext);
  const Action = surface?.anchored ? PopoverClose : AlertDialogPrimitive.Action;
  return (
    <Action
      className={cn(
        buttonVariants(),
        "border-transparent bg-foreground text-background hover:bg-foreground/90",
        reduceButtonMotion,
        className,
        surface?.anchored && "h-8 px-3",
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
  const Cancel = surface?.anchored ? PopoverClose : AlertDialogPrimitive.Cancel;
  return (
    <Cancel
      ref={surface?.cancelRef}
      className={cn(buttonVariants({ variant: "outline" }), reduceButtonMotion, className, surface?.anchored && "h-8 px-3")}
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
