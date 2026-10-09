"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Building2,
  Home,
  Globe,
  Briefcase,
  Layers,
  Sparkles,
  Sun,
  Moon,
  AlertTriangle,
  User,
  Users,
  Shield,
  Laptop,
} from "lucide-react";
import {
  ChoiceCard,
  ChoiceCardGroup,
  SuggestionChips,
  GradeLadder,
  PersonStepper,
  PeriodTimeline,
  BudgetMeter,
  EssentialsStrip,
  LineCard,
  AddLineCard,
  FlagBadge,
} from "@/components/oms/requests/ui";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import { Amount } from "@/components/budget/Amount";
import { AttachmentList } from "@/components/oms/clarification/AttachmentList";
import { InterviewProgressRail } from "@/components/oms/interviews/rail/InterviewProgressRail";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { buildRoute } from "@/lib/requisition/mock-service";

export default function RequisitionKitPage() {
  // Theme Toggle for Light / Dark inspection
  const [isDark, setIsDark] = React.useState(false);

  // Interactive states for kit testing
  const [selectedLocation, setSelectedLocation] = React.useState("diez-hq");
  const [selectedGrade, setSelectedGrade] = React.useState("grd-g6");
  const [positions, setPositions] = React.useState(2);
  const [justification, setJustification] = React.useState("");
  const [startDate, setStartDate] = React.useState("2026-09-01");
  const [endDate, setEndDate] = React.useState("2027-09-01");
  const [meterAmount, setMeterAmount] = React.useState(31000000);

  // Toggle dark class on root container
  const toggleTheme = () => {
    setIsDark(!isDark);
  };

  const sampleRoute = React.useMemo(() => {
    return buildRoute({
      fundingRoute: "BUDGETED",
      hasSectionHead: true,
      currentGate: "HOD",
    });
  }, []);

  const unbudgetedRoute = React.useMemo(() => {
    return buildRoute({
      fundingRoute: "UNBUDGETED",
      hasSectionHead: false,
      currentGate: "HR",
    });
  }, []);

  const sampleRungs = [
    {
      id: "grd-g4",
      code: "G4",
      title: "Associate",
      minSalary: 1400000, // AED 14,000.00
      maxSalary: 1800000, // AED 18,000.00
      disabled: true,
      disabledReason: "Below minimum required seniority for Cybersecurity Analyst role.",
    },
    {
      id: "grd-g5",
      code: "G5",
      title: "Mid-Level",
      minSalary: 1800000, // AED 18,000.00
      maxSalary: 2400000, // AED 24,000.00
    },
    {
      id: "grd-g6",
      code: "G6",
      title: "Senior",
      minSalary: 2500000, // AED 25,000.00
      maxSalary: 3200000, // AED 32,000.00
      isSuggested: true,
    },
    {
      id: "grd-g7",
      code: "G7",
      title: "Lead / Specialist",
      minSalary: 3200000, // AED 32,000.00
      maxSalary: 4200000, // AED 42,000.00
    },
    {
      id: "grd-g8",
      code: "G8",
      title: "Principal / Architect",
      minSalary: 4200000, // AED 42,000.00
      maxSalary: 5500000, // AED 55,000.00
      disabled: true,
      disabledReason: "Requires HOD exception and executive budget committee approval.",
    },
  ];

  const locationOptions = [
    {
      id: "diez-hq",
      title: "DIEZ HQ (DSO)",
      caption: "Dubai Silicon Oasis Headquarters Campus",
      icon: <Building2 className="size-4" aria-hidden="true" />,
    },
    {
      id: "dafza",
      title: "DAFZA Premises",
      caption: "Dubai Airport Freezone Executive Offices",
      icon: <Home className="size-4" aria-hidden="true" />,
    },
    {
      id: "remote-uae",
      title: "Remote (UAE)",
      caption: "Telecommuting within the United Arab Emirates",
      icon: <Laptop className="size-4" aria-hidden="true" />,
    },
    {
      id: "international",
      title: "International Remote",
      caption: "Offshore delivery centre",
      icon: <Globe className="size-4" aria-hidden="true" />,
      disabled: true,
      disabledReason: "Information security policy restricts unmanaged offshore endpoints.",
    },
  ];

  const starterChips = [
    {
      id: "st-1",
      label: "Audit Remediation",
      value: "Mandatory resource augmentation required to remediate Q2 cybersecurity audit findings.",
    },
    {
      id: "st-2",
      label: "24/7 SOC Rotation",
      value: "Expanding 24/7 incident response coverage for digital infrastructure expansion.",
    },
    {
      id: "st-3",
      label: "Cloud Migration",
      value: "Critical specialist needed to deliver approved cloud migration milestones.",
    },
  ];

  const sampleAttachments = [
    {
      id: "att-1",
      documentType: "Job Description",
      fileName: "Cybersecurity_Analyst_G6_JD.pdf",
      sizeKb: 340,
      uploadedAt: "2026-08-25T10:00:00Z",
      verificationStatus: "Verified" as const,
    },
    {
      id: "att-2",
      documentType: "Candidate CV",
      fileName: "Tariq_Mansoor_CV.pdf",
      sizeKb: 1200,
      uploadedAt: "2026-08-25T10:05:00Z",
      verificationStatus: "Pending" as const,
    },
  ];

  return (
    <div className={isDark ? "dark" : ""}>
      <div className="min-h-screen bg-background text-text-primary p-4 sm:p-8 transition-colors">
        <div className="max-w-6xl mx-auto space-y-10">
          {/* Header Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
            <div>
              <div className="flex items-center gap-2 mb-2 text-xs text-text-secondary">
                <Link
                  href="/app/requests"
                  className="inline-flex items-center gap-1 hover:text-text-primary transition-colors focus-visible:outline-none focus-visible:underline"
                >
                  <ArrowLeft className="size-3.5" aria-hidden="true" />
                  <span>Back to Requests</span>
                </Link>
                <span>/</span>
                <span>Design System</span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight text-text-primary">
                Requisition UI Kit (Prompt RQ3)
              </h1>
              <p className="text-sm text-text-secondary mt-1">
                Visual test harness for all atomic components across states, themes, and edge cases.
              </p>
            </div>

            {/* Theme Toggle Button (44px) */}
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-surface hover:bg-surface-2 text-text-primary text-xs font-semibold min-h-[44px] transition-colors focus-visible:outline-none focus-visible:border-primary shadow-2xs"
            >
              {isDark ? (
                <>
                  <Sun className="size-4 text-warning" aria-hidden="true" />
                  <span>Switch to Light Theme</span>
                </>
              ) : (
                <>
                  <Moon className="size-4 text-primary" aria-hidden="true" />
                  <span>Switch to Dark Theme</span>
                </>
              )}
            </button>
          </div>

          {/* Section 1: FlagBadge */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              1. FlagBadge Component (§1.8, §3.4, §3.12)
            </h2>
            <p className="text-xs text-text-secondary">
              Never uses color alone; pairs an accessible warning icon with text and exact positive amounts.
            </p>
            <div className="flex flex-wrap items-center gap-3 p-4 rounded-lg border border-border bg-surface">
              <FlagBadge label="Over budget" size="md" />
              <FlagBadge overBy={2000000} size="md" />
              <FlagBadge overBy={21000000} size="md" />
              <FlagBadge label="Needs attention" size="sm" />
              <FlagBadge overBy={350000} size="sm" />
            </div>
          </section>

          {/* Section 2: ChoiceCard & ChoiceCardGroup */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              2. ChoiceCard + ChoiceCardGroup (§3.2, §3.3)
            </h2>
            <p className="text-xs text-text-secondary">
              Interactive radio choice cards with title, caption, icon, selected check, and disabled tooltip.
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface space-y-4">
              <ChoiceCardGroup
                options={locationOptions}
                value={selectedLocation}
                onChange={setSelectedLocation}
                columns={2}
                ariaLabel="Work location choices"
              />
            </div>
          </section>

          {/* Section 3: SuggestionChips */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              3. SuggestionChips (§3.2, §3.4)
            </h2>
            <p className="text-xs text-text-secondary">
              Visually distinct starter chips with dashed borders and spark indicators. Clicking inserts text.
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface space-y-3">
              <SuggestionChips
                label="Suggested justification starters"
                suggestions={starterChips}
                onSelect={(item) => setJustification(item.value)}
              />
              <textarea
                value={justification}
                onChange={(e) => setJustification(e.target.value)}
                placeholder="Click a suggested chip above or type justification..."
                maxLength={500}
                className="w-full p-3 rounded-md border border-border bg-surface-2 text-text-primary text-xs min-h-[72px] focus-visible:outline-none focus-visible:border-primary"
              />
              <span className="text-[11px] text-text-muted float-right">
                {justification.length} / 500 characters
              </span>
            </div>
          </section>

          {/* Section 4: GradeLadder */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              4. GradeLadder (§3.3)
            </h2>
            <p className="text-xs text-text-secondary">
              Horizontal ladder with salary range bars rendered on ONE shared scale with suggested markers and disabled rungs.
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface">
              <GradeLadder
                rungs={sampleRungs}
                selectedGradeId={selectedGrade}
                onSelectGrade={setSelectedGrade}
              />
            </div>
          </section>

          {/* Section 5: PersonStepper */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              5. PersonStepper (§3.3)
            </h2>
            <p className="text-xs text-text-secondary">
              Interactive 1..N person icon selector with hover preview and 44px hit targets.
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface">
              <PersonStepper
                value={positions}
                onChange={setPositions}
                max={8}
                label="Required Headcount"
              />
            </div>
          </section>

          {/* Section 6: PeriodTimeline */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              6. PeriodTimeline (§3.3)
            </h2>
            <p className="text-xs text-text-secondary">
              Two dates over a timeline bar with duration in months and quiet fiscal-year-end boundary indicator.
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface space-y-6">
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  Scenario A: Spanning FY2026 & FY2027 (Crosses FY end marker)
                </span>
                <PeriodTimeline
                  startDate={startDate}
                  endDate={endDate}
                  onStartDateChange={setStartDate}
                  onEndDateChange={setEndDate}
                />
              </div>

              <div className="pt-4 border-t border-border">
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  Scenario B: Within single calendar year (Read-only)
                </span>
                <PeriodTimeline
                  startDate="2026-03-01"
                  endDate="2026-11-30"
                  readOnly={true}
                />
              </div>
            </div>
          </section>

          {/* Section 7: BudgetMeter */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              7. BudgetMeter (§3.4)
            </h2>
            <p className="text-xs text-text-secondary">
              3-part horizontal distribution with hatched overrun pattern and exact wording: "Over the available budget by [Amount]..."
            </p>
            <div className="p-4 rounded-lg border border-border bg-surface space-y-6">
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  Scenario A: Within Budget Envelope
                </span>
                <BudgetMeter
                  committed={14000000}
                  thisLine={25000000}
                  available={45000000}
                  over={false}
                  overBy={0}
                  budgetLineName="Cybersecurity Services FY2026 (Line 1)"
                  suggestedEstimate={24000000}
                  onApplySuggestedEstimate={(val) => setMeterAmount(val)}
                />
              </div>

              <div className="pt-4 border-t border-border">
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  Scenario B: Over Budget with Hatched Overrun & Exact Sentence
                </span>
                <BudgetMeter
                  committed={40000000}
                  thisLine={31000000}
                  available={10000000}
                  over={true}
                  overBy={21000000}
                  budgetLineName="Cloud Security Operations Support (Line 2)"
                />
              </div>
            </div>
          </section>

          {/* Section 8: EssentialsStrip */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              8. EssentialsStrip (§1.3, §2.4, §3.7)
            </h2>
            <p className="text-xs text-text-secondary">
              High-hierarchy 5-fact summary strip for list rows, detail headers, and approver panels.
            </p>
            <EssentialsStrip
              items={[
                {
                  label: "Status",
                  value: <StatusBadge status="in-progress" label="With HOD" size="sm" />,
                },
                {
                  label: "Positions",
                  value: "0 of 2 filled",
                },
                {
                  label: "Budget",
                  value: <Amount value={62000000} variant="inline" size="sm" />,
                  flag: <FlagBadge size="sm" label="Over" />,
                },
                {
                  label: "Period",
                  value: "12 months",
                },
                {
                  label: "Waiting on",
                  value: "Khalid Al Suwaidi",
                },
              ]}
            />
          </section>

          {/* Section 9: LineCard & AddLineCard */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              9. LineCard & AddLineCard (§2.2, §3.3)
            </h2>
            <p className="text-xs text-text-secondary">
              Compact line card faces with completeness dots, action menus, and overrun flags.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <LineCard
                lineNo={1}
                deploymentName="Hybrid"
                gradeCode="G6"
                numberOfPositions={2}
                periodLabel="01 Sep 2026 – 01 Sep 2027"
                estimate={31000000}
                over={false}
                isComplete={true}
                onEdit={() => {}}
                onDuplicate={() => {}}
                onRemove={() => {}}
              />

              <LineCard
                lineNo={2}
                deploymentName="On-site"
                gradeCode="G5"
                numberOfPositions={1}
                periodLabel="01 Sep 2026 – 01 Sep 2027"
                estimate={31000000}
                over={true}
                overBy={21000000}
                isComplete={false}
                onEdit={() => {}}
                onDuplicate={() => {}}
                onRemove={() => {}}
              />

              <AddLineCard onClick={() => {}} />
            </div>
          </section>

          {/* Section 10: Reused Components */}
          <section className="space-y-4">
            <h2 className="text-base font-bold text-text-primary flex items-center gap-2">
              <span className="size-2 rounded-full bg-primary" aria-hidden="true" />
              10. Reused Components (Do Not Rebuild)
            </h2>
            <p className="text-xs text-text-secondary">
              ReapprovalRoute (both dots & full steppers), 4px Progress Rail, Amount, and AttachmentList.
            </p>

            <div className="p-4 rounded-lg border border-border bg-surface space-y-6">
              {/* Dots Variant of ReapprovalRoute (§2.1) */}
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  A. ReapprovalRoute — Dots Variant with Hover Popover (Spec §2.1)
                </span>
                <div className="p-3 rounded-md bg-surface-2 border border-border flex items-center justify-between">
                  <span className="text-xs font-medium text-text-primary">OMS-2026-0148 Route:</span>
                  <ReapprovalRoute route={sampleRoute} variant="dots" />
                </div>
              </div>

              {/* 4px Progress Rail */}
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  B. 4px Progress Rail (INTERVIEW-PLANNING-UX.md Part 3)
                </span>
                <InterviewProgressRail currentStep={3} totalSteps={5} stepLabel="HOD Approval" />
              </div>

              {/* ReapprovalRoute Full Variant */}
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  C. ReapprovalRoute — Full Stepper Chain (Standard & Unbudgeted)
                </span>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ReapprovalRoute route={sampleRoute} title="Standard Approval Chain" />
                  <ReapprovalRoute route={unbudgetedRoute} title="Unbudgeted Route with Finance Branch" />
                </div>
              </div>

              {/* Amount Formatting */}
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  D. Amount Component (lib/money.ts + minor units fils)
                </span>
                <div className="flex flex-wrap items-center gap-6 p-3 rounded-md bg-surface-2 border border-border">
                  <div className="flex flex-col">
                    <span className="text-[11px] text-text-muted">Display Variant</span>
                    <Amount value={62000000} variant="display" size="lg" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-text-muted">Table Variant</span>
                    <Amount value={31000000} variant="table" size="sm" />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] text-text-muted">Negative Overrun</span>
                    <Amount value={-21000000} variant="inline" size="sm" colorizeNegative={true} />
                  </div>
                </div>
              </div>

              {/* AttachmentList */}
              <div>
                <span className="text-xs font-semibold text-text-secondary mb-2 block">
                  E. AttachmentList Component (CLARIFICATION-RESPONSE-UI.md)
                </span>
                <AttachmentList attachments={sampleAttachments} />
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
