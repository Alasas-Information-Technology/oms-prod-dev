import { Search } from 'lucide-react';
import { Icon } from '@iconify/react';
import type { RequestJobProfileItem } from '@/lib/request-flow/types';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

interface JobProfileSearchProps {
  jobProfiles: RequestJobProfileItem[];
  jobProfilesLoading: boolean;
  jobProfilesNoneText?: string | null;
  salaryGradeId?: string | null;
  jobProfileSource?: 'AUTO' | 'MANUAL' | null;
  oldDraftProfilePrompt?: string | null;
  query: string;
  onQueryChange: (query: string) => void;
  onPickJobProfile?: (profile: RequestJobProfileItem, trigger: HTMLButtonElement) => void;
}

export function JobProfileSearch({
  jobProfiles,
  jobProfilesLoading,
  jobProfilesNoneText,
  salaryGradeId,
  jobProfileSource,
  oldDraftProfilePrompt,
  query,
  onQueryChange,
  onPickJobProfile,
}: JobProfileSearchProps) {
  const searchTerm = query.trim().toLowerCase();

  return (
    <div className="space-y-3" data-testid="job-profile-section">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label className="text-sm font-semibold text-foreground flex items-center gap-1">
          <span className='text-xs font-medium'>Job profile</span>
          <span className="text-destructive">*</span>
        </Label>
      </div>
      {oldDraftProfilePrompt && !salaryGradeId && (
        <p role="status" data-testid="old-draft-profile-prompt" className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2 text-xs font-medium text-amber-900 dark:text-amber-200">
          {oldDraftProfilePrompt}
        </p>
      )}
      {jobProfilesLoading ? (
        <p className="text-xs text-muted-foreground" role="status">Loading job profiles…</p>
      ) : jobProfiles.length === 0 && jobProfilesNoneText ? (
        <p
          role="status"
          data-testid="job-profile-none"
          className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
        >
          {jobProfilesNoneText}
        </p>
      ) : (
        <>
          {jobProfiles.length > 8 && (
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" aria-hidden="true" />
              <Input
                type="text"
                value={query}
                onChange={(event) => onQueryChange(event.target.value)}
                placeholder="Search by profile name, code, job level or grade"
                data-testid="job-profile-search"
                className="min-h-[44px] pl-9 bg-card"
              />
            </div>
          )}
          <div
            role="radiogroup"
            aria-label="Job profile"
            data-testid="job-profile-list"
            className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3"
          >
            {jobProfiles
              .filter((p) => {
                if (!searchTerm) return true;
                return (
                  (p.profileName ?? '').toLowerCase().includes(searchTerm) ||
                  (p.profileCode ?? '').toLowerCase().includes(searchTerm) ||
                  p.jobLevel.name.toLowerCase().includes(searchTerm) ||
                  p.grade.gradeCode.toLowerCase().includes(searchTerm)
                );
              })
              .map((prof) => {
                const selected =
                  salaryGradeId?.toLowerCase() === prof.salaryGradeId.toLowerCase();
                return (
                  <button
                    key={prof.salaryGradeId}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`job-profile-card-${prof.profileCode || prof.salaryGradeId}`}
                    onClick={(event) => onPickJobProfile?.(prof, event.currentTarget)}
                    className={cn(
                      'text-left rounded-xl border p-3.5 sm:p-4 transition-colors min-w-0 w-full min-h-[44px] cursor-pointer space-y-1.5',
                      selected
                        ? 'border-primary bg-primary/5 ring-.5 ring-primary'
                        : 'border-border bg-card hover:bg-muted/40',
                    )}
                  >
                    <div className="flex flex-col items-start justify-between gap-2 border-b border-border pb-3">
                      {(prof.profileCode || (salaryGradeId && jobProfileSource === 'AUTO' && selected)) && (
                        <div className="flex w-full flex-wrap items-center justify-between gap-1.5">
                          {prof.profileCode && (
                            <span className="shrink-0 rounded bg-muted px-2 py-0.5 text-xs font-mono text-muted-foreground">
                              {prof.profileCode}
                            </span>
                          )}
                          {salaryGradeId && jobProfileSource === 'AUTO' && selected && (
                            <Badge
                              variant="default"
                              data-testid="job-profile-auto-badge"
                              className='ml-auto text-[11px] bg-secondary'
                            >
                              <Icon icon="solar:magic-wand-3-bold" className="size-3.5" />
                              Auto Selected
                            </Badge>
                          )}
                        </div>
                      )}
                      <span className="font-semibold text-sm text-foreground break-words">
                        {prof.profileName || prof.jobLevel.name}
                      </span>
                    </div>

                    <p className="text-xs text-muted-foreground">
                      Job level: <span className="text-foreground font-medium">{prof.jobLevel.name}</span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Grade <span className="text-foreground font-medium">{prof.grade.gradeCode}</span> · {prof.salaryText}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {prof.category.code} · {prof.deployment.name}
                    </p>
                  </button>
                );
              })}
          </div>
        </>
      )}
    </div>
  );
}
