import { useState } from 'react';
import { Icon } from '@iconify/react';
import type { ContractRoute, RequestLimits } from '@/lib/request-flow/types';
import { SuggestionChips } from '@/components/oms/requests/ui/SuggestionChips';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';
import { CardRadioGroup } from '../CardRadioGroup';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { AccordionStepNumber } from './AccordionStepNumber';

function routeOptions(routes: ContractRoute[], disabledRoutes: string[] = []) {
  const disabledSet = new Set(disabledRoutes.map((r) => r.toUpperCase()));
  const options = routes.map((route) => {
    const isDisabled = disabledSet.has(route.routeCode.toUpperCase());
    return {
      value: route.routeCode,
      label: route.routeName,
      startText: route.startText ?? undefined,
      hint: route.tagline,
      testId: `preferred-route-${route.routeCode}`,
      disabled: isDisabled,
      disabledReason: isDisabled ? 'Not available here' : null,
    };
  });
  options.push({
    value: 'NOT_SURE',
    startText: undefined,
    label: 'Not sure',
    hint: null,
    meta: null,
    testId: 'preferred-route-not-sure',
    disabled: false,
    disabledReason: null,
  });
  return options;
}

interface NeedHeadcountRouteSectionProps {
  limits: RequestLimits;
  routes: ContractRoute[];
  disabledRoutes?: string[];
  resources: number;
  suggestedCount?: number | null;
  preferredRouteCode: string | null;
  onResourcesChange: (value: number) => void;
  onPreferredRouteChange: (value: string | null) => void;
}

