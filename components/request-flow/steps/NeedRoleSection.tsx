import { useState } from 'react';
import { AlertCircle } from 'lucide-react';
import type { DesignationSummary, JobProfileSummary, PresetField, RequestJobFamilyItem, RequestJobProfileItem } from '@/lib/request-flow/types';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { ProfilePreset } from '../ProfilePreset';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AccordionStepNumber } from './AccordionStepNumber';
import { JobLevelSearch, useJobLevelSearch } from './JobLevelSearch';
import { JobProfileSearch } from './JobProfileSearch';

interface NeedRoleSectionProps {
  designation: DesignationSummary | null;
  profile?: JobProfileSummary | null;
  resetting?: boolean;
  jobFamilyId: string | null;
  functionalAreaSource: 'AUTO' | 'MANUAL' | null;
  jobFamilies?: RequestJobFamilyItem[];
  jobFamiliesLoading?: boolean;
  familyWeightNotice?: string | null;
  jobFamiliesNoneText?: string | null;
  jobProfiles?: RequestJobProfileItem[];
  jobProfilesLoading?: boolean;
  jobProfilesNoneText?: string | null;
  salaryGradeId?: string | null;
  jobProfileSource?: 'AUTO' | 'MANUAL' | null;
  oldDraftProfilePrompt?: string | null;
  step1Error?: string | null;
  onPickDesignation: (designation: DesignationSummary) => void;
  onPickJobProfile?: (profile: RequestJobProfileItem, trigger: HTMLButtonElement) => void;
  onJobFamilyChange: (jobFamilyId: string) => void;
  onReset?: (field: PresetField) => void;
}

export function NeedRoleSection({
  designation,
  profile,
  resetting,
  jobFamilyId,
  functionalAreaSource,
  jobFamilies = [],
  jobFamiliesLoading = false,
  familyWeightNotice,
  jobFamiliesNoneText,
  jobProfiles = [],
  jobProfilesLoading = false,
  jobProfilesNoneText,
  salaryGradeId,
  jobProfileSource,
  oldDraftProfilePrompt,
  step1Error,
  onPickDesignation,
  onPickJobProfile,
  onJobFamilyChange,
  onReset,
}: NeedRoleSectionProps) {
  // Keep search state in the section because the accordion unmounts its content when closed.
  const [profileQuery, setProfileQuery] = useState('');
  const levelSearch = useJobLevelSearch(onPickDesignation);
  const isRoleSectionComplete = Boolean(jobFamilyId && salaryGradeId);

  return (
    <Accordion
      type="single"
      defaultValue="request-details"
      collapsible className="w-full">
      <AccordionItem value="request-details" className="w-full">

        <AccordionTrigger framed className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
          <div className="flex w-full min-w-0 flex-row items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <AccordionStepNumber step={1} completed={isRoleSectionComplete} />
              <h2 className="truncate font-medium text-sm">
                Role & Job Profile
              </h2>
            </div>
          </div>
        </AccordionTrigger>

        <AccordionContent framed className='w-full flex flex-col gap-4'>
          <div className="flex flex-col gap-4">
            {step1Error && (
              <p role="alert" data-testid="step1-validation-error" className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{step1Error}</span>
              </p>
            )}

            <div className="space-y-1" data-testid="job-family-section">
              <Label
                htmlFor="job-family-select"
                className="text-sm font-semibold text-foreground flex items-center gap-1"
              >
                <span className='text-xs font-medium'>Job family</span>
                <span className="text-destructive">*</span>
              </Label>
              {jobFamiliesLoading ? (
                <p className="text-xs text-muted-foreground" role="status">Loading job families…</p>
              ) : jobFamilies.length === 0 && jobFamiliesNoneText ? (
                <p
                  role="status"
                  data-testid="job-family-none"
                  className="rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                >
                  {jobFamiliesNoneText}
                </p>
              ) : (
                <>
                  <Select value={jobFamilyId ?? ''} onValueChange={onJobFamilyChange}>
                    <SelectTrigger
                      id="job-family-select"
                      data-testid="job-family-select"
                      className="min-h-11 md:h-10 md:min-h-10 text-sm w-full min-w-0 bg-card [&_[data-slot=select-value]]:truncate"
                    >
                      <SelectValue placeholder="Choose the job family for this role." />
                    </SelectTrigger>
                    <SelectContent className="max-w-[calc(100vw-2rem)]">
                      {jobFamilies.map((fam) => (
                        <SelectItem key={fam.jobFamilyId} value={fam.jobFamilyId} className="min-h-11 md:min-h-10">
                          <span>{fam.familyName}</span>
                          {fam.ownerUnitName ? (
                            <span className="ml-2 text-xs text-muted-foreground">· {fam.ownerUnitName}</span>
                          ) : null}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground" data-testid="job-family-hint">
                    {functionalAreaSource === 'AUTO'
                      ? 'Filled in from your section. You can change it.'
                      : !jobFamilyId
                        ? 'Choose the job family for this role.'
                        : 'Selected for this request.'}
                  </p>
                </>

              )}
              {familyWeightNotice && <p role="status" className="text-[13px] text-foreground">{familyWeightNotice}</p>}
            </div>
          </div>

          {jobFamilyId && (
            <JobProfileSearch
              jobProfiles={jobProfiles}
              jobProfilesLoading={jobProfilesLoading}
              jobProfilesNoneText={jobProfilesNoneText}
              salaryGradeId={salaryGradeId}
              jobProfileSource={jobProfileSource}
              oldDraftProfilePrompt={oldDraftProfilePrompt}
              query={profileQuery}
              onQueryChange={setProfileQuery}
              onPickJobProfile={onPickJobProfile}
            />
          )}
          {salaryGradeId && (
            <div className="space-y-2">
              <JobLevelSearch designation={designation} search={levelSearch} />
              <ProfilePreset
                profile={profile}
                onReset={onReset}
                resetting={resetting}
                field="JOB_LEVEL"
              />
            </div>
          )}
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
