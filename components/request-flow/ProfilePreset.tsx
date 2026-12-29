import { Button } from "@/components/ui/button";
import type { JobProfileSummary, PresetField } from "@/lib/request-flow/types";
import { cn } from "../ui/utils";

const presetLabels: Record<PresetField, string> = {
  JOB_LEVEL: "Job level",
  LEVEL: "Level",
  LOCATION: "Location",
  GRADE: "Grade",
};

export interface ProfilePresetProps {
  profile?: JobProfileSummary | null;
  onReset?: (field: PresetField) => void;
  resetting?: boolean;
  className?: string;
}

export function ProfilePreset({ profile, field, onReset, resetting, className }: ProfilePresetProps & { field: PresetField }) {
  if (!profile) return null;
  const changed = profile.changed?.includes(field);

  return (
    <div className={cn("flex flex-wrap justify-between items-center gap-x-2 text-xs text-muted-foreground", className)}>
      <span>{changed ? "Changed from the job profile" : "From the job profile"}</span>
      {changed && onReset && (
        <Button type="button" variant="link" size="sm" className="min-h-8 px-2" aria-label={`Reset ${presetLabels[field]}`} disabled={resetting} onClick={() => onReset(field)}>Reset</Button>
      )}
    </div>
  );
}

export function ProfileChanges({ profile }: { profile?: JobProfileSummary | null }) {
  return profile?.changed?.length ? (
    <p className="text-xs text-muted-foreground">Changed from the job profile: {profile.changed.map((field) => presetLabels[field]).join(", ")}</p>
  ) : null;
}
