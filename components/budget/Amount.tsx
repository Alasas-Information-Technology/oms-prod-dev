import * as React from "react";
import { DirhamPrice, DirhamSymbol } from "dirham/react";
import type { DirhamWeight } from "dirham";
import {
  formatAmount,
  formatAbbreviated,
  formatAmountParts,
  formatAbbreviatedParts,
  MinorUnitInput,
  toBigIntFils,
} from "@/lib/money";
import { cn } from "@/lib/utils";

export { DirhamPrice, DirhamSymbol };

export interface AmountProps extends React.HTMLAttributes<HTMLSpanElement> {
  /** Amount in minor units (fils) */
  value: MinorUnitInput;
  /** Visual presentation variant per T2 */
  variant?: "display" | "table" | "inline";
  /** Font size for display variant (default "xl" = 30px) */
  size?: "sm" | "md" | "lg" | "xl";
  /** Whether to abbreviate (e.g. "AED 24.80M") */
  abbreviate?: boolean;
  /** Currency code (default "AED") */
  currency?: string;
  /** Whether to show the currency prefix / symbol */
  showCurrency?: boolean;
  /** Whether to style negative values in red */
  colorizeNegative?: boolean;
  /** Use ISO code "AED" instead of the official UAE Dirham SVG symbol */
  useCode?: boolean;
  /** Weight of the Dirham symbol */
  weight?: DirhamWeight;
  /** Size of the Dirham symbol */
  symbolSize?: number | string;
  /** Number of decimal places (default 2, or undefined when abbreviated) */
  decimals?: number;
}

/**
 * Amount Component — Renders monetary values with tabular-nums and T2 numeral weight contrast.
 *
 * Rules:
 * - Always receives integer fils (1 AED = 100 fils).
 * - Tabular numbers with decimal alignment.
 * - Uses official UAE Dirham symbol via `DirhamPrice` / `DirhamSymbol` by default for AED.
 * - variant="display": muted currency symbol/code, bold integer, muted decimals with T2 weight contrast.
 */
export function Amount({
  value,
  variant = "inline",
  size = "xl",
  abbreviate = false,
  currency = "AED",
  showCurrency = true,
  colorizeNegative = true,
  useCode = false,
  weight,
  symbolSize,
  decimals,
  className,
  ...props
}: AmountProps) {
  const filsBigInt = toBigIntFils(value);
  const isNegative = filsBigInt < BigInt(0);
  const numAmount = Number(filsBigInt) / 100;

  const exactFormatted = formatAmount(filsBigInt);
  const exactWithCurrency = `${currency} ${exactFormatted}`;

  // T2: Display Variant with Numeral Weight Contrast
  if (variant === "display") {
    const parts = abbreviate
      ? formatAbbreviatedParts(filsBigInt, { currency, showCurrency })
      : formatAmountParts(filsBigInt, { currency, showCurrency });

    const sizeClasses = {
      sm: {
        currency: "text-[15px] font-normal text-muted-foreground mr-1",
        integer: "text-xs font-bold text-foreground",
        decimal: "text-[15px] font-normal text-muted-foreground",
      },
      md: {
        currency: "text-[15px] font-normal text-muted-foreground mr-1",
        integer: "text-sm font-bold text-foreground",
        decimal: "text-xs font-normal text-muted-foreground",
      },
      lg: {
        currency: "text-xs font-normal text-muted-foreground mr-1",
        integer: "text-lg font-bold text-foreground",
        decimal: "text-sm font-normal text-muted-foreground",
      },
      xl: {
        currency: "text-[15px] font-normal text-muted-foreground mr-1",
        integer: "text-[30px] font-semibold text-foreground tracking-tight",
        decimal: "text-[30px] font-normal text-muted-foreground",
      },
    }[size];

    return (
      <span
        data-slot="amount-display"
        title={exactWithCurrency}
        className={cn(
          "inline-flex items-baseline font-sans tabular-nums select-all leading-none",
          colorizeNegative && isNegative && "text-rose-600 dark:text-rose-400",
          className
        )}
        {...props}
      >
        {parts.currency && (
          <span className={sizeClasses.currency}>
            {currency === "AED" && !useCode ? (
              <DirhamSymbol
                size="0.9em"
                weight={weight || (size === "xl" || size === "lg" ? "medium" : "regular")}
                className="inline-block align-baseline"
              />
            ) : (
              parts.currency
            )}
          </span>
        )}
        <span className={sizeClasses.integer}>
          {parts.integer}
        </span>
        <span className={sizeClasses.decimal}>
          {parts.decimalOrSuffix}
        </span>
      </span>
    );
  }

  // DirhamPrice rendering for AED with currency shown
  if (currency === "AED" && showCurrency) {
    return (
      <DirhamPrice
        data-slot="amount"
        amount={numAmount}
        notation={abbreviate ? "compact" : "standard"}
        decimals={decimals ?? (abbreviate ? undefined : 2)}
        useCode={useCode}
        weight={weight}
        symbolSize={symbolSize}
        title={abbreviate ? exactWithCurrency : undefined}
        className={cn(
          "font-sans tabular-nums select-all inline-block",
          variant === "table" ? "text-sm text-right" : "",
          colorizeNegative && isNegative && "text-rose-600 dark:text-rose-400 font-medium",
          className
        )}
        {...props}
      />
    );
  }

  const displayString = abbreviate
    ? formatAbbreviated(filsBigInt, { currency, showCurrency })
    : showCurrency
      ? exactWithCurrency
      : exactFormatted;

  return (
    <span
      data-slot="amount"
      title={abbreviate ? exactWithCurrency : undefined}
      className={cn(
        "font-sans tabular-nums select-all inline-block",
        variant === "table" ? "text-sm text-right" : "",
        colorizeNegative && isNegative && "text-rose-600 dark:text-rose-400 font-medium",
        className
      )}
      {...props}
    >
      {displayString}
    </span>
  );
}
