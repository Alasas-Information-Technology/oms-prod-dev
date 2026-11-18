# WizardToolbar usage

The old requisition toolbar (draft code, save status, quick switch, discard, and step/status in one bottom bar) is now available as a standalone component for the new wizard flow:

- `components/request-flow/WizardToolbar.tsx`
- demo page: `components/request-flow/WizardToolbar.demo.tsx`

## Where to mount it

Mount under the wizard layout, above the content panel, as a sticky bottom bar.

Example for `components/request-flow/Wizard.tsx`:

```tsx
<WizardToolbar
  currentStep={step}
  totalSteps={WIZARD_STEPS.length}
  visitedSteps={visitedSteps}
  code={requisitionNo || undefined}
  lastSaved={savedAt || undefined}
  saveStatus={saveState}
  onStepChange={goToStep}
  onBack={handleBack}
  onContinue={handleContinue}
  onGetAdvice={handleGetAdvice}
  onDiscard={handleDiscard}
  onOpenDraftManagement={() => setDiscardOpen(true)}
/>
```

Behavior mirrors the old toolbar but keeps only what applies to the new wizard:

- Draft code chip with copy
- Save status pill (saving / saved / failed)
- Quick switch popover listing other local drafts with “open draft manager”
- Discard draft with inline confirmation
- Step progress summary on the left-center rail
- Continue / Submit / Back / Get advice actions on the right

If mounted in the wizard, remove the duplicated `footer` from `Wizard.tsx` so the toolbar is the single place for save status and actions.
