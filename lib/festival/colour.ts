const HEX_RE = /^#[0-9A-F]{6}$/;


export interface FestivalColourCheck {
  valid: boolean;
  isHexValid: boolean;
  primaryColor: string;
  onPrimary: string;
  primaryText: string;
  fillOnWhite: number;
  onPrimaryRatio: number;
  primaryTextOnWhite: number;
  fillPasses: boolean;
  onPrimaryPasses: boolean;
  primaryTextPasses: boolean;
  onPrimaryWarning: string | null;
}

function parseRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function srgbToLinear(channel: number): number {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const [r, g, b] = parseRgb(hex);
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

export function contrastRatio(hexA: string, hexB: string): number {
  const l1 = relativeLuminance(hexA);
  const l2 = relativeLuminance(hexB);
  return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
}

export function mixWithBlack(hex: string, keepRatio = 0.7): string {
  const [r, g, b] = parseRgb(hex);
  const toHex = (v: number) =>
    Math.max(0, Math.min(255, Math.round(v * keepRatio)))
      .toString(16)
      .toUpperCase()
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function resolveFestivalOnPrimary(
  primaryColor: string,
  white: string,
  overrideOnPrimary?: string | null,
): string {
  const cleanOverride = overrideOnPrimary?.trim().toUpperCase();
  if (cleanOverride && HEX_RE.test(cleanOverride)) return cleanOverride;
  if (contrastRatio(primaryColor, white) >= 4.5) return white;
  const deepMix = mixWithBlack(primaryColor, 0.25);
  if (contrastRatio(primaryColor, deepMix) >= 4.5) return deepMix;
  return "#1A1A1A";
}

export function checkFestivalColour(
  rawHex: string,
  _darkLabel: string,
  white: string,
  overrideOnPrimary?: string | null,
): FestivalColourCheck {
  const primaryColor = rawHex.trim().toUpperCase();
  if (!HEX_RE.test(primaryColor)) {
    return {
      valid: false,
      isHexValid: false,
      primaryColor,
      onPrimary: white,
      primaryText: primaryColor,
      fillOnWhite: 0,
      onPrimaryRatio: 0,
      primaryTextOnWhite: 0,
      fillPasses: false,
      onPrimaryPasses: false,
      primaryTextPasses: false,
      onPrimaryWarning: null,
    };
  }

  const fillOnWhite = contrastRatio(primaryColor, white);
  const onPrimary = resolveFestivalOnPrimary(primaryColor, white, overrideOnPrimary);
  const onPrimaryRatio = contrastRatio(primaryColor, onPrimary);
  const primaryText = mixWithBlack(primaryColor, 0.7);
  const primaryTextOnWhite = contrastRatio(primaryText, white);

  const fillPasses = fillOnWhite >= 3.0;
  const onPrimaryPasses = onPrimaryRatio >= 4.5;
  const primaryTextPasses = primaryTextOnWhite >= 4.5;
  const hasValidOverride =
    Boolean(overrideOnPrimary?.trim()) && HEX_RE.test(overrideOnPrimary!.trim().toUpperCase());

  return {
    valid: fillPasses && primaryTextPasses && (hasValidOverride || onPrimaryPasses),
    isHexValid: true,
    primaryColor,
    onPrimary,
    primaryText,
    fillOnWhite: round2(fillOnWhite),
    onPrimaryRatio: round2(onPrimaryRatio),
    primaryTextOnWhite: round2(primaryTextOnWhite),
    fillPasses,
    onPrimaryPasses,
    primaryTextPasses,
    onPrimaryWarning: onPrimaryPasses ? null : "Harder to read: below 4.5:1",
  };
}
