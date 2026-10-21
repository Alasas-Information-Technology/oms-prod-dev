"use client";

import React, { useState } from "react";
import { Briefcase, Building, MonitorSmartphone } from "lucide-react";
import { ChoiceCard, ChoiceCardGroup } from "@/components/oms/requests/ui/ChoiceCard";
import { SuggestionChips } from "@/components/oms/requests/ui/SuggestionChips";
import { GradeLadder } from "@/components/oms/requests/ui/GradeLadder";
import { PersonStepper } from "@/components/oms/requests/ui/PersonStepper";
import { PeriodTimeline } from "@/components/oms/requests/ui/PeriodTimeline";
import { BudgetMeter } from "@/components/oms/requests/ui/BudgetMeter";
import { EssentialsStrip } from "@/components/oms/requests/ui/EssentialsStrip";
import { LineCard } from "@/components/oms/requests/ui/LineCard";
import { FlagBadge } from "@/components/oms/requests/ui/FlagBadge";
import { Amount } from "@/components/oms/budget/Amount";
import { AttachmentList } from "@/components/oms/clarification/AttachmentList";
import { ReapprovalRoute } from "@/components/oms/clarification/ReapprovalRoute";
import { InterviewProgressRail } from "@/components/oms/interviews/rail/InterviewProgressRail";

export default function RequisitionKitPage() {
  const [choice, setChoice] = useState("hybrid");
  const [grade, setGrade] = useState("g6");
  const [persons, setPersons] = useState(2);

  const start = new Date("2026-09-01");
  const end = new Date("2027-09-01");
  const fyEnd = new Date("2026-12-31");

  const renderComponents = (theme: "light" | "dark") => (
    <div className={`p-8 min-h-screen flex flex-col gap-12 ${theme === "dark" ? "dark bg-card dark:bg-background text-text-primary" : "bg-card dark:bg-background text-text-primary"}`}>
      <div className="border-b border-border pb-4">
        <h1 className="text-h2 font-semibold">Requisition UI Kit ({theme} mode)</h1>
      </div>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">ChoiceCard & ChoiceCardGroup</h2>
        <ChoiceCardGroup value={choice} onValueChange={setChoice}>
          <ChoiceCard value="onsite" title="On-site" caption="DIEZ premises" icon={<Building />} />
          <ChoiceCard value="hybrid" title="Hybrid" caption="Mixed mode" icon={<Briefcase />} />
          <ChoiceCard value="remote" title="Remote" caption="Work from anywhere" icon={<MonitorSmartphone />} disabled disabledReason="Not permitted for this role" />
        </ChoiceCardGroup>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">SuggestionChips</h2>
        <SuggestionChips
          suggestions={[
            { label: "Need extra support", value: "Need extra support" },
            { label: "Project expansion", value: "Project expansion" }
          ]}
          onSelect={() => { }}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">GradeLadder</h2>
        <GradeLadder
          value={grade}
          onChange={setGrade}
          suggestedId="g6"
          grades={[
            { id: "g4", name: "G4", minSalary: 1500000, maxSalary: 2000000, disabled: true, disabledReason: "Too low for designation" },
            { id: "g5", name: "G5", minSalary: 2000000, maxSalary: 2500000 },
            { id: "g6", name: "G6", minSalary: 2500000, maxSalary: 3200000 },
            { id: "g7", name: "G7", minSalary: 3200000, maxSalary: 4000000 },
            { id: "g8", name: "G8", minSalary: 4000000, maxSalary: 5000000 },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">PersonStepper</h2>
        <PersonStepper count={persons} onChange={setPersons} max={5} />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">PeriodTimeline</h2>
        <div className="max-w-md">
          <PeriodTimeline start={start} end={end} months={12} fiscalYearEnd={fyEnd} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">BudgetMeter (Under budget)</h2>
        <div className="max-w-md">
          <BudgetMeter committed={14000000} thisLine={15000000} available={45000000} />
        </div>

        <h2 className="text-h3 font-semibold mt-4">BudgetMeter (Over budget)</h2>
        <div className="max-w-md">
          <BudgetMeter committed={14000000} thisLine={50000000} available={45000000} />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">EssentialsStrip</h2>
        <EssentialsStrip
          items={[
            { label: "Status", value: <FlagBadge text="With HOD" variant="info" /> },
            { label: "Positions", value: "0 of 2" },
            { label: "Budget", value: <Amount value={62000000} /> },
            { label: "Period", value: "12 months" },
            { label: "Waiting on", value: "Khalid Al Suwaidi" },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">LineCard</h2>
        <div className="max-w-2xl flex flex-col gap-2">
          <LineCard
            title="Line 1"
            subtitle="Hybrid · G6 · 2 positions"
            amount={31000000}
            isOverBudget={false}
            statusNode={<div className="text-caption px-2 border rounded-full">With HR</div>}
            onClick={() => { }}
          />
          <LineCard
            title="Line 2"
            subtitle="On-site · G5 · 1 position"
            amount={45000000}
            isOverBudget={true}
            completeness="1 of 1 positions filled"
            statusNode={<FlagBadge text="Sent back" variant="danger" />}
            onClick={() => { }}
          />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">FlagBadge</h2>
        <div className="flex gap-4">
          <FlagBadge text="Over budget" variant="warning" />
          <FlagBadge text="Sent back" variant="danger" />
          <FlagBadge text="With HR" variant="info" />
          <FlagBadge text="Completed" variant="success" />
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">ReapprovalRoute (dots)</h2>
        <ReapprovalRoute
          variant="dots"
          route={[
            { stage: "LINE_MANAGER", state: "DONE", user: { name: "Fatima" } },
            { stage: "SECTION_HEAD", state: "NOT_REQUIRED" },
            { stage: "HOD", state: "CURRENT", user: { name: "Khalid" } },
            { stage: "HR", state: "UPCOMING" },
            { stage: "PROCUREMENT", state: "UPCOMING" },
          ]}
        />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">Progress Rail (4px)</h2>
        <InterviewProgressRail currentStep={3} totalSteps={6} stepLabel="Approval" />
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-h3 font-semibold">AttachmentList</h2>
        <div className="max-w-md">
          <AttachmentList
            attachments={[
              { id: "1", name: "JD.pdf", url: "#", scanStatus: "VERIFIED", sizeBytes: 1024 },
              { id: "2", name: "Budget_Approval.png", url: "#", scanStatus: "PENDING", sizeBytes: 1024 },
            ]}
          />
        </div>
      </section>
    </div>
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 min-h-screen">
      {renderComponents("light")}
      {renderComponents("dark")}
    </div>
  );
}
