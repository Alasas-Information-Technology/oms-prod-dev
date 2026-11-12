import { Star } from "lucide-react";

const levels = [1, 2, 3, 4, 5];

export function SkillRating({
  value,
  name,
  id,
  onChange,
}: {
  value: unknown;
  name?: string;
  id?: string;
  onChange?: (value: string) => void;
}) {
  const number = Number(value);
  const score = levels.includes(number) ? number : 0;
  const stars = levels.map((level) => {
    const icon = (
      <Star
        aria-hidden="true"
        className={level <= score
          ? "size-4 fill-current text-amber-700 dark:text-amber-300"
          : "size-4 text-muted-foreground"}
      />
    );

    return onChange ? (
      <label key={level} className="grid size-10 cursor-pointer place-items-center rounded-md hover:bg-muted has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring">
        <input
          id={level === 1 ? id : undefined}
          type="radio"
          name={name}
          value={level}
          checked={score === level}
          onChange={() => onChange(String(level))}
          aria-label={level === 1 ? "1 star" : `${level} stars`}
          className="sr-only"
        />
        {icon}
      </label>
    ) : <span key={level}>{icon}</span>;
  });

  if (onChange) {
    return (
      <fieldset className="min-w-0">
        <legend className="sr-only">Skill rating</legend>
        <div className="flex flex-wrap">{stars}</div>
        <span className="text-xs text-muted-foreground">{score ? `${score} / 5` : "Not rated"}</span>
        {score > 0 && (
          <button type="button" onClick={() => onChange("")} className="ms-3 min-h-8 text-xs underline">
            Clear rating
          </button>
        )}
      </fieldset>
    );
  }

  return score ? (
    <span className="inline-flex items-center gap-2 whitespace-nowrap">
      <span aria-hidden="true" className="inline-flex gap-0.5">{stars}</span>
      <span className="text-xs text-muted-foreground">{score} / 5</span>
    </span>
  ) : <span className="text-muted-foreground">Not rated</span>;
}
