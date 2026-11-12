"use client";

import React from 'react';
import { RequestQuestion, ContractRoute } from '@/lib/request-flow/types';
import { Edit2, AlertCircle, ArrowRight, Sparkles, CheckCircle2 } from 'lucide-react';

interface SelectedAnswer {
  optionCode: string;
  source: 'USER' | 'EXTRACTED';
}

interface StepReviewProps {
  roleName: string;
  needText: string;
  resources: number;
  preferredRouteCode: string | null;
  routes: ContractRoute[];
  questions: RequestQuestion[];
  answers: Record<string, SelectedAnswer | undefined>;
  briefText: string;
  advisorName: string;
  validationErrors: Array<{ step: number; field: string; message: string }>;
  onEditStep: (stepNumber: number) => void;
  advicePendingSave: boolean;
  onGetAdvice: () => void;
}

export function StepReview({
  roleName,
  needText,
  resources,
  preferredRouteCode,
  routes,
  questions,
  answers,
  briefText,
  advisorName,
  validationErrors,
  onEditStep,
  advicePendingSave,
  onGetAdvice,
}: StepReviewProps) {
  // Helper to get option label
  const getLabel = (factorCode: string) => {
    const ans = answers[factorCode];
    if (!ans) return null;
    const q = questions.find((item) => item.factorCode === factorCode);
    const opt = q?.options.find((o) => o.optionCode === ans.optionCode);
    return opt?.optionLabel || ans.optionCode;
  };

  const preferredRoute = routes.find((r) => r.routeCode === preferredRouteCode);

  const isValid = validationErrors.length === 0 && roleName.trim().length >= 3;

  return (
    <div className="space-y-8" data-testid="step-review-container">
      {/* Brief Text Preview Card */}
      <div className="p-6 rounded-xl border border-border bg-card shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold text-primary uppercase tracking-wider">
            <Sparkles className="w-4 h-4" />
            <span>Your request brief</span>
          </div>
          <button
            type="button"
            data-testid="edit-brief-link"
            onClick={() => onEditStep(1)}
            className="text-xs font-medium text-primary hover:underline flex items-center gap-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded"
          >
            <Edit2 className="w-3 h-3" />
            <span>Edit need</span>
          </button>
        </div>
        <p
          data-testid="brief-text-display"
          className="text-sm sm:text-base text-foreground font-serif leading-relaxed italic"
        >
          &ldquo;{briefText}&rdquo;
        </p>
      </div>

      {/* Validation Warning / Missing Items */}
      {!isValid && (
        <div
          data-testid="missing-items-box"
          className="p-4 rounded-xl border border-danger/30 bg-danger/5 space-y-2"
        >
          <div className="flex items-center gap-2 text-xs font-semibold text-danger uppercase tracking-wide">
            <AlertCircle className="w-4 h-4" />
            <span>Please complete all required items before requesting advice</span>
          </div>
          <ul className="space-y-1.5 text-xs text-danger">
            {validationErrors.map((err, i) => (
              <li key={i} className="flex items-center justify-between">
                <span>&bull; {err.message}</span>
                <button
                  type="button"
                  data-testid={`jump-to-step-${err.step}`}
                  onClick={() => onEditStep(err.step)}
                  className="font-semibold underline hover:opacity-80 ml-2"
                >
                  Go to Step {err.step}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Six Summary Cards (Spec 4 S3 Step 8) */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-foreground">Summary details</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. The Need */}
          <div
            data-testid="summary-card-need"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  The need
                </span>
                <button
                  type="button"
                  data-testid="edit-step-1"
                  onClick={() => onEditStep(1)}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="font-semibold text-sm text-foreground">{roleName || 'Not specified'}</div>
              <div className="text-xs text-muted-foreground line-clamp-2">
                {needText || 'No description provided.'}
              </div>
              <div className="text-xs text-muted-foreground pt-1">
                <span className="font-medium text-foreground">{resources}</span> {resources === 1 ? 'person' : 'people'} &bull; In mind: {preferredRoute ? preferredRoute.routeName : 'Not sure'}
              </div>
            </div>
          </div>

          {/* 2. Scope (Brain) */}
          <div
            data-testid="summary-card-scope"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Scope
                </span>
                <button
                  type="button"
                  data-testid="edit-step-2"
                  onClick={() => onEditStep(2)}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="text-xs space-y-1">
                <div>Type: <span className="font-medium text-foreground">{getLabel('BRAIN_TYPE') || 'None'}</span></div>
                <div>Level: <span className="font-medium text-foreground">{getLabel('BRAIN_LEVEL') || 'None'}</span></div>
                <div>Area: <span className="font-medium text-foreground">{getLabel('BRAIN_AREA') || 'Not specified (Optional)'}</span></div>
              </div>
            </div>
          </div>

          {/* 3. Location */}
          <div
            data-testid="summary-card-location"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Location
                </span>
                <button
                  type="button"
                  data-testid="edit-step-3"
                  onClick={() => onEditStep(3)}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="font-semibold text-sm text-foreground">
                {getLabel('LOCATION') || 'None'}
              </div>
            </div>
          </div>

          {/* 4. Speed & Hours */}
          <div
            data-testid="summary-card-speed-hours"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Speed & Hours
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-testid="edit-step-4"
                    onClick={() => onEditStep(4)}
                    className="text-xs text-primary hover:underline"
                  >
                    Speed
                  </button>
                  <span>&bull;</span>
                  <button
                    type="button"
                    data-testid="edit-step-5"
                    onClick={() => onEditStep(5)}
                    className="text-xs text-primary hover:underline"
                  >
                    Hours
                  </button>
                </div>
              </div>
              <div className="text-xs space-y-1">
                <div>Speed: <span className="font-medium text-foreground">{getLabel('SPEED') || 'None'}</span></div>
                <div>Hours: <span className="font-medium text-foreground">{getLabel('HOURS') || 'None'}</span></div>
              </div>
            </div>
          </div>

          {/* 5. Situation & Duration */}
          <div
            data-testid="summary-card-situation"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Situation & Duration
                </span>
                <button
                  type="button"
                  data-testid="edit-step-6"
                  onClick={() => onEditStep(6)}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="text-xs space-y-1">
                <div>Situation: <span className="font-medium text-foreground">{getLabel('SITUATION') || 'None'}</span></div>
                <div>Duration: <span className="font-medium text-foreground">{getLabel('DURATION') || 'None'}</span></div>
              </div>
            </div>
          </div>

          {/* 6. Cost */}
          <div
            data-testid="summary-card-cost"
            className="p-4 rounded-xl border border-border bg-card space-y-3 flex flex-col justify-between"
          >
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Cost preference
                </span>
                <button
                  type="button"
                  data-testid="edit-step-7"
                  onClick={() => onEditStep(7)}
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  <Edit2 className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <div className="font-semibold text-sm text-foreground">
                {getLabel('COST') || 'None'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Action Button */}
      <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-border">
        <p className="text-xs text-muted-foreground max-w-md">
          {isValid
            ? `${advisorName} will evaluate these details against the seven contract routes and compute fit rankings.`
            : 'All required questions must be answered to request contract route advice.'}
        </p>

        <button
          type="button"
          disabled={!isValid || advicePendingSave}
          onClick={onGetAdvice}
          data-testid="get-advice-button"
          className="inline-flex items-center justify-center gap-2 px-8 h-[44px] rounded-lg bg-primary text-primary-foreground font-semibold text-sm hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <Sparkles className="w-4 h-4" />
          <span>Get {advisorName} advice</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

