/**
 * Organization-wide date/time and duration utilities.
 * Time zone: Asia/Dubai (UTC+4) per enterprise requirements.
 */

export const ORG_TIME_ZONE = 'Asia/Dubai';

/** Formats a date or ISO string to '4 Aug 2026, 09:18' in Asia/Dubai */
export function formatDateTime(value: string | number | Date | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ORG_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(date);
}

/** Formats a date to '3 Aug 2025' in Asia/Dubai */
export function formatDate(value: string | number | Date | null | undefined): string {
  if (!value) return '';
  const date = new Date(value);
  if (isNaN(date.getTime())) return '';

  return new Intl.DateTimeFormat('en-GB', {
    timeZone: ORG_TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(date);
}

/** Calculates tenure duration string like '1 yr 2 mo', '6 mo', '< 1 mo' from join date to reference date */
export function formatTenure(
  joinDateValue: string | number | Date | null | undefined,
  referenceDate: Date = new Date(),
): string {
  if (!joinDateValue) return '';
  const join = new Date(joinDateValue);
  if (isNaN(join.getTime())) return '';

  let years = referenceDate.getFullYear() - join.getFullYear();
  let months = referenceDate.getMonth() - join.getMonth();
  if (referenceDate.getDate() < join.getDate()) {
    months--;
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  if (years < 0) {
    return 'Just joined';
  }

  if (years === 0 && months === 0) {
    return '< 1 mo';
  }
  if (years === 0) {
    return `${months} mo`;
  }
  if (months === 0) {
    return `${years} yr`;
  }
  return `${years} yr ${months} mo`;
}

/** Calculates difference in full days between target date and today in Dubai timezone */
export function daysFromToday(targetDateValue: string | number | Date | null | undefined): number | null {
  if (!targetDateValue) return null;
  const target = new Date(targetDateValue);
  if (isNaN(target.getTime())) return null;

  const now = new Date();
  // Strip hours for pure day comparison
  const utcTarget = Date.UTC(target.getFullYear(), target.getMonth(), target.getDate());
  const utcNow = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());

  return Math.round((utcTarget - utcNow) / (1000 * 60 * 60 * 24));
}

export interface ContractChipInfo {
  label: string;
  isAmber: boolean;
  isEnded: boolean;
}

/** Contract end rule: amber text at 60 days or fewer, 'Contract ended' after the date */
export function getContractChipInfo(contractEndDate: string | null | undefined): ContractChipInfo | null {
  const days = daysFromToday(contractEndDate);
  if (days === null) return null;

  if (days <= 0) {
    return {
      label: 'Contract ended',
      isAmber: true,
      isEnded: true,
    };
  }

  return {
    label: `Contract ends in ${days} day${days === 1 ? '' : 's'}`,
    isAmber: days <= 60,
    isEnded: false,
  };
}

/** Probation chip rule: 'Probation ends in N days' when in future */
export function getProbationChipInfo(probationEndDate: string | null | undefined): string | null {
  const days = daysFromToday(probationEndDate);
  if (days === null || days <= 0) return null;
  return `Probation ends in ${days} day${days === 1 ? '' : 's'}`;
}

/** Extract up to 2 uppercase initials from Latin or Arabic names */
export function getInitials(name?: string | null): string {
  if (!name) return '';
  const clean = name.trim();
  if (!clean) return '';

  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    // Array.from preserves unicode code points like Arabic or multi-byte glyphs
    const chars = Array.from(parts[0]);
    return (chars[0] || '').toUpperCase();
  }

  const firstChar = Array.from(parts[0])[0] || '';
  const lastChar = Array.from(parts[parts.length - 1])[0] || '';
  return `${firstChar}${lastChar}`.toUpperCase();
}