export function NeedHeadcountRouteSection({
  limits,
  routes,
  disabledRoutes,
  resources,
  suggestedCount,
  preferredRouteCode,
  onResourcesChange,
  onPreferredRouteChange,
}: NeedHeadcountRouteSectionProps) {
  const [inputResources, setInputResources] = useState<string | null>(null);
  const displayedResources = inputResources ?? String(resources);
  const parsedInputResources =
    inputResources !== null
      ? inputResources.trim() === ''
        ? NaN
        : Number(inputResources)
      : resources;
  const isInputOutOfLimits =
    !Number.isInteger(parsedInputResources) ||
    parsedInputResources < 1 ||
    parsedInputResources > limits.maxResources;
  const isOutOfLimits = resources < 1 || resources > limits.maxResources;
  const presetChips = [1, 2, 3, 5, 10].filter((count) => count <= limits.maxResources);
  const [showCustomInput, setShowCustomInput] = useState(
    () => presetChips.length === 0 || !presetChips.includes(resources),
  );
  const isRouteSectionComplete = Boolean(!isOutOfLimits && preferredRouteCode);
  const selectedRoute = preferredRouteCode ? routes.find((route) => route.routeCode === preferredRouteCode) : undefined;

  return (
    <Accordion
      type="single"
      defaultValue="request-details"
      collapsible className="w-full">
      <AccordionItem value="request-details" className="w-full flex flex-col">

        <AccordionTrigger framed className="hover:no-underline  p-3.5 sm:p-4 lg:p-5">
          <div className="w-full min-w-0 flex flex-row items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2.5">
              <AccordionStepNumber step={3} completed={isRouteSectionComplete} />
              <h2 className="truncate font-medium text-sm">
                Headcount & Engagement Route
              </h2>
            </div>
            <span className='shrink-0 text-xs text-muted-foreground'>
              Required
            </span>
          </div>
        </AccordionTrigger>

        <AccordionContent framed className='w-full flex flex-col gap-4'>
          <div className='w-full flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between'>
            <div className="space-y-1 min-w-0">
              <Label
                htmlFor="exact-resources-input"
                className="text-xs lg:text-[13px]  text-foreground flex items-center gap-1"
              >
                <span className='font-medium'>How many people?</span>
                <span className="text-destructive">*</span>
              </Label>
              <p className="text-xs text-muted-foreground">
                Specify the number of headcount positions needed for this requisition.
              </p>
            </div>
            <div className='inline-flex self-start sm:self-center shrink-0 whitespace-nowrap items-center gap-2 bg-primary/30 px-3.5 py-1.5 rounded-full text-xs font-medium'>
              <Icon icon="solar:tuning-2-line-duotone" className="size-3.5 shrink-0" />
              {resources} {resources === 1 ? "Person" : "People"}
            </div>
          </div>
          {/* Quick Headcount Preset Chips */}
          {presetChips.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              {presetChips.map((num) => {
                const isSelected = !showCustomInput && resources === num;
                return (
                  <SuggestionChips
                    key={num}
                    label={`${num} ${num === 1 ? "Person" : "People"}`}
                    selected={isSelected}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setShowCustomInput(false);
                      setInputResources(null);
                      onResourcesChange(num);
                    }}
                    className={cn(
                      "px-3.5 sm:px-5 py-1.5 min-h-11 sm:min-h-9! text-xs!",
                      isSelected
                        ? "bg-primary text-secondary border-primary"
                        : "text-muted-foreground bg-surface"
                    )}

                  />
                );
              })}
              <Button
                type="button"
                variant="outline"
                aria-expanded={showCustomInput}
                onClick={() => {
                  if (showCustomInput) setInputResources(null);
                  setShowCustomInput((prev) => !prev);
                }}
                className={cn(
                  'border-primary border-dashed rounded-full text-xs min-h-11 sm:min-h-9',
                  showCustomInput && 'bg-primary/15 border-solid text-foreground',
                )}
              >
                <Icon icon="solar:tuning-2-line-duotone" className="size-3.5" />
                Customize
              </Button>
            </div>
          )}

          {showCustomInput && (
            <div className='w-full flex flex-col gap-2 border-t border-border pt-4 pb-2 sm:py-5'>
              <span className='text-xs text-muted-foreground'>
                Required number
              </span>
              <div className='flex flex-wrap gap-2 items-center'>
                <input
                  id="exact-resources-input"
                  data-testid="exact-resources-input"
                  type="number"
                  value={displayedResources}
                  min={1}
                  max={limits.maxResources}
                  onChange={(e) => setInputResources(e.target.value)}
                  aria-label="resources"
                  aria-invalid={isInputOutOfLimits}
                  className={cn(
                    "flex-1 min-w-28 sm:flex-none sm:w-32 h-11 sm:h-10 rounded-sm px-2.5 border border-primary/75 text-base sm:text-sm text-foreground outline-0",
                    isInputOutOfLimits && "border-destructive focus-visible:ring-destructive"
                  )}
                />
                <Button
                  type="button"
                  className="bg-secondary min-h-11 sm:min-h-10 shrink-0"
                  disabled={isInputOutOfLimits}
                  onClick={() => {
                    if (!isInputOutOfLimits) {
                      onResourcesChange(parsedInputResources);
                      setInputResources(null);
                    }
                  }}
                >
                  Apply
                </Button>
                <span className='w-full sm:w-auto text-xs text-muted-foreground'>
                  Allowed range: 1 to {limits.maxResources} {limits.maxResources === 1 ? 'person' : 'people'}
                </span>
              </div>

            </div>
          )}
          {suggestedCount != null && suggestedCount !== resources && (
            <SuggestionChips
              isSuggested
              label={`Suggested from description: ${suggestedCount}`}
              onClick={() => onResourcesChange(suggestedCount)}
            />
          )}
          <div className='flex flex-col gap-4'>
            <div className='flex flex-col border-t border-border pt-4 gap-1'>
              <div className="flex">
                <span className='font-medium text-[13px]'>What did you have in mind?</span>
                <span className="text-destructive">*</span>
              </div>
              <span className='text-[13px] text-muted-foreground'>
                Click any tinted route card below to select your engagement model.
              </span>
            </div>
            <CardRadioGroup
              ariaLabel="What did you have in mind"
              options={routeOptions(routes, disabledRoutes)}
              appearance="requisition"
              selected={preferredRouteCode ?? ''}
              onSelect={(value) => onPreferredRouteChange(value || null)}
              idPrefix="preferred-route"
              testId="preferred-route-group"
              columns="four"
              treatment="tiles"
            />
            {selectedRoute && (
              <div
                className="rounded-lg border border-border/70 bg-muted/30 p-3 text-xs text-muted-foreground flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2"
                data-testid="preferred-route-start-time-info"
              >
                <div className='flex items-start sm:items-center gap-2 min-w-0'>
                  <Icon icon="solar:magic-wand-3-line-duotone" className='text-primary size-4 shrink-0 mt-0.5 sm:mt-0' />
                  <span className='text-foreground text-xs font-normal'>
                    Standard time to start for
                    <span className='font-normal pl-1'>
                      {selectedRoute.routeName}:
                    </span>
                    {' '}

                    {selectedRoute.startText ?? 'Varies'}
                    {' '}
                    (from contract route standard)
                  </span>
                </div>
                <span className='self-start sm:self-center shrink-0 whitespace-nowrap text-secondary bg-primary/30 rounded-full px-2.5 py-1 font-medium'>
                   {selectedRoute.startText ?? 'Varies'}
                </span>
              </div>
            )}
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}
