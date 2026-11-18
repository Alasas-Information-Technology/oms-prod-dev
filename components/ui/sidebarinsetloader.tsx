import React from 'react';
import DefLoader from "@/components/ui/3d-box-loader-animation"

export type LoaderVariant = 'ring' | 'grid' | 'progress' | 'default';
export type LoaderBackdrop = 'glass' | 'solid' | 'transparent';
export type LoaderPlacement = 'inset-overlay' | 'below-header' | 'flex-fill';

export interface SidebarInsetLoaderProps {
  /** Primary loading message */
  label?: string;
  /** Optional secondary description or current step */
  sublabel?: string;
  /** Visual indicator style */
  variant?: LoaderVariant;
  /** Backdrop surface treatment inside the SidebarInset */
  backdrop?: LoaderBackdrop;
  /**
   * Positioning strategy inside <SidebarInset>:
   * - 'inset-overlay': `absolute inset-0 z-40` (covers entire SidebarInset; parent needs `relative`)
   * - 'below-header': `absolute inset-x-0 bottom-0 top-14 z-40` (leaves a 56px / h-14 top header interactive)
   * - 'flex-fill': `flex-1 w-full min-h-[calc(100svh-3.5rem)]` (flow layout for Next.js `loading.tsx`)
   */
  placement?: LoaderPlacement;
  /** Optional determinate progress percentage (0 - 100) when using `variant="progress"` */
  progress?: number;
  /** Optional custom className override */
  className?: string;
}

/**
 * Fullscreen loader scoped strictly to a `<SidebarInset>` container.
 *
 * @example
 * // 1. Inside a page with a sticky header (parent <SidebarInset className="relative">):
 * {isLoading && <SidebarInsetLoader label="Loading roster..." placement="below-header" />}
 *
 * @example
 * // 2. Inside app/(dashboard)/loading.tsx:
 * export default function Loading() {
 *   return <SidebarInsetLoader placement="flex-fill" />;
 * }
 */
export function SidebarInsetLoader({
  label = 'Loading workspace...',
  sublabel = 'Please wait while we synchronize your data.',
  variant = 'ring',
  backdrop = 'glass',
  placement = 'inset-overlay',
  progress,
  className = '',
}: SidebarInsetLoaderProps) {
  const placementClasses: Record<LoaderPlacement, string> = {
    'inset-overlay': 'absolute inset-0 z-40',
    'below-header': 'absolute inset-x-0 bottom-0 top-14 z-40',
    'flex-fill': 'relative flex-1 w-full min-h-[calc(100svh-3.5rem)] z-30',
  };

  const backdropClasses: Record<LoaderBackdrop, string> = {
    glass:
      'bg-white/75 dark:bg-zinc-950/75 bg-background/75 backdrop-blur-md',
    solid: 'bg-zinc-50 dark:bg-zinc-950 bg-background',
    transparent: 'bg-transparent',
  };

  const clampedProgress =
    typeof progress === 'number'
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : undefined;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-busy="true"
      className={`flex flex-col items-center justify-center select-none transition-opacity duration-200 ${placementClasses[placement]} ${backdropClasses[backdrop]} ${className}`}
    >
      <div
        className={`flex flex-col items-center max-w-xs w-full px-6 py-7 rounded-2xl ${backdrop === 'transparent'
          ? 'bg-white/95 dark:bg-zinc-900/90 border border-zinc-200/80 dark:border-zinc-800/80 shadow-xl backdrop-blur-md'
          : ''
          }`}
      >
        {/* Variant 1: Dual Concentric Ring */}
        {variant === 'ring' && (
          <div className="relative flex items-center justify-center w-12 h-12 mb-4">
            <div className="absolute inset-0 rounded-full border-2 border-zinc-200 dark:border-zinc-800" />
            <div
              className="absolute inset-0 rounded-full border-2 border-transparent border-t-zinc-900 border-r-zinc-900/40 dark:border-t-emerald-400 dark:border-r-emerald-400/40 animate-spin"
              style={{ animationDuration: '850ms' }}
            />
            <div className="w-2 h-2 rounded-full bg-zinc-900 dark:bg-emerald-400 animate-pulse" />
          </div>
        )}

        {
          variant === 'default' && (
            <DefLoader />
          )
        }

        {/* Variant 2: Minimal 3x3 Pulse Grid */}
        {variant === 'grid' && (
          <div className="grid grid-cols-3 gap-1.5 p-2.5 mb-4 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/60">
            {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((idx) => (
              <span
                key={idx}
                className={`w-2 h-2 rounded-[2px] animate-pulse ${idx % 2 === 0
                  ? 'bg-secondary dark:bg-emerald-400'
                  : 'bg-primary dark:bg-zinc-700'
                  }`}
                style={{
                  animationDelay: `${idx * 110}ms`,
                  animationDuration: '1.1s',
                }}
              />
            ))}
          </div>
        )}

        {/* Variant 3: Linear Progress Bar */}
        {variant === 'progress' && (
          <div className="w-full mb-4">
            <div className="flex items-center justify-between text-[11px] font-mono uppercase tracking-wider mb-1.5">
              <span className="text-zinc-900 dark:text-emerald-400">
                LOADING
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {typeof clampedProgress === 'number'
                  ? `${clampedProgress}%`
                  : 'SYNCING'}
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
              <div
                className="h-full rounded-full bg-zinc-900 dark:bg-emerald-400 transition-all duration-300 animate-pulse"
                style={{
                  width:
                    typeof clampedProgress === 'number'
                      ? `${clampedProgress}%`
                      : '65%',
                }}
              />
            </div>
          </div>
        )}

        {/* Primary Label */}
        {label && (
          <p className="text-sm font-medium tracking-tight text-zinc-900 dark:text-zinc-100 text-center">
            {label}
          </p>
        )}

        {/* Secondary Sublabel */}
        {sublabel && (
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">
            {sublabel}
          </p>
        )}

        <span className="sr-only">{label}</span>
      </div>
    </div>
  );
}

export default SidebarInsetLoader;