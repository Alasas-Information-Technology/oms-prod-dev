/**
 * Builds the brief text matching Spec 5.4 template:
 * {resources} × {role}. {Situation} situation, needed {speed}, for {duration}. {Hours}, {location}. {Level} level, {type}, {area}. Budget preference: {cost}. {need text}
 */

export interface BuildBriefInput {
  resources?: number;
  role?: string;
  situationLabel?: string;
  speedLabel?: string;
  durationLabel?: string;
  hoursLabel?: string;
  locationLabel?: string;
  levelLabel?: string;
  typeLabel?: string;
  areaLabel?: string;
  costLabel?: string;
  needText?: string;
}

export function buildBriefText(input: BuildBriefInput): string {
  const parts: string[] = [];

  const count = input.resources ?? 1;
  const role = (input.role || 'Role').trim();
  parts.push(`${count} × ${role}.`);

  const sit = input.situationLabel || 'Not specified';
  const speed = input.speedLabel ? input.speedLabel.toLowerCase() : 'as needed';
  const dur = input.durationLabel ? input.durationLabel.toLowerCase() : 'project duration';
  parts.push(`${sit} situation, needed ${speed}, for ${dur}.`);

  const hrs = input.hoursLabel || 'Standard hours';
  const loc = input.locationLabel || 'On site';
  parts.push(`${hrs}, ${loc}.`);

  const lvl = input.levelLabel || 'Professional';
  const typ = input.typeLabel ? input.typeLabel.toLowerCase() : 'specialized work';
  const area = input.areaLabel ? `, ${input.areaLabel.toLowerCase()}` : '';
  parts.push(`${lvl} level, ${typ}${area}.`);

  if (input.costLabel) {
    parts.push(`Budget preference: ${input.costLabel}.`);
  }

  if (input.needText && input.needText.trim()) {
    parts.push(input.needText.trim());
  }

  return parts.join(' ');
}

