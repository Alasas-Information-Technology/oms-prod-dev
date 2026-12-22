import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { WizardJobDescription } from '@/lib/request-flow/types';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AccordionStepNumber } from './AccordionStepNumber';

/** Collapsible preview of the HR-maintained standard job description. */
function StandardJdCard({ standard }: { standard: NonNullable<WizardJobDescription['standard']> }) {
  const [expanded, setExpanded] = useState(false);
  const fullText =
    standard.text ??
    [standard.summary, standard.responsibilities, standard.requirements].filter(Boolean).join('\n\n');
  const isLong = fullText.length >= 180;
  const shownText = isLong && !expanded ? `${fullText.slice(0, 180)}…` : fullText;

  return (
    <div className="space-y-3 rounded-lg border border-border/70 bg-muted/20 p-3.5" data-testid="jd-standard-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-foreground">Standard job description</span>
        <span className="text-xs lg:text-[13px] text-muted-foreground">Standard · v{standard.versionNo}</span>
      </div>
      <p className="whitespace-pre-line text-xs leading-relaxed text-foreground [overflow-wrap:anywhere]">{shownText}</p>
      {isLong && (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="min-h-11 px-0 text-xs"
          data-testid="jd-show-toggle"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? (
            <>Show less <ChevronUp className="ml-1 size-3.5" aria-hidden="true" /></>
          ) : (
            <>Show more <ChevronDown className="ml-1 size-3.5" aria-hidden="true" /></>
          )}
        </Button>
      )}
    </div>
  );
}

interface NeedDescriptionSectionProps {
  completed: boolean;
  jd: WizardJobDescription | null;
  jdLoading?: boolean;
  jdError?: string | null;
  jdAdditionalText: string;
  jdNote?: string | null;
  onJdAdditionalChange: (value: string) => void;
  onRetryJd?: () => void;
}

export function NeedDescriptionSection({
  completed,
  jd,
  jdLoading,
  jdError,
  jdAdditionalText,
  jdNote,
  onJdAdditionalChange,
  onRetryJd,
}: NeedDescriptionSectionProps) {
  const isDescriptionRequired = Boolean(jd && !jd.standard && jd.additionalMinChars > 0);

  return (
    <Accordion
      type="single"
      defaultValue="request-details"
      collapsible className="w-full">
      <AccordionItem value="request-details" className="w-full">

        <AccordionTrigger framed className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
          <div className="w-full min-w-0 flex flex-row items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <AccordionStepNumber step={2} completed={completed} />
              <h2 className="truncate font-medium text-sm">
                Job Description & Need
              </h2>
            </div>
            <span className='shrink-0 text-xs text-muted-foreground'>
              {isDescriptionRequired ? 'Required' : 'Optional notes'}
            </span>
          </div>
        </AccordionTrigger>

        <AccordionContent framed className='w-full flex flex-col gap-4'>
          <div className="space-y-2">
            {jdLoading ? (
              <p className="text-xs text-muted-foreground" role="status">Loading standard job description…</p>
            ) : jdError ? (
              <div role="alert" data-testid="jd-block-error" className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-2.5 text-xs">
                <span className="text-destructive">{jdError}</span>
                {onRetryJd && (
                  <Button type="button" variant="outline" size="sm" className="min-h-11" onClick={onRetryJd}>
                    Try again
                  </Button>
                )}
              </div>
            ) : jd?.standard ? (
              <StandardJdCard standard={jd.standard} />
            ) : jd?.missingText ? (
              <p
                role="status"
                data-testid="jd-missing-notice"
                className="rounded-lg border border-border bg-muted/40 px-3.5 py-2.5 text-xs text-foreground"
              >
                {jd.missingText}
              </p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Pick a job family to view the standard job description.
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="jd-additional-input" className="text-sm font-semibold text-foreground flex flex-wrap items-center gap-1.5">
              <span className='text-xs font-medium'>Describe the need and anything to add to the job description</span>
              {jd && !jd.standard && jd.additionalMinChars > 0 ? (
                <span className="text-destructive">*</span>
              ) : (
                <span className="text-xs font-normal text-muted-foreground">(Optional)</span>
              )}
            </Label>
            {jdNote && (
              <p role="status" className="text-xs font-medium text-amber-700 dark:text-amber-300" data-testid="jd-role-changed-note">
                {jdNote}
              </p>
            )}
            <Textarea
              id="jd-additional-input"
              data-testid="jd-additional-input"
              placeholder='Add context on deliverables, tools, shift, or site...'
              value={jdAdditionalText}
              maxLength={4000}
              rows={4}
              required={Boolean(jd && !jd.standard && jd.additionalMinChars > 0)}
              minLength={jd && !jd.standard ? jd.additionalMinChars : undefined}
              aria-describedby="jd-additional-hint jd-additional-counter"
              onChange={(e) => onJdAdditionalChange(e.target.value)}
              className="resize-y bg-card text-[13px] placeholder:text-muted-foreground"
            />
            <div className="flex flex-col justify-between gap-1 text-xs text-muted-foreground sm:flex-row sm:items-center">
              <span id="jd-additional-hint">
                What is this role needed for, and what is specific to this request: project, tools, shift, site. Don&apos;t type personal data.
                {jd && !jd.standard && jd.additionalMinChars > 0
                  ? ` Minimum ${jd.additionalMinChars} characters required.`
                  : ''}
              </span>
              <span id="jd-additional-counter" className="shrink-0 tabular-nums" data-testid="jd-additional-counter">
                {jdAdditionalText.length} / 4000
              </span>
            </div>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
