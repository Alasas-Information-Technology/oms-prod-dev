"use client";

import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import type { ApprovalStep, Definition, RoutePill, Texts, Validation } from "@/lib/approval-config/types";
import { cn } from "@/lib/utils";

type Props = {
  definition: Definition;
  texts: Texts;
  selectedStep?: string;
  onSelectStep: (stepKey: string, trigger: HTMLButtonElement) => void;
  validation?: Validation;
  onAddStep?: (afterStage: number) => void;
  onAddBeside?: (stage: number) => void;
} | { compact: true; pills: RoutePill[] };

export function RouteRail(props: Props) {
  if ("compact" in props) {
    return (
      <ol aria-label="Route" className="flex flex-wrap items-center gap-2">
        {props.pills.map((pill, index) => (
          <li key={index}>
            <Badge variant="outline" className={cn("whitespace-normal text-left motion-reduce:transition-none", pill.conditional && "border-dashed border-muted-foreground")}>
              <span className="sr-only">Step {pill.stageNo}, </span>
              {pill.name}
              {pill.conditional && <span className="sr-only">, conditional</span>}
            </Badge>
          </li>
        ))}
      </ol>
    );
  }

  const { definition, texts, selectedStep, onSelectStep, onAddStep, onAddBeside, validation } = props;
  const stages = new Map<number, ApprovalStep[]>();
  for (const step of definition.steps) {
    const stage = stages.get(step.stageNo);
    if (stage) stage.push(step);
    else stages.set(step.stageNo, [step]);
  }
  const addStep = (stageNo: number) => onAddStep && (
    <Button type="button" variant="outline" className="mt-3 min-h-11 min-w-11 motion-reduce:transition-none" onClick={() => onAddStep(stageNo)}>
      + Add a step here
    </Button>
  );

  return (
    <ol aria-label="Route" className="relative grid gap-5 before:absolute before:inset-y-3 before:start-4 before:w-px before:bg-border">
      <li className="relative ps-11">
        <span aria-hidden="true" className="absolute start-2.5 top-1.5 size-3 rounded-full border border-muted-foreground bg-card" />
        <p className="font-semibold text-heading">Request submitted</p>
        <p className="text-sm text-muted-foreground">By the requester</p>
        {addStep(0)}
      </li>
      {[...stages].sort(([a], [b]) => a - b).map(([stageNo, steps]) => (
        <li key={stageNo} className="relative min-w-0 ps-11">
          <span aria-hidden="true" className="absolute start-0 top-0 grid size-8 place-items-center rounded-full border border-border bg-muted text-sm font-semibold tabular-nums">{stageNo}</span>
          <div className="mb-2 flex min-w-0 items-center justify-between gap-2">
            <p className="min-h-8 py-1 text-sm font-semibold text-heading">
              Step {stageNo}{steps.length > 1 && <span className="font-normal text-muted-foreground"> · these run at the same time</span>}
            </p>
            {onAddBeside && <DropdownMenu>
              <DropdownMenuTrigger asChild><Button variant="ghost" className="size-11 shrink-0 motion-reduce:transition-none"
                aria-label={`Step ${stageNo} options`}>…</Button></DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="motion-reduce:animate-none">
                <DropdownMenuItem className="min-h-11" onSelect={() => onAddBeside(stageNo)}>Add beside</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>}
          </div>
          <ol className={cn("grid gap-2", steps.length > 1 && "grid-cols-2")}>
            {steps.map((step) => {
              const copy = texts.steps[step.stepKey];
              const selected = step.stepKey === selectedStep;
              const issues = validation?.errors.filter((issue) => issue.stepKey === step.stepKey);
              return (
                <li key={step.stepKey} className="min-w-0">
                  <Button type="button" variant="outline" aria-pressed={selected}
                    onClick={(event) => onSelectStep(step.stepKey, event.currentTarget)}
                    className={cn(
                      "h-full min-h-11 w-full min-w-11 flex-col items-start justify-start gap-1 whitespace-normal p-3 text-left shadow-none motion-reduce:transition-none [overflow-wrap:anywhere]",
                      step.condition && "border-dashed border-muted-foreground",
                      selected && "border-2 border-primary bg-primary/10",
                    )}>
                    <span className="w-full font-semibold text-heading">{step.name}</span>
                    {copy?.who && <span className="w-full text-xs font-normal text-muted-foreground">{copy.who}</span>}
                    {copy?.mode && <span className="w-full text-xs font-normal text-muted-foreground">{copy.mode}</span>}
                    {step.condition && (copy?.conditionShort || copy?.condition) && (
                      <Badge className="max-w-full whitespace-normal text-left motion-reduce:transition-none [overflow-wrap:anywhere]">{copy.conditionShort || copy.condition}</Badge>
                    )}
                    {issues?.map((issue) => (
                      <Badge key={`${issue.code}-${issue.path}`} variant="outline" className="max-w-full whitespace-normal border-warning text-left motion-reduce:transition-none [overflow-wrap:anywhere]">{issue.message}</Badge>
                    ))}
                  </Button>
                </li>
              );
            })}
          </ol>
          {addStep(stageNo)}
        </li>
      ))}
      <li className="relative ps-11">
        <span aria-hidden="true" className="absolute start-2.5 top-1.5 size-3 rounded-full border border-muted-foreground bg-card" />
        <p className="font-semibold text-heading">Approved</p>
        <p className="text-sm text-muted-foreground">The request goes live</p>
      </li>
    </ol>
  );
}
