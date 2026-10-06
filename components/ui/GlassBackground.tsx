"use client";

import { cn } from "@/lib/utils";

interface GlassBackgroundProps {
  className?: string;
}

/**
 * GlassBackground — Page-level background layer for glass-card screens.
 *
 * Renders 2–3 large, softly blurred color fields using the brand palette
 * (bedrock indigo, root bronze, teal) at 15–25% opacity with an 80px blur.
 * Without this layer, glass cards just look like flat grey boxes.
 *
 * Usage: Place as the first child of a page layout that uses `surface="glass"` cards.
 * Only for dashboard/overview surfaces — never on tables, forms, or approval queues.
 */
export function GlassBackground({ className }: GlassBackgroundProps) {
  // Plain colors only — glassmorphism and gradient background fields removed per spec
  return null;
}
