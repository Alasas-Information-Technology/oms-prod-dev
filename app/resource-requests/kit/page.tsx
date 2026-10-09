"use client";

import React, { useState } from "react";
import { 
  ReqButton, 
  ReqField, 
  ReqInput, 
  ReqMoneyInput, 
  ReqNumberInput, 
  ReqSelect,
  ReqDateInput,
  ReqChipInput,
  ReqCard,
  ReqStepper,
  ReqStatusBadge,
  ReqBanner,
  ReqDialogPreview,
  ReqToastPreview,
  ReqActionBar,
  ReqHelpBox,
  ReqProgressBar,
  ReqSwitch
} from "@/components/oms/requests/ui/req-components";
import { MoreHorizontal } from "lucide-react";

export default function RequisitionUIKitPage() {
  const [zoom, setZoom] = useState(1);
  const [people, setPeople] = useState(1);
  const [skills, setSkills] = useState(["Oracle Cloud HCM", "Core HR"]);
  const [sw, setSw] = useState(true);

  return (
    <div className="bg-background min-h-screen text-foreground p-8" style={{ fontSize: `${zoom * 100}%` }}>
      <div className="fixed top-0 left-0 right-0 bg-primary text-primary-foreground p-3 flex items-center justify-between z-50 print:hidden">
        <span className="font-bold text-sm">Design Preview Mode</span>
        <div className="flex items-center gap-4 text-sm font-semibold">
          <span>Text size:</span>
          <button onClick={() => setZoom(1)} className={`px-2 ${zoom === 1 ? 'text-secondary font-bold' : ''}`}>100%</button>
          <button onClick={() => setZoom(1.5)} className={`px-2 ${zoom === 1.5 ? 'text-secondary font-bold' : ''}`}>150%</button>
          <button onClick={() => setZoom(2)} className={`px-2 ${zoom === 2 ? 'text-secondary font-bold' : ''}`}>200%</button>
        </div>
      </div>

      <main className="max-w-6xl mx-auto pt-16 space-y-16 pb-32">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Resource Request UI Kit</h1>
          <p className="text-lg text-muted-foreground mt-2">Component gallery aligned with standard application design.</p>
        </div>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Buttons</h2>
          <div className="flex flex-wrap items-end gap-6 bg-card p-8 rounded-xl border">
            <ReqButton variant="primary">Send for approval</ReqButton>
            <ReqButton variant="secondary">Save as draft</ReqButton>
            <ReqButton variant="accent">Send back for changes</ReqButton>
            <ReqButton variant="quiet">Cancel</ReqButton>
            <ReqButton disabled disabledReason="Needs department approval">Disabled button</ReqButton>
            
            <ReqButton variant="primary">
              <span className="truncate max-w-[200px]">A very long text button that should not break the layout and still look correct</span>
            </ReqButton>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Form Fields</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8 bg-card p-8 rounded-xl border">
            <ReqField label="Job Title" required helper="Use the official position title.">
              <ReqInput placeholder="e.g. Senior Frontend Developer" />
            </ReqField>
            
            <ReqField label="Error state" error="Please enter a number between 1 and 50.">
              <ReqInput defaultValue="0" className="border-destructive focus-visible:ring-destructive" />
            </ReqField>

            <ReqField label="Department" required>
              <ReqSelect options={["Human Resources", "Digital Security", "Corporate Finance"]} placeholder="Select department..." />
            </ReqField>

            <ReqField label="Number of people" required>
              <ReqNumberInput value={people} onChange={setPeople} min={1} max={50} />
            </ReqField>

            <ReqField label="Estimated monthly rate" required>
              <ReqMoneyInput defaultValue="22000" />
            </ReqField>

            <ReqField label="Start date" required>
              <ReqDateInput />
            </ReqField>
            
            <ReqField label="Skills needed" helper="Add specific software or domain skills.">
              <ReqChipInput skills={skills} onRemove={(s) => setSkills(skills.filter(x => x !== s))} />
            </ReqField>

            <ReqField label="Budget verified?">
              <ReqSwitch checked={sw} onChange={setSw} />
            </ReqField>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Status Badges</h2>
          <div className="flex flex-wrap gap-4 p-8 bg-card rounded-xl border">
            <ReqStatusBadge status="warning" label="Waiting for department approval" />
            <ReqStatusBadge status="warning" label="Waiting for HR approval" />
            <ReqStatusBadge status="accent" label="Sent back for changes" />
            <ReqStatusBadge status="danger" label="Declined" />
            <ReqStatusBadge status="success" label="Approved" />
            <ReqStatusBadge status="draft" label="Draft" />
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Banners & Help Box</h2>
          <div className="space-y-6">
            <ReqBanner type="danger" title="3 things need your attention">
              <ul className="list-disc pl-5 mt-2 space-y-1">
                <li><a href="#" className="underline hover:text-primary">Please select a primary work location</a></li>
                <li><a href="#" className="underline hover:text-primary">Please enter the number of people between 1 and 50</a></li>
                <li><a href="#" className="underline hover:text-primary">Please specify the contract duration</a></li>
              </ul>
            </ReqBanner>
            
            <ReqBanner type="info" title="Information">
              The rate card was last updated on 01 Jan 2026. Values shown are estimates.
            </ReqBanner>
            
            <ReqHelpBox />
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Stepper</h2>
          <div className="bg-card p-8 rounded-xl border pt-12">
            <ReqStepper steps={["Role details", "Commercials", "Review"]} current={1} />
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Raised Card</h2>
          <ReqCard title="Line 1: Senior Frontend Developer" subtitle="Digital Security • Staff Augmentation" badge={1}>
            <div className="grid grid-cols-3 gap-6 mt-4 pt-4 border-t">
              <div>
                <p className="text-sm text-muted-foreground">Location</p>
                <p className="font-semibold text-foreground">Dubai Silicon Oasis (HQ)</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Duration</p>
                <p className="font-semibold text-foreground">24 months</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value</p>
                <p className="font-semibold text-foreground">AED 528,000</p>
              </div>
            </div>
          </ReqCard>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Big Table</h2>
          <div className="bg-card rounded-xl border overflow-hidden">
            <table className="w-full text-left">
              <thead>
                <tr className="bg-muted/50 border-b text-sm text-muted-foreground">
                  <th className="py-4 px-6 font-medium">Request</th>
                  <th className="py-4 px-6 font-medium">Job Title</th>
                  <th className="py-4 px-6 font-medium text-right">People</th>
                  <th className="py-4 px-6 font-medium text-right">Total (AED)</th>
                  <th className="py-4 px-6 font-medium">Status</th>
                  <th className="py-4 px-6"></th>
                </tr>
              </thead>
              <tbody className="divide-y text-base">
                {[
                  { id: "REQ-001", title: "Senior Security Engineer", pop: 2, total: "1,152,000", st: "warning" as const, l: "Waiting for HR" },
                  { id: "REQ-002", title: "Cloud Architect", pop: 1, total: "850,000", st: "success" as const, l: "Approved" },
                  { id: "REQ-003", title: "Data Analyst", pop: 3, total: "945,000", st: "draft" as const, l: "Draft" },
                  { id: "REQ-004", title: "Product Manager", pop: 1, total: "620,000", st: "accent" as const, l: "Sent back for changes" },
                ].map(row => (
                  <tr key={row.id} className="hover:bg-muted/50 transition-colors">
                    <td className="py-4 px-6 font-bold text-primary">{row.id}</td>
                    <td className="py-4 px-6 font-medium">{row.title}</td>
                    <td className="py-4 px-6 text-right">{row.pop}</td>
                    <td className="py-4 px-6 text-right font-medium">{row.total}</td>
                    <td className="py-4 px-6"><ReqStatusBadge status={row.st} label={row.l} /></td>
                    <td className="py-4 px-6 text-right">
                      <button className="p-2 text-muted-foreground hover:text-foreground"><MoreHorizontal className="w-5 h-5" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-2xl font-bold border-b pb-2 mb-6">Overlays</h2>
          <div className="relative h-[300px] bg-slate-100 rounded-xl border overflow-hidden">
            <ReqDialogPreview />
            <ReqToastPreview />
          </div>
        </section>

      </main>

      <ReqActionBar />
    </div>
  );
}
